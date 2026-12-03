// The API sends HTML-escaped text with <mark> around matches. Keep exactly that: any other tag is
// removed, so nothing but <mark> can ever reach the page. Markdown markers the snippet cuts through
// (heading hashes, ** and backticks) are dropped so they don't show as raw symbols.
export function safeSnippet(snippet: string): string {
  return snippet
    .replace(/<(?!\/?mark>)[^>]*>/gi, '')
    .replace(/<(?!\/?mark>)/gi, '&lt;')
    .replace(/^#{1,6} /gm, '')
    .replace(/\*\*|`/g, '');
}
