// One builder for each kind of part: chunky matte blocks with slightly rounded edges, standing on y = 0.
// Everything is made from a few shapes (rounded blocks, pucks, a sphere) and the geometries are shared.
import {
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
} from 'three';
import type { Kind } from '../scenes/types';

/** Which colour a material takes: the kind's pastel, a lighter or a darker shade of it, a fixed accent, or none (a texture). */
export type Role = 'body' | 'light' | 'dark' | 'accent' | 'screen';

export interface Tint {
  material: MeshStandardMaterial | MeshBasicMaterial;
  role: Role;
}

export interface Built {
  group: Group;
  /** How tall the part stands, for placing its tag above it. */
  height: number;
  tints: Tint[];
  /** Every mesh of the part, for shadows and for hit tests. */
  meshes: Mesh[];
}

/** Everything a world creates and must free again: shared geometries and textures, per-part materials. */
export class Resources {
  private readonly geometries = new Map<string, BufferGeometry>();
  private readonly owned: { dispose(): void }[] = [];

  geometry(key: string, make: () => BufferGeometry): BufferGeometry {
    let g = this.geometries.get(key);
    if (!g) {
      g = make();
      this.geometries.set(key, g);
    }
    return g;
  }

  track<T extends { dispose(): void }>(thing: T): T {
    this.owned.push(thing);
    return thing;
  }

  /** Frees one thing now (a part that left) and forgets it. */
  release(thing: { dispose(): void }): void {
    thing.dispose();
    const i = this.owned.indexOf(thing);
    if (i >= 0) this.owned.splice(i, 1);
  }

  disposeAll(): void {
    for (const g of this.geometries.values()) g.dispose();
    this.geometries.clear();
    for (const o of this.owned) o.dispose();
    this.owned.length = 0;
  }
}

/** A box with rounded corners (in plan) and slightly rounded edges, w wide, h tall, d deep, standing on y = 0. */
export function roundedBlock(w: number, h: number, d: number, radius = 0.14, bevel = 0.04): BufferGeometry {
  const b = Math.min(bevel, h / 2 - 0.001, w / 4, d / 4);
  // The bevel grows the outline by `b` on every side, so the shape is made smaller by that much.
  const sw = w - 2 * b;
  const sd = d - 2 * b;
  const r = Math.max(0.001, Math.min(radius, sw / 2, sd / 2));
  const x = -sw / 2;
  const y = -sd / 2;
  const shape = new Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + sw - r, y);
  shape.quadraticCurveTo(x + sw, y, x + sw, y + r);
  shape.lineTo(x + sw, y + sd - r);
  shape.quadraticCurveTo(x + sw, y + sd, x + sw - r, y + sd);
  shape.lineTo(x + r, y + sd);
  shape.quadraticCurveTo(x, y + sd, x, y + sd - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const geometry = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, h - 2 * b),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 5,
  });
  // The shape lies in x/y and is pushed out along z; stand it up so the push becomes height.
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, b, 0);
  return geometry;
}

/** The prompt on the terminal's screen. Static, so it is made once. */
function promptTexture(resources: Resources): CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#15151b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#3a3a46';
  for (const x of [20, 38, 56]) {
    ctx.beginPath();
    ctx.arc(x, 20, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4f3f0';
  ctx.font = '600 64px "Geist Mono Variable", ui-monospace, Menlo, Consolas, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('$ _', 28, 104);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return resources.track(texture);
}

// Marigold, for the small indicator lights on servers.
const MARIGOLD = 0xffc247;

class Builder {
  readonly group = new Group();
  readonly tints: Tint[] = [];
  readonly meshes: Mesh[] = [];

  private readonly resources: Resources;

  constructor(resources: Resources) {
    this.resources = resources;
  }

  private material(role: Role): MeshStandardMaterial | MeshBasicMaterial {
    // Every material is transparent from the start, so fading a part in or out never rebuilds a shader.
    const material =
      role === 'accent'
        ? new MeshBasicMaterial({ color: MARIGOLD, transparent: true })
        : new MeshStandardMaterial({ roughness: 0.8, metalness: 0, transparent: true });
    this.resources.track(material);
    this.tints.push({ material, role });
    return material;
  }

  private add(mesh: Mesh, x: number, y: number, z: number, parent: Group = this.group): Mesh {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  /** A rounded block whose bottom is at y, centred on x and z. */
  block(
    role: Role,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    parent?: Group,
    radius = 0.14,
  ): Mesh {
    const key = `block:${w}:${h}:${d}:${radius}`;
    const geometry = this.resources.geometry(key, () => roundedBlock(w, h, d, radius));
    return this.add(new Mesh(geometry, this.material(role)), x, y, z, parent);
  }

  /** A round (or, with few sides, a hexagonal or octagonal) puck whose bottom is at y. */
  puck(
    role: Role,
    radiusTop: number,
    radiusBottom: number,
    h: number,
    sides: number,
    x: number,
    y: number,
    z: number,
  ): Mesh {
    const key = `puck:${radiusTop}:${radiusBottom}:${h}:${sides}`;
    const geometry = this.resources.geometry(key, () =>
      new CylinderGeometry(radiusTop, radiusBottom, h, sides).translate(0, h / 2, 0),
    );
    return this.add(new Mesh(geometry, this.material(role)), x, y, z);
  }

  sphere(role: Role, radius: number, x: number, y: number, z: number): Mesh {
    const geometry = this.resources.geometry(`sphere:${radius}`, () => new SphereGeometry(radius, 24, 16));
    return this.add(new Mesh(geometry, this.material(role)), x, y, z);
  }

  screen(w: number, d: number, x: number, y: number, z: number): void {
    const texture = promptTexture(this.resources);
    const material = this.resources.track(new MeshBasicMaterial({ map: texture ?? undefined, transparent: true }));
    // Not tinted: the picture is the texture, in both themes. Opacity still follows the part (see world.ts).
    this.tints.push({ material, role: 'screen' });
    const geometry = this.resources.geometry(`plane:${w}:${d}`, () => new PlaneGeometry(w, d).rotateX(-Math.PI / 2));
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    this.meshes.push(mesh);
  }

  build(height: number): Built {
    return { group: this.group, height, tints: this.tints, meshes: this.meshes };
  }
}

type Make = (b: Builder) => number;

// Each maker draws one kind around x = 0, z = 0, on y = 0, and returns how tall it is.
const MAKERS: Record<Kind, Make> = {
  // A thin base and an open lid with a dark screen, leaning back a little.
  laptop(b) {
    b.block('body', 2.2, 0.14, 1.5, 0, 0, 0.1);
    const lid = new Group();
    lid.position.set(0, 0.14, -0.6);
    lid.rotation.x = -0.28;
    b.group.add(lid);
    b.block('body', 2.2, 1.35, 0.1, 0, 0, 0, lid, 0.08);
    b.block('dark', 1.92, 1.08, 0.03, 0, 0.13, 0.055, lid, 0.05);
    return 1.45;
  },
  // A slab with a screen on top and a prompt on it.
  terminal(b) {
    b.block('body', 2.2, 0.32, 1.6, 0, 0, 0);
    b.screen(1.9, 1.3, 0, 0.325, 0);
    return 0.34;
  },
  // A flat tile with a tab.
  folder(b) {
    b.block('body', 2, 0.2, 1.5, 0, 0, 0.05);
    b.block('light', 0.7, 0.2, 0.22, -0.6, 0, -0.7, undefined, 0.07);
    return 0.2;
  },
  // A thinner tile with a corner folded over.
  file(b) {
    b.block('body', 1.1, 0.1, 1.5, 0, 0, 0);
    const fold = b.block('light', 0.36, 0.12, 0.36, 0.4, 0, -0.62, undefined, 0.05);
    fold.rotation.y = Math.PI / 4;
    return 0.12;
  },
  // A short rounded box with a dark slot in front.
  process(b) {
    b.block('body', 1.3, 0.8, 1, 0, 0, 0, undefined, 0.22);
    b.block('dark', 0.5, 0.12, 0.04, 0, 0.4, 0.5, undefined, 0.02);
    return 0.8;
  },
  // A small round puck.
  commit(b) {
    b.puck('body', 0.5, 0.5, 0.3, 28, 0, 0, 0);
    b.puck('light', 0.3, 0.3, 0.02, 24, 0, 0.3, 0);
    return 0.32;
  },
  // A cube with two dark slots and a marigold light on each.
  server(b) {
    b.block('body', 1.45, 1.75, 1.45, 0, 0, 0, undefined, 0.16);
    for (const y of [1.25, 0.9]) {
      b.block('dark', 1, 0.12, 0.04, -0.12, y, 0.73, undefined, 0.02);
      b.block('accent', 0.12, 0.12, 0.04, 0.45, y, 0.74, undefined, 0.02);
    }
    return 1.75;
  },
  // A hexagonal puck.
  lb(b) {
    b.puck('body', 0.85, 0.85, 0.5, 6, 0, 0, 0);
    b.puck('light', 0.5, 0.5, 0.02, 6, 0, 0.5, 0);
    return 0.52;
  },
  // A low box with a lighter lid.
  cache(b) {
    b.block('body', 1.5, 0.7, 1.5, 0, 0, 0);
    b.block('light', 1.1, 0.04, 1.1, 0, 0.7, 0, undefined, 0.1);
    return 0.74;
  },
  // A stack of three cylinders.
  db(b) {
    for (const y of [0, 0.44, 0.88]) b.puck('body', 0.75, 0.75, 0.38, 32, 0, y, 0);
    for (const y of [0.38, 0.82]) b.puck('dark', 0.68, 0.68, 0.06, 28, 0, y, 0);
    return 1.26;
  },
  // A long low slab with partition grooves across it.
  queue(b) {
    b.block('body', 2.9, 0.5, 1, 0, 0, 0);
    for (const x of [-0.9, -0.3, 0.3, 0.9]) b.block('dark', 0.06, 0.03, 0.86, x, 0.5, 0, undefined, 0.02);
    return 0.53;
  },
  // An octagonal puck.
  worker(b) {
    b.puck('body', 0.8, 0.8, 0.5, 8, 0, 0, 0);
    b.puck('light', 0.45, 0.45, 0.02, 8, 0, 0.5, 0);
    return 0.52;
  },
  // A sphere on a short stand.
  cdn(b) {
    b.puck('body', 0.22, 0.28, 0.3, 16, 0, 0, 0);
    b.sphere('body', 0.6, 0, 0.9, 0);
    return 1.5;
  },
};

/** Builds one part. Its materials are not coloured yet: the world tints them from the palette. */
export function buildKind(kind: Kind, resources: Resources): Built {
  const builder = new Builder(resources);
  const height = MAKERS[kind](builder);
  return builder.build(height);
}
