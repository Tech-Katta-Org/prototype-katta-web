// Small text helpers shared by the pages.

/** 5 → "05". */
export const pad2 = (n: number): string => String(n).padStart(2, '0');

/** A padded count with its noun, singular for exactly one: 1 → "01 module", 2 → "02 modules". */
export function countLabel(n: number, one: string, many = `${one}s`): string {
  return `${pad2(n)} ${n === 1 ? one : many}`;
}

/** A count with its noun, singular for exactly one: 1 → "1 module", 23 → "23 lessons". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** A lesson title without its list of topics: "Pipes and redirection: stdin, stdout, …" → "Pipes and redirection". */
export function shortTitle(title: string): string {
  const head = title.split(': ')[0].trim();
  return head === '' ? title : head;
}
