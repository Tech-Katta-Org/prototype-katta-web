// Types for the small part of three.js this site uses (src/three/*), so `astro check` passes without @types/three.
// Replace this file with the `@types/three` package (matching the pinned `three` version) when installs work.
declare module 'three' {
  export const SRGBColorSpace: string;
  export const PCFSoftShadowMap: number;

  export class Vector2 {
    x: number;
    y: number;
    set(x: number, y: number): this;
  }

  export class Vector3 {
    x: number;
    y: number;
    z: number;
    set(x: number, y: number, z: number): this;
    project(camera: Camera): this;
  }

  export class Color {
    constructor(color?: number | string);
    r: number;
    g: number;
    b: number;
    set(color: number | string | Color): this;
    setRGB(r: number, g: number, b: number): this;
    copy(color: Color): this;
    lerp(color: Color, alpha: number): this;
  }

  export class Euler {
    x: number;
    y: number;
    z: number;
  }

  export class Object3D {
    position: Vector3;
    rotation: Euler;
    scale: Vector3;
    visible: boolean;
    castShadow: boolean;
    receiveShadow: boolean;
    userData: Record<string, unknown>;
    add(...objects: Object3D[]): this;
    remove(...objects: Object3D[]): this;
    updateMatrixWorld(force?: boolean): void;
  }

  export class Group extends Object3D {}

  export class Scene extends Object3D {}

  export class Camera extends Object3D {}

  export class PerspectiveCamera extends Camera {
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    aspect: number;
    lookAt(x: number, y: number, z: number): void;
    setViewOffset(fullWidth: number, fullHeight: number, x: number, y: number, width: number, height: number): void;
  }

  export class BufferGeometry {
    dispose(): void;
    rotateX(angle: number): this;
    translate(x: number, y: number, z: number): this;
  }

  export class BoxGeometry extends BufferGeometry {
    constructor(width?: number, height?: number, depth?: number);
  }

  export class CylinderGeometry extends BufferGeometry {
    constructor(radiusTop?: number, radiusBottom?: number, height?: number, radialSegments?: number);
  }

  export class SphereGeometry extends BufferGeometry {
    constructor(radius?: number, widthSegments?: number, heightSegments?: number);
  }

  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number);
  }

  export class RingGeometry extends BufferGeometry {
    constructor(innerRadius?: number, outerRadius?: number, thetaSegments?: number);
  }

  export class Shape {
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    quadraticCurveTo(cpX: number, cpY: number, x: number, y: number): this;
  }

  export interface ExtrudeGeometryOptions {
    depth?: number;
    bevelEnabled?: boolean;
    bevelThickness?: number;
    bevelSize?: number;
    bevelSegments?: number;
    curveSegments?: number;
  }

  export class ExtrudeGeometry extends BufferGeometry {
    constructor(shape: Shape, options?: ExtrudeGeometryOptions);
  }

  export class Texture {
    colorSpace: string;
    dispose(): void;
  }

  export class CanvasTexture extends Texture {
    constructor(canvas: HTMLCanvasElement);
  }

  export interface MaterialParameters {
    color?: number | string | Color;
    opacity?: number;
    transparent?: boolean;
    depthWrite?: boolean;
    visible?: boolean;
    map?: Texture;
  }

  export class Material {
    opacity: number;
    transparent: boolean;
    visible: boolean;
    needsUpdate: boolean;
    dispose(): void;
  }

  export class MeshBasicMaterial extends Material {
    constructor(parameters?: MaterialParameters);
    color: Color;
  }

  export class MeshStandardMaterial extends Material {
    constructor(parameters?: MaterialParameters & { roughness?: number; metalness?: number });
    color: Color;
  }

  export class ShadowMaterial extends Material {
    constructor(parameters?: { opacity?: number });
  }

  export class Mesh extends Object3D {
    constructor(geometry?: BufferGeometry, material?: Material);
    geometry: BufferGeometry;
    material: Material;
  }

  export class Light extends Object3D {
    intensity: number;
  }

  export class HemisphereLight extends Light {
    constructor(skyColor?: number, groundColor?: number, intensity?: number);
  }

  export class OrthographicCamera extends Camera {
    left: number;
    right: number;
    top: number;
    bottom: number;
    near: number;
    far: number;
    updateProjectionMatrix(): void;
  }

  export class DirectionalLightShadow {
    mapSize: Vector2;
    camera: OrthographicCamera;
    bias: number;
  }

  export class DirectionalLight extends Light {
    constructor(color?: number, intensity?: number);
    target: Object3D;
    shadow: DirectionalLightShadow;
  }

  export interface Intersection {
    object: Object3D;
    distance: number;
  }

  export class Raycaster {
    setFromCamera(coords: Vector2, camera: Camera): void;
    intersectObjects(objects: Object3D[], recursive?: boolean): Intersection[];
  }

  export interface WebGLRendererParameters {
    canvas?: HTMLCanvasElement;
    antialias?: boolean;
    alpha?: boolean;
  }

  export class WebGLRenderer {
    constructor(parameters?: WebGLRendererParameters);
    shadowMap: { enabled: boolean; type: number };
    setClearColor(color: number, alpha?: number): void;
    setPixelRatio(value: number): void;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    render(scene: Scene, camera: Camera): void;
    dispose(): void;
    forceContextLoss(): void;
  }
}
