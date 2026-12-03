import { describe, expect, it } from 'vitest';
import { countLessons, lessonsBySlug, type CourseDetail } from '../src/lib/api';

const lesson = (slug: string, readingMinutes = 5) => ({ slug, title: slug, summary: '', isFree: true, readingMinutes });

const detail: CourseDetail = {
  course: { slug: 'c', title: 'C', summary: '', status: 'open' },
  modules: [
    { position: 1, slug: 'm1', title: 'M1', summary: '', lessons: [lesson('a'), lesson('b')] },
    { position: 2, slug: 'm2', title: 'M2', summary: '', lessons: [lesson('c')] },
  ],
};

describe('lessonsBySlug', () => {
  it('numbers lessons across modules, starting at 1', () => {
    const map = lessonsBySlug(detail);
    expect([...map.keys()]).toEqual(['a', 'b', 'c']);
    expect(map.get('a')?.number).toBe(1);
    expect(map.get('c')?.number).toBe(3);
    expect(map.get('c')?.lesson.slug).toBe('c');
    expect(map.get('nope')).toBeUndefined();
  });

  it('counts lessons across modules', () => {
    expect(countLessons(detail)).toBe(3);
    expect(countLessons({ ...detail, modules: [] })).toBe(0);
  });
});
