import { describe, expect, it } from 'vitest';
import { inline, plain, safeHref } from '../src/lib/markdown';

describe('safeHref', () => {
  it('keeps http(s), mailto and relative links', () => {
    expect(safeHref('https://example.com/a')).toBe('https://example.com/a');
    expect(safeHref('HTTP://example.com')).toBe('HTTP://example.com');
    expect(safeHref('mailto:a@example.com')).toBe('mailto:a@example.com');
    expect(safeHref('/courses/foundations')).toBe('/courses/foundations');
    expect(safeHref('#section')).toBe('#section');
    expect(safeHref('lesson-2')).toBe('lesson-2');
  });

  it('drops other schemes, including ones hidden by whitespace or case', () => {
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('JaVaScRiPt:alert(1)')).toBeNull();
    expect(safeHref('java\tscript:alert(1)')).toBeNull();
    expect(safeHref(' javascript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,<b>')).toBeNull();
    expect(safeHref('vbscript:x')).toBeNull();
  });

  it('drops protocol-relative links that leave the site', () => {
    expect(safeHref('//evil.example')).toBeNull();
    expect(safeHref('\\\\evil.example')).toBeNull();
    expect(safeHref('/\\evil.example')).toBeNull();
    expect(safeHref('')).toBeNull();
  });
});

describe('inline', () => {
  it('renders emphasis and code', () => {
    expect(inline('**bold** and `ls -la`')).toBe('<strong>bold</strong> and <code>ls -la</code>');
  });

  it('shows raw HTML as text', () => {
    expect(inline('<script>alert(1)</script>')).not.toContain('<script>');
    expect(inline('<img src=x onerror=alert(1)>')).toContain('&lt;img');
  });

  it('removes unsafe links but keeps their text', () => {
    expect(inline('[click](javascript:alert(1))')).toBe('click');
    expect(inline('![x](javascript:alert(1))')).toBe('x');
  });

  it('opens external links in a new tab and escapes attributes', () => {
    const html = inline('[a](https://example.com/?q="x" "t\'")');
    expect(html).toContain('rel="noopener noreferrer" target="_blank"');
    expect(html).not.toMatch(/href="[^"]*"x/);
  });

  it('keeps relative links in the same tab', () => {
    expect(inline('[next](/courses/foundations)')).toBe('<a href="/courses/foundations">next</a>');
  });
});

describe('plain', () => {
  it('strips inline markers and keeps link text', () => {
    expect(plain('Use **`git rebase`** [docs](https://git-scm.com)')).toBe('Use git rebase docs');
  });
});
