"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PolicyEngine = void 0;
const schemas_1 = require("./schemas");
const url_normalize_1 = require("./url-normalize");
/**
 * Policy Engine - Evaluates agent actions against policies
 * Default deny: Returns DENY unless explicitly allowed
 */
class PolicyEngine {
    constructor(context) {
        this.context = context;
    }
    /**
     * Evaluate an action request and return policy decision
     */
    evaluateAction(request) {
        // Kill switch: instant deny
        if (this.context.killSwitchEnabled) {
            return 'DENY';
        }
        // Get tab policy
        const tabPolicy = this.context.tabPolicies.get(request.tabId);
        if (!tabPolicy) {
            // Unknown tab: deny
            return 'DENY';
        }
        // Check if action is outside Control Tab
        const isControlTab = tabPolicy.isControlTab;
        if (!isControlTab && !this.context.allowAgentOutsideControlTab) {
            // Action outside Control Tab and not allowed: always prompt
            return 'PROMPT';
        }
        // Check tab-level policy
        if (tabPolicy.policy === 'BLOCK_AGENT') {
            return 'DENY';
        }
        // Check domain-level policies
        const domainPolicy = this.findMatchingDomainPolicy(request.normalizedUrl, request.actionType);
        if (domainPolicy) {
            if (domainPolicy.policy === 'BLOCK_AGENT') {
                return 'DENY';
            }
            if (domainPolicy.policy === 'ALLOW_AGENT') {
                // Check if sensitive action (still requires prompt unless persistent allow)
                if (schemas_1.SENSITIVE_ACTIONS.includes(request.actionType)) {
                    return 'PROMPT';
                }
                return 'ALLOW';
            }
            if (domainPolicy.policy === 'ASK_EVERY_TIME') {
                return 'PROMPT';
            }
        }
        // Check if sensitive action (always prompt)
        if (schemas_1.SENSITIVE_ACTIONS.includes(request.actionType)) {
            return 'PROMPT';
        }
        // Check tab-level policy
        if (tabPolicy.policy === 'ALLOW_AGENT') {
            return 'ALLOW';
        }
        if (tabPolicy.policy === 'ASK_EVERY_TIME') {
            return 'PROMPT';
        }
        // Default deny
        return 'DENY';
    }
    /**
     * Find matching domain policy for URL and action type
     */
    findMatchingDomainPolicy(normalizedUrl, actionType) {
        // Sort policies by specificity (exact match > path match > domain match)
        const sortedPolicies = [...this.context.domainPolicies].sort((a, b) => {
            const aSpecificity = this.calculateSpecificity(a, normalizedUrl);
            const bSpecificity = this.calculateSpecificity(b, normalizedUrl);
            return bSpecificity - aSpecificity;
        });
        for (const policy of sortedPolicies) {
            // Check domain match
            if (!(0, url_normalize_1.matchesDomain)(normalizedUrl, policy.domain)) {
                continue;
            }
            // Check path match
            if (policy.path) {
                if (!(0, url_normalize_1.matchesPath)(normalizedUrl, policy.path, false)) {
                    continue;
                }
            }
            else if (policy.pathRegex) {
                if (!(0, url_normalize_1.matchesPath)(normalizedUrl, policy.pathRegex, true)) {
                    continue;
                }
            }
            // Check action type filter
            if (policy.actionTypes && !policy.actionTypes.includes(actionType)) {
                continue;
            }
            return policy;
        }
        return null;
    }
    /**
     * Calculate policy specificity (higher = more specific)
     */
    calculateSpecificity(policy, url) {
        let score = 0;
        // Domain match: base score
        score += 10;
        // Path match: +20
        if (policy.path) {
            score += 20;
        }
        // Regex path: +15 (less specific than exact path)
        if (policy.pathRegex) {
            score += 15;
        }
        // Action type filter: +5
        if (policy.actionTypes && policy.actionTypes.length > 0) {
            score += 5;
        }
        return score;
    }
    /**
     * Update context (for dynamic policy changes)
     */
    updateContext(context) {
        this.context = { ...this.context, ...context };
    }
}
exports.PolicyEngine = PolicyEngine;
