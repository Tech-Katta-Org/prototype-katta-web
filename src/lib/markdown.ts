// Inline Markdown (bold, italic, `code`, links) inside lesson blocks, rendered to HTML at build time.
// The API promises no raw HTML and only http(s), mailto or relative links; this enforces both anyway,
// so a mistake in a lesson can never put markup or a javascript: link on the page.
import { Marked, type Tokens } from 'marked';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function safeHref(href: string): string | null {
  // Browsers drop tabs and newlines inside URLs and read "\" as "/", so check the URL as they will.
  // eslint-disable-next-line no-control-regex
  const h = href.replace(/[\u0000- \u007f]+/g, '').replace(/\\/g, '/');
  if (/^(https?:|mailto:)/i.test(h)) return h;
  // Anything else must be relative: no scheme, and not "//host" (that leaves the site).
  if (h === '' || h.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(h)) return null;
  return h;
}

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    // Raw HTML in a lesson is shown as text, never as markup.
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const safe = safeHref(href);
      if (!safe) return text;
      const external = /^https?:/i.test(safe);
      const t = title ? ` title="${escapeHtml(title)}"` : '';
      const rel = external ? ' rel="noopener noreferrer" target="_blank"' : '';
      return `<a href="${escapeHtml(safe)}"${t}${rel}>${text}</a>`;
    },
    image({ href, text }: Tokens.Image) {
      const safe = safeHref(href);
      if (!safe) return escapeHtml(text);
      return `<img src="${escapeHtml(safe)}" alt="${escapeHtml(text)}" loading="lazy" decoding="async">`;
    },
  },
});

export function inline(md: string): string {
  return marked.parseInline(md, { async: false }) as string;
}

// Plain text for <title> and meta tags: inline Markdown markers removed.
export function plain(md: string): string {
  return md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}
