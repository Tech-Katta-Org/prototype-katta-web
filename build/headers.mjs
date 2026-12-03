// Writes dist/_headers, which Cloudflare applies to every response. It is generated at build time so
// the Content-Security-Policy always allows the same API the pages were built against.
import { writeFile } from 'node:fs/promises';

export const DEFAULT_API_URL = 'https://api-v2.katta.cc';

/** @param {string} apiUrl */
export function headersFile(apiUrl) {
  const api = new URL(apiUrl).origin;
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    // Astro scopes component styles with inline style attributes and Shiki colours code with them.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data:",
    "font-src 'self'",
    `connect-src 'self' ${api}`,
    // Sign-in is a link to the API, and the search form submits to this site.
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; ');
  return [
    '/*',
    `  Content-Security-Policy: ${csp}`,
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '  Strict-Transport-Security: max-age=31536000',
    // Pages change whenever lessons do, so browsers check for a new copy every time.
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
    // Scripts and styles have a content hash in their name, so they never change.
    '/_astro/*',
    '  ! Cache-Control',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  ].join('\n');
}

/** @param {string} apiUrl @returns {import('astro').AstroIntegration} */
export function cloudflareHeaders(apiUrl) {
  return {
    name: 'cloudflare-headers',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        await writeFile(new URL('_headers', dir), headersFile(apiUrl));
      },
    },
  };
}
