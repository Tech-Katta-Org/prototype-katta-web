// The landing world as data. Nothing here imports three.js: a scene is plain objects, so it can be
// checked by tests and drawn twice (in 3D by src/three, as a still picture by src/scenes/still.ts).

export type Kind =
  | 'laptop'
  | 'terminal'
  | 'folder'
  | 'file'
  | 'process'
  | 'commit'
  | 'server'
  | 'lb'
  | 'cache'
  | 'db'
  | 'queue'
  | 'worker'
  | 'cdn';

/** One block on the floor. x runs left to right along the path code takes; z runs towards the reader. */
export interface Part {
  kind: Kind;
  x: number;
  z: number;
  /** What the part is called in its card and in the keyboard list. */
  name: string;
  /** A short pill that always sits under the part (when it is visible). */
  label?: string;
}

/**
 * A line on the floor between two parts, with request dots travelling along it.
 * The optional third entry puts a small marker of that kind's colour halfway along (the SSH link).
 */
export type Path = [from: string, to: string, marker?: Kind];

export interface Scene {
  parts: Record<string, Part>;
  paths: Record<string, Path>;
}

/** `hidden` is not drawn; `dim` is drawn at 35 %; `ok`, `busy` and `fail` add a halo (fail also turns the part red). */
export type Status = 'idle' | 'ok' | 'busy' | 'fail' | 'dim' | 'hidden';

/**
 * What the world shows at one moment. A part that is not listed is hidden, a path that is not listed is `off`
 * (a plain line, no dots), and a part without a tag has no tag.
 */
export interface State {
  parts?: Record<string, Status>;
  paths?: Record<string, 'on' | 'off' | 'fail'>;
  /** Mono pills floating above a part, by part id. */
  tags?: Record<string, string>;
  /** Request dots per second on every path that is `on`. */
  flow?: number;
}

/** Where the camera looks from. Angles are in degrees; azimuth 0 looks along -z, elevation 90 looks straight down. */
export interface Camera {
  target: [x: number, z: number];
  distance: number;
  azimuth: number;
  elevation: number;
}

export interface Step {
  scene: Scene;
  /** The state when the step is fully played. */
  state: State;
  /** Extra states played one after another while the reader stays on the step (scroll position, no timers). */
  beats?: State[];
  camera: Camera;
  /** Changes for a phone-sized screen, merged over `camera`. */
  cameraPhone?: Partial<Camera>;
}
