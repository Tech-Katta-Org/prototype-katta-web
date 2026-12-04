// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { cloudflareHeaders, DEFAULT_API_URL } from './build/headers.mjs';

// Read .env files the same way the pages do, so the CSP and the pages agree on the API.
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// Every page is built ahead of time from the API (static output), and served by Cloudflare.
// Progress is kept in the browser (localStorage); there is no sign-in for now. See README.md.
export default defineConfig({
  site: env.SITE_URL || 'https://tech.katta.cc',
  output: 'static',
  // /courses/foundations is served from courses/foundations.html, so no URL needs a trailing-slash redirect.
  trailingSlash: 'never',
  build: { format: 'file' },
  // Keep every script in a file, so the Content-Security-Policy can be script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [cloudflareHeaders(env.PUBLIC_API_URL || DEFAULT_API_URL)],
});
