import { describe, it, expect } from 'vitest';
import { PolicyEngine, PolicyEngineContext } from '../policy-engine';
import { AgentActionRequest, TabPolicy, DomainPolicy } from '../schemas';
import { normalizeUrl } from '../url-normalize';

describe('Policy Engine', () => {
  const createContext = (overrides?: Partial<PolicyEngineContext>): PolicyEngineContext => ({
    tabPolicies: new Map(),
    domainPolicies: [],
    controlTabId: null,
    allowAgentOutsideControlTab: false,
    killSwitchEnabled: false,
    ...overrides,
  });

  const createActionRequest = (
    tabId: string,
    url: string,
    actionType: string = 'click'
  ): AgentActionRequest => ({
    id: 'test-action-1',
    actionType: actionType as any,
    tabId,
    url,
    normalizedUrl: normalizeUrl(url),
    timestamp: Date.now(),
  });

  it('should deny by default when no policies exist', () => {
    const context = createContext();
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-1', 'https://example.com');
    
    expect(engine.evaluateAction(request)).toBe('DENY');
  });

  it('should deny when kill switch is enabled', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'ALLOW_AGENT', isControlTab: true }],
    ]);
    const context = createContext({ tabPolicies, controlTabId: 'tab-1', killSwitchEnabled: true });
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-1', 'https://example.com');
    
    expect(engine.evaluateAction(request)).toBe('DENY');
  });

  it('should deny action outside control tab when not allowed', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'ALLOW_AGENT', isControlTab: true }],
      ['tab-2', { tabId: 'tab-2', policy: 'ALLOW_AGENT', isControlTab: false }],
    ]);
    const context = createContext({ tabPolicies, controlTabId: 'tab-1' });
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-2', 'https://example.com');
    
    expect(engine.evaluateAction(request)).toBe('PROMPT');
  });

  it('should allow action in control tab when policy allows', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'ALLOW_AGENT', isControlTab: true }],
    ]);
    const context = createContext({ tabPolicies, controlTabId: 'tab-1' });
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-1', 'https://example.com');
    
    expect(engine.evaluateAction(request)).toBe('ALLOW');
  });

  it('should deny when tab policy blocks', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'BLOCK_AGENT', isControlTab: true }],
    ]);
    const context = createContext({ tabPolicies, controlTabId: 'tab-1' });
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-1', 'https://example.com');
    
    expect(engine.evaluateAction(request)).toBe('DENY');
  });

  it('should prompt for sensitive actions even when policy allows', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'ALLOW_AGENT', isControlTab: true }],
    ]);
    const domainPolicies: DomainPolicy[] = [
      {
        id: 'policy-1',
        domain: 'example.com',
        policy: 'ALLOW_AGENT',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
    const context = createContext({ tabPolicies, controlTabId: 'tab-1', domainPolicies });
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-1', 'https://example.com', 'submit');
    
    expect(engine.evaluateAction(request)).toBe('PROMPT');
  });

  it('should respect domain policy', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'ASK_EVERY_TIME', isControlTab: true }],
    ]);
    const domainPolicies: DomainPolicy[] = [
      {
        id: 'policy-1',
        domain: 'example.com',
        policy: 'ALLOW_AGENT',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
    const context = createContext({ tabPolicies, controlTabId: 'tab-1', domainPolicies });
    const engine = new PolicyEngine(context);
    const request = createActionRequest('tab-1', 'https://example.com/path');
    
    expect(engine.evaluateAction(request)).toBe('ALLOW');
  });

  it('should match domain policy with path', () => {
    const tabPolicies = new Map<string, TabPolicy>([
      ['tab-1', { tabId: 'tab-1', policy: 'ASK_EVERY_TIME', isControlTab: true }],
    ]);
    const domainPolicies: DomainPolicy[] = [
      {
        id: 'policy-1',
        domain: 'example.com',
        path: '/api',
        policy: 'ALLOW_AGENT',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ];
    const context = createContext({ tabPolicies, controlTabId: 'tab-1', domainPolicies });
    const engine = new PolicyEngine(context);
    
    const matchingRequest = createActionRequest('tab-1', 'https://example.com/api/users');
    const nonMatchingRequest = createActionRequest('tab-1', 'https://example.com/other');
    
    expect(engine.evaluateAction(matchingRequest)).toBe('ALLOW');
    expect(engine.evaluateAction(nonMatchingRequest)).toBe('PROMPT');
  });
});
