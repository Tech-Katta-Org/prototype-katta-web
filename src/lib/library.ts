// The library: every track Tech Katta plans, as data. Only the tracks marked `live` have lessons; each of those names
// its API course, and the home page fails the build if the API does not list it. Everything else is "Coming soon"
// and promises no date.
import type { CourseSummary } from './api';

export const GROUPS = ['Foundations'] as const;
export type Group = (typeof GROUPS)[number];

/** The drawing on a track's card (see components/Glyph.astro). */
export type GlyphName =
  | 'prompt'
  | 'grid'
  | 'spark'
  | 'bolt'
  | 'sigma'
  | 'matrix'
  | 'layers'
  | 'sliders'
  | 'loop'
  | 'noise'
  | 'nodes'
  | 'shield'
  | 'plane'
  | 'robot'
  | 'arm';

export type Track = {
  title: string;
  line: string;
  group: Group;
  glyph: GlyphName;
} & ({ status: 'live'; course: string } | { status: 'soon'; course?: string });

export const COURSE_SLUG = 'foundations';

export const LIBRARY: Track[] = [
  {
    title: 'Software Engineering Foundations',
    line: 'The Linux commands you use on real servers: files, pipes, permissions, processes, services and scripts.',
    group: 'Foundations',
    glyph: 'prompt',
    status: 'live',
    course: COURSE_SLUG,
  },
  {
    title: 'System Design',
    line: 'How real systems handle many users: latency, caching, databases, queues and scaling.',
    group: 'Foundations',
    glyph: 'grid',
    status: 'soon',
    course: 'system-design',
  },
];

/** The course slugs of the tracks that are live: the API must list every one of them as an open course. */
export function liveCourseSlugs(tracks: readonly Track[] = LIBRARY): string[] {
  return tracks.flatMap((t) => (t.status === 'live' ? [t.course] : []));
}

export interface ResolvedTrack {
  title: string;
  line: string;
  group: Group;
  glyph: GlyphName;
  /** Live tracks only: the course page and the number of lessons the API reports. */
  live?: { slug: string; lessons: number };
}

/**
 * Joins the library to the API's course list. A live track must be an open course with lessons (otherwise this
 * throws, so a broken API never ships a dead link). A coming-soon track the API also lists takes the API's title and
 * summary, so the words stay the API's.
 */
export function resolveTracks(tracks: readonly Track[], courses: readonly CourseSummary[]): ResolvedTrack[] {
  const bySlug = new Map(courses.map((c) => [c.slug, c]));
  return tracks.map((t) => {
    const listed = t.course ? bySlug.get(t.course) : undefined;
    if (t.status === 'live') {
      if (!listed || listed.status !== 'open' || listed.lessonCount < 1)
        throw new Error(`The library lists "${t.title}" as live, but the API has no open course "${t.course}".`);
      return { ...t, live: { slug: listed.slug, lessons: listed.lessonCount } };
    }
    const soon = listed?.status === 'coming_soon' ? listed : undefined;
    return { ...t, title: soon?.title ?? t.title, line: soon?.summary ?? t.line };
  });
}
