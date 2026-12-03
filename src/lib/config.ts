// Where the API lives. Set PUBLIC_API_URL at build time to point the site elsewhere (for example a
// local API at http://localhost:5100). It is baked into the pages and the browser scripts.
export const API_URL: string = (import.meta.env.PUBLIC_API_URL || 'https://api-v2.katta.cc').replace(/\/+$/, '');

export const SITE_NAME = 'Tech Katta';
export const TAGLINE = 'Read how real software works.';
export const DESCRIPTION =
  'Free lessons on the tools and systems behind real software: the Linux shell, Git, servers and system design. Written to read on a phone or a laptop.';
