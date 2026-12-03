import { describe, expect, it } from 'vitest';
import { headersFile } from '../build/headers.mjs';

describe('headersFile', () => {
  it('allows the API origin in connect-src and nothing looser for scripts', () => {
    const file = headersFile('https://api.example.com/');
    expect(file).toContain("connect-src 'self' https://api.example.com;");
    expect(file).toContain("script-src 'self';");
    expect(file).toContain("frame-ancestors 'none'");
  });

  it('caches hashed assets for a year and pages not at all', () => {
    const file = headersFile('https://api-v2.katta.cc');
    expect(file).toMatch(/\/_astro\/\*\n {2}! Cache-Control\n {2}Cache-Control: public, max-age=31536000, immutable/);
    expect(file).toContain('Cache-Control: public, max-age=0, must-revalidate');
  });
});
