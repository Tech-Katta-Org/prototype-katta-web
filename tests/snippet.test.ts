import { describe, expect, it } from 'vitest';
import { safeSnippet } from '../src/lib/snippet';

describe('safeSnippet', () => {
  it('keeps <mark> and nothing else', () => {
    expect(safeSnippet('a <mark>rebase</mark> b')).toBe('a <mark>rebase</mark> b');
    expect(safeSnippet('<img src=x onerror=alert(1)>hi')).toBe('hi');
    expect(safeSnippet('<mark onclick="x">a</mark>')).toBe('a</mark>');
    expect(safeSnippet('<script>alert(1)</script>')).toBe('alert(1)');
  });

  it('escapes a stray < that does not start a tag', () => {
    expect(safeSnippet('a < b <svg')).toBe('a &lt; b &lt;svg');
  });

  it('drops Markdown markers', () => {
    expect(safeSnippet('## Title\n**<mark>Rebasing</mark>** uses `git`')).toBe('Title\n<mark>Rebasing</mark> uses git');
  });
});
