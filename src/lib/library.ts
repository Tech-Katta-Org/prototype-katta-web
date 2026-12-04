// The library: every track Tech Katta plans, as data. Only the tracks marked `live` have lessons; each of those names
// its API course, and the home page fails the build if the API does not list it. Everything else is "Coming soon"
// and promises no date.
import type { CourseSummary } from './api';

export const GROUPS = ['Foundations', 'AI', 'Robotics'] as const;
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
    line: 'The shell, Git and shipping to a server: from your first command to a deployed app.',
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
  {
    title: 'AI Engineering',
    line: 'Build with models, retrieval and agents.',
    group: 'AI',
    glyph: 'spark',
    status: 'soon',
  },
  {
    title: 'Inference Engineering',
    line: 'Serve models fast and cheap: latency, batching, KV cache, quantization.',
    group: 'AI',
    glyph: 'bolt',
    status: 'soon',
  },
  {
    title: 'AI Research',
    line: 'From the maths to transformers and landmark papers.',
    group: 'AI',
    glyph: 'sigma',
    status: 'soon',
  },
  {
    title: 'ML Maths',
    line: 'Linear algebra, calculus and probability for machine learning.',
    group: 'AI',
    glyph: 'matrix',
    status: 'soon',
  },
  {
    title: 'LLM Training',
    line: 'Pretraining, then post-training: RLHF and DPO.',
    group: 'AI',
    glyph: 'layers',
    status: 'soon',
  },
  {
    title: 'LLM Fine-tuning',
    line: 'Pick the data, train a LoRA, prove it improved.',
    group: 'AI',
    glyph: 'sliders',
    status: 'soon',
  },
  {
    title: 'Reinforcement Learning',
    line: 'Agents, rewards and policies from scratch.',
    group: 'AI',
    glyph: 'loop',
    status: 'soon',
  },
  {
    title: 'Diffusion Models',
    line: 'How image models turn noise into pictures.',
    group: 'AI',
    glyph: 'noise',
    status: 'soon',
  },
  {
    title: 'AI Agents',
    line: 'The agent loop: tools, context and permissions.',
    group: 'AI',
    glyph: 'nodes',
    status: 'soon',
  },
  {
    title: 'AI Safety and Security',
    line: 'Prompt injection, jailbreaks and defences that hold.',
    group: 'AI',
    glyph: 'shield',
    status: 'soon',
  },
  {
    title: 'Forward-Deployed Engineering',
    line: 'Shipping AI inside real companies.',
    group: 'AI',
    glyph: 'plane',
    status: 'soon',
  },
  {
    title: 'Robotics',
    line: 'ROS 2, simulation, control and perception.',
    group: 'Robotics',
    glyph: 'robot',
    status: 'soon',
  },
  {
    title: 'Build a Robot Arm',
    line: 'A real arm on your desk, taught by showing.',
    group: 'Robotics',
    glyph: 'arm',
    status: 'soon',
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
