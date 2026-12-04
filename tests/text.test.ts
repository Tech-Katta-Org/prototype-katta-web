import { describe, expect, it } from 'vitest';
import { countLabel, pad2, plural, shortTitle } from '../src/lib/text';

describe('countLabel', () => {
  it('uses the singular for exactly one', () => {
    expect(countLabel(1, 'module')).toBe('01 module');
    expect(countLabel(1, 'course')).toBe('01 course');
  });

  it('uses the plural for everything else', () => {
    expect(countLabel(0, 'module')).toBe('00 modules');
    expect(countLabel(2, 'module')).toBe('02 modules');
    expect(countLabel(23, 'lesson')).toBe('23 lessons');
    expect(countLabel(12, 'story', 'stories')).toBe('12 stories');
  });
});

describe('pad2', () => {
  it('pads to two digits and leaves longer numbers alone', () => {
    expect(pad2(4)).toBe('04');
    expect(pad2(104)).toBe('104');
  });
});

describe('shortTitle', () => {
  it('drops the list of topics after the first colon', () => {
    expect(shortTitle('Pipes and redirection: stdin, stdout, stderr, >, >>')).toBe('Pipes and redirection');
    expect(shortTitle('The shell: what happens when you type a command')).toBe('The shell');
  });

  it('keeps a title that has none, or only a colon with no space after it', () => {
    expect(shortTitle('Resolving merge conflicts')).toBe('Resolving merge conflicts');
    expect(shortTitle('stash, cherry-pick and tags')).toBe('stash, cherry-pick and tags');
    expect(shortTitle('Inside .git: blobs, trees')).toBe('Inside .git');
    expect(shortTitle('a:b')).toBe('a:b');
    expect(shortTitle(': odd')).toBe(': odd');
  });
});

describe('plural', () => {
  it('uses the singular for exactly one, without padding', () => {
    expect(plural(1, 'module')).toBe('1 module');
    expect(plural(0, 'module')).toBe('0 modules');
    expect(plural(23, 'lesson')).toBe('23 lessons');
    expect(plural(2, 'track', 'tracks!')).toBe('2 tracks!');
  });
});
