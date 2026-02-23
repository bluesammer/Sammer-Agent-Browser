"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeUrl = normalizeUrl;
exports.formatNormalizedUrl = formatNormalizedUrl;
exports.matchesDomain = matchesDomain;
exports.matchesPath = matchesPath;
/**
 * Normalizes a URL for consistent policy matching.
 * - Normalizes scheme (http/https)
 * - Extracts host, port, path
 * - Strips fragment
 * - Safe decode/re-encode
 * - Resolves relative URLs
 */
function normalizeUrl(url, baseUrl) {
    try {
        // Resolve relative URLs if baseUrl provided
        let resolvedUrl = url;
        if (baseUrl) {
            try {
                resolvedUrl = new URL(url, baseUrl).href;
            }
            catch {
                // If resolution fails, use original URL
                resolvedUrl = url;
            }
        }
        // Parse URL
        const urlObj = new URL(resolvedUrl);
        // Normalize scheme (lowercase)
        const scheme = urlObj.protocol.replace(':', '').toLowerCase();
        // Extract host (lowercase)
        const host = urlObj.hostname.toLowerCase();
        // Extract port (if specified)
        let port;
        if (urlObj.port) {
            port = parseInt(urlObj.port, 10);
        }
        else if (scheme === 'https') {
            port = 443;
        }
        else if (scheme === 'http') {
            port = 80;
        }
        // Normalize path (decode and re-encode safely)
        let path = urlObj.pathname;
        try {
            // Decode percent-encoded characters
            path = decodeURIComponent(path);
            // Re-encode to ensure consistency
            path = encodeURI(path);
        }
        catch {
            // If decoding fails, use original path
            path = urlObj.pathname;
        }
        // Ensure path starts with /
        if (!path.startsWith('/')) {
            path = '/' + path;
        }
        // Extract query string (without ?)
        const query = urlObj.search ? urlObj.search.substring(1) : undefined;
        // Fragment is intentionally stripped (not included in normalized URL)
        return {
            scheme,
            host,
            port,
            path,
            query,
        };
    }
    catch (error) {
        // If URL parsing fails, throw error
        throw new Error(`Invalid URL: ${url} - ${error}`);
    }
}
/**
 * Formats a normalized URL back to a string for display/logging
 */
function formatNormalizedUrl(normalized) {
    const portStr = normalized.port && normalized.port !== 80 && normalized.port !== 443
        ? `:${normalized.port}`
        : '';
    const queryStr = normalized.query ? `?${normalized.query}` : '';
    return `${normalized.scheme}://${normalized.host}${portStr}${normalized.path}${queryStr}`;
}
/**
 * Checks if a URL matches a domain pattern (supports wildcards)
 */
function matchesDomain(url, pattern) {
    const normalizedPattern = pattern.toLowerCase();
    // Exact match
    if (normalizedPattern === url.host) {
        return true;
    }
    // Wildcard pattern (e.g., *.example.com)
    if (normalizedPattern.startsWith('*.')) {
        const domain = normalizedPattern.substring(2);
        return url.host === domain || url.host.endsWith('.' + domain);
    }
    return false;
}
/**
 * Checks if a path matches a pattern (supports regex)
 */
function matchesPath(url, pattern, isRegex) {
    if (isRegex) {
        try {
            const regex = new RegExp(pattern);
            return regex.test(url.path);
        }
        catch {
            // Invalid regex, no match
            return false;
        }
    }
    else {
        // Exact match or prefix match
        return url.path === pattern || url.path.startsWith(pattern);
    }
}
