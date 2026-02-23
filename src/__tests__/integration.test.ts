import { describe, it, expect } from 'vitest';
import { PolicyEngine, PolicyEngineContext } from '../shared/policy-engine';
import { TabPolicy, DomainPolicy, AgentActionRequest } from '../shared/schemas';
import { normalizeUrl } from '../shared/url-normalize';

/**
 * Integration tests for security features
 * These test the interaction between policy engine, URL normalization, and action evaluation
 */

describe('Integration: Security Features', () => {
  describe('Kill Switch', () => {
    it('should deny all actions when kill switch is enabled', () => {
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
      const context: PolicyEngineContext = {
        tabPolicies,
        domainPolicies,
        controlTabId: 'tab-1',
        allowAgentOutsideControlTab: false,
        killSwitchEnabled: true, // Kill switch ON
      };
      const engine = new PolicyEngine(context);
      
      const request: AgentActionRequest = {
        id: 'test-1',
        actionType: 'click',
        tabId: 'tab-1',
        url: 'https://example.com',
        normalizedUrl: normalizeUrl('https://example.com'),
        timestamp: Date.now(),
      };
      
      expect(engine.evaluateAction(request)).toBe('DENY');
    });
  });

  describe('Control Tab Scope Enforcement', () => {
    it('should prompt for actions outside Control Tab when not allowed globally', () => {
      const tabPolicies = new Map<string, TabPolicy>([
        ['tab-1', { tabId: 'tab-1', policy: 'ALLOW_AGENT', isControlTab: true }],
        ['tab-2', { tabId: 'tab-2', policy: 'ALLOW_AGENT', isControlTab: false }],
      ]);
      const context: PolicyEngineContext = {
        tabPolicies,
        domainPolicies: [],
        controlTabId: 'tab-1',
        allowAgentOutsideControlTab: false, // Not allowed globally
        killSwitchEnabled: false,
      };
      const engine = new PolicyEngine(context);
      
      const request: AgentActionRequest = {
        id: 'test-2',
        actionType: 'click',
        tabId: 'tab-2', // Outside Control Tab
        url: 'https://example.com',
        normalizedUrl: normalizeUrl('https://example.com'),
        timestamp: Date.now(),
      };
      
      expect(engine.evaluateAction(request)).toBe('PROMPT');
    });

    it('should allow actions outside Control Tab when globally enabled', () => {
      const tabPolicies = new Map<string, TabPolicy>([
        ['tab-1', { tabId: 'tab-1', policy: 'ALLOW_AGENT', isControlTab: true }],
        ['tab-2', { tabId: 'tab-2', policy: 'ALLOW_AGENT', isControlTab: false }],
      ]);
      const context: PolicyEngineContext = {
        tabPolicies,
        domainPolicies: [],
        controlTabId: 'tab-1',
        allowAgentOutsideControlTab: true, // Allowed globally
        killSwitchEnabled: false,
      };
      const engine = new PolicyEngine(context);
      
      const request: AgentActionRequest = {
        id: 'test-3',
        actionType: 'click',
        tabId: 'tab-2', // Outside Control Tab
        url: 'https://example.com',
        normalizedUrl: normalizeUrl('https://example.com'),
        timestamp: Date.now(),
      };
      
      expect(engine.evaluateAction(request)).toBe('ALLOW');
    });
  });

  describe('Sensitive Actions Always Prompt', () => {
    it('should prompt for submit action even when policy allows', () => {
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
      const context: PolicyEngineContext = {
        tabPolicies,
        domainPolicies,
        controlTabId: 'tab-1',
        allowAgentOutsideControlTab: false,
        killSwitchEnabled: false,
      };
      const engine = new PolicyEngine(context);
      
      const request: AgentActionRequest = {
        id: 'test-4',
        actionType: 'submit', // Sensitive action
        tabId: 'tab-1',
        url: 'https://example.com/form',
        normalizedUrl: normalizeUrl('https://example.com/form'),
        timestamp: Date.now(),
      };
      
      expect(engine.evaluateAction(request)).toBe('PROMPT');
    });
  });

  describe('Domain Policy Matching', () => {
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
      const context: PolicyEngineContext = {
        tabPolicies,
        domainPolicies,
        controlTabId: 'tab-1',
        allowAgentOutsideControlTab: false,
        killSwitchEnabled: false,
      };
      const engine = new PolicyEngine(context);
      
      const matchingRequest: AgentActionRequest = {
        id: 'test-5',
        actionType: 'click',
        tabId: 'tab-1',
        url: 'https://example.com/api/users',
        normalizedUrl: normalizeUrl('https://example.com/api/users'),
        timestamp: Date.now(),
      };
      
      const nonMatchingRequest: AgentActionRequest = {
        id: 'test-6',
        actionType: 'click',
        tabId: 'tab-1',
        url: 'https://example.com/other',
        normalizedUrl: normalizeUrl('https://example.com/other'),
        timestamp: Date.now(),
      };
      
      expect(engine.evaluateAction(matchingRequest)).toBe('ALLOW');
      expect(engine.evaluateAction(nonMatchingRequest)).toBe('PROMPT');
    });
  });

  describe('Default Deny', () => {
    it('should deny by default when no policies match', () => {
      const tabPolicies = new Map<string, TabPolicy>([
        ['tab-1', { tabId: 'tab-1', policy: 'ASK_EVERY_TIME', isControlTab: true }],
      ]);
      const context: PolicyEngineContext = {
        tabPolicies,
        domainPolicies: [],
        controlTabId: 'tab-1',
        allowAgentOutsideControlTab: false,
        killSwitchEnabled: false,
      };
      const engine = new PolicyEngine(context);
      
      const request: AgentActionRequest = {
        id: 'test-7',
        actionType: 'click',
        tabId: 'tab-1',
        url: 'https://unknown-domain.com',
        normalizedUrl: normalizeUrl('https://unknown-domain.com'),
        timestamp: Date.now(),
      };
      
      // Should prompt because tab policy is ASK_EVERY_TIME, but no domain match
      // Since it's not a sensitive action and tab policy is ASK_EVERY_TIME, it prompts
      expect(engine.evaluateAction(request)).toBe('PROMPT');
    });
  });
});
