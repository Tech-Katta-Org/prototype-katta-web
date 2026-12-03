import { describe, expect, it } from 'vitest';
import { cleanPath } from '../src/lib/url';

describe('cleanPath', () => {
  it('drops .html and index', () => {
    expect(cleanPath('/index.html')).toBe('/');
    expect(cleanPath('/courses/foundations.html')).toBe('/courses/foundations');
    expect(cleanPath('/courses/foundations/lessons/processes.html')).toBe('/courses/foundations/lessons/processes');
    expect(cleanPath('/search')).toBe('/search');
    expect(cleanPath('/')).toBe('/');
    expect(cleanPath('/courses/foundations/lessons/index.html')).toBe('/courses/foundations/lessons');
  });
});
