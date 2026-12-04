// Where the API lives. Set PUBLIC_API_URL at build time to point the site elsewhere (for example a
// local API at http://localhost:5100). It is baked into the pages and the browser scripts.
export const API_URL: string = (import.meta.env.PUBLIC_API_URL || 'https://api-v2.katta.cc').replace(/\/+$/, '');

export const SITE_NAME = 'Tech Katta';
export const TAGLINE = 'systems, explained by building';
export const DESCRIPTION =
  'Short, hands-on lessons on how real servers and systems work, for senior engineers: Linux commands today, system design next.';
