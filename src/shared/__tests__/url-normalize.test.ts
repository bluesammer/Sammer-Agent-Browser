import { describe, it, expect } from 'vitest';
import { normalizeUrl, formatNormalizedUrl, matchesDomain, matchesPath } from '../url-normalize';

describe('URL Normalization', () => {
  it('should normalize a simple URL', () => {
    const result = normalizeUrl('https://example.com/path');
    expect(result.scheme).toBe('https');
    expect(result.host).toBe('example.com');
    expect(result.path).toBe('/path');
  });

  it('should normalize URL with port', () => {
    const result = normalizeUrl('http://example.com:8080/path');
    expect(result.port).toBe(8080);
  });

  it('should strip fragment', () => {
    const result = normalizeUrl('https://example.com/path#fragment');
    expect(result.path).toBe('/path');
    // Fragment should not be in normalized URL
  });

  it('should normalize query string', () => {
    const result = normalizeUrl('https://example.com/path?key=value');
    expect(result.query).toBe('key=value');
  });

  it('should handle relative URLs with base', () => {
    const result = normalizeUrl('/path', 'https://example.com');
    expect(result.host).toBe('example.com');
    expect(result.path).toBe('/path');
  });

  it('should lowercase host and scheme', () => {
    const result = normalizeUrl('HTTPS://EXAMPLE.COM/PATH');
    expect(result.scheme).toBe('https');
    expect(result.host).toBe('example.com');
  });

  it('should format normalized URL back to string', () => {
    const normalized = normalizeUrl('https://example.com:8080/path?key=value');
    const formatted = formatNormalizedUrl(normalized);
    expect(formatted).toContain('example.com');
    expect(formatted).toContain('/path');
  });
});

describe('Domain Matching', () => {
  it('should match exact domain', () => {
    const url = normalizeUrl('https://example.com/path');
    expect(matchesDomain(url, 'example.com')).toBe(true);
  });

  it('should match wildcard domain', () => {
    const url = normalizeUrl('https://sub.example.com/path');
    expect(matchesDomain(url, '*.example.com')).toBe(true);
  });

  it('should not match different domain', () => {
    const url = normalizeUrl('https://example.com/path');
    expect(matchesDomain(url, 'other.com')).toBe(false);
  });
});

describe('Path Matching', () => {
  it('should match exact path', () => {
    const url = normalizeUrl('https://example.com/api/users');
    expect(matchesPath(url, '/api/users', false)).toBe(true);
  });

  it('should match path prefix', () => {
    const url = normalizeUrl('https://example.com/api/users/123');
    expect(matchesPath(url, '/api', false)).toBe(true);
  });

  it('should match regex path', () => {
    const url = normalizeUrl('https://example.com/api/users/123');
    expect(matchesPath(url, '/api/users/\\d+', true)).toBe(true);
  });
});
