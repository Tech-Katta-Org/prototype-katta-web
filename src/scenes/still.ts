// The still picture of the world: the same scene, seen from straight above and drawn flat, as numbers for an SVG.
// It is what readers get without JavaScript, without WebGL, with reduced motion, and in the course cards.
import { boxAround, FOOTPRINT, KIND_TOKEN } from './landing';
import type { Kind, Scene } from './types';

export interface StillGroup {
  name: string;
  ids: readonly string[];
}

export interface StillOptions {
  /** SVG units per world unit. */
  unit: number;
  /** Draw the names of the groups and of the parts. */
  labels: boolean;
}

export interface Still {
  width: number;
  height: number;
  groups: { name: string; x: number; y: number; w: number; h: number }[];
  parts: {
    id: string;
    kind: Kind;
    token: string;
    x: number;
    y: number;
    w: number;
    h: number;
    round: boolean;
    label?: string;
  }[];
  lines: {
    id: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    marker?: { x: number; y: number; token: string };
  }[];
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

// Kinds drawn as a circle from above.
const ROUND = new Set<Kind>(['commit', 'cdn', 'lb', 'worker', 'db']);

export function stillOf(scene: Scene, groups: readonly StillGroup[], { unit, labels }: StillOptions): Still {
  const ids = groups.flatMap((g) => g.ids);
  const whole = boxAround(scene, ids, 1.1);
  const px = (x: number): number => round1((x - whole.x0) * unit);
  const py = (z: number): number => round1((z - whole.z0) * unit);
  const shown = new Set(ids);

  const out: Still = {
    width: round1((whole.x1 - whole.x0) * unit),
    height: round1((whole.z1 - whole.z0) * unit),
    groups: [],
    parts: [],
    lines: [],
  };

  for (const g of groups) {
    const box = boxAround(scene, g.ids, 0.8);
    out.groups.push({
      name: g.name,
      x: px(box.x0),
      y: py(box.z0),
      w: round1((box.x1 - box.x0) * unit),
      h: round1((box.z1 - box.z0) * unit),
    });
  }

  for (const id of ids) {
    const part = scene.parts[id];
    if (!part) continue;
    const [fw, fd] = FOOTPRINT[part.kind];
    const w = round1(fw * unit * 0.86);
    const h = round1(fd * unit * 0.86);
    out.parts.push({
      id,
      kind: part.kind,
      token: KIND_TOKEN[part.kind],
      x: round1(px(part.x) - w / 2),
      y: round1(py(part.z) - h / 2),
      w,
      h,
      round: ROUND.has(part.kind),
      label: labels ? part.label : undefined,
    });
  }

  for (const [id, [from, to, marker]] of Object.entries(scene.paths)) {
    if (!shown.has(from) || !shown.has(to)) continue;
    const a = scene.parts[from];
    const b = scene.parts[to];
    const line: Still['lines'][number] = { id, x1: px(a.x), y1: py(a.z), x2: px(b.x), y2: py(b.z) };
    if (marker) {
      line.marker = {
        x: round1((line.x1 + line.x2) / 2),
        y: round1((line.y1 + line.y2) / 2),
        token: KIND_TOKEN[marker],
      };
    }
    out.lines.push(line);
  }
  return out;
}
