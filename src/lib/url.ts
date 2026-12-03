// Pages are built as files (courses/foundations.html), but served without the extension. This turns
// a built path into the URL readers and search engines see: /index.html → /, /a/b.html → /a/b,
// /a/index.html → /a (Cloudflare drops trailing slashes, so /a/ would only redirect).
export function cleanPath(path: string): string {
  const p = path.replace(/\.html$/, '').replace(/\/index$/, '');
  return p === '' ? '/' : p;
}
