import {
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  Shape,
  TorusGeometry,
} from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

export const CHIP_HEIGHT = 0.3;
const OUTER = 1;
const INNER = 0.52;
const BEVEL = 0.045;
/** Half of the share's angle, and the gap on each side of it. */
const HALF_SHARE = Math.PI / 4;
const GAP = 0.035;
/** Edges that turn by less than this look round, not like facets. */
const SMOOTH_BELOW = 0.6;

export interface Chip {
  /** Its face looks along +z, like the mark. */
  object: Group;
  /** The white part. Moving it along x takes it out of the chip. */
  share: Mesh;
}

/** Makes chips that all use the same shapes and materials. */
export class ChipMaker {
  private readonly body = sector(HALF_SHARE + GAP, 2 * Math.PI - HALF_SHARE - GAP);
  private readonly share = sector(-HALF_SHARE + GAP, HALF_SHARE - GAP);
  private readonly core = new CylinderGeometry(
    INNER,
    INNER,
    CHIP_HEIGHT * 0.55,
    64,
  ).rotateX(Math.PI / 2);
  private readonly rim = new TorusGeometry(INNER + 0.01, 0.022, 12, 64);
  /** A raised line on the face, only there to catch the light. */
  private readonly ridge = new TorusGeometry(
    OUTER * 0.86,
    0.018,
    8,
    96,
    2 * Math.PI - 2 * (HALF_SHARE + GAP) - 0.1,
  ).rotateZ(HALF_SHARE + GAP + 0.05);
  private readonly red = gloss(0xb00420);
  private readonly white = gloss(0xffeeea);
  private readonly dark = gloss(0x1c0206);
  private readonly metal = new MeshPhysicalMaterial({
    color: 0xff8f9c,
    metalness: 1,
    roughness: 0.22,
  });

  /** With `fade`, they look like reflections in a dark, polished floor. */
  constructor(fade = false) {
    if (!fade) return;
    for (const material of [this.red, this.white, this.dark, this.metal]) {
      fadeBelow(material);
    }
  }

  make(): Chip {
    const share = this.mesh(this.share, this.white);
    const object = new Group();
    const rim = this.mesh(this.rim, this.metal);
    rim.position.z = CHIP_HEIGHT * 0.3;
    const ridge = this.mesh(this.ridge, this.red);
    ridge.position.z = CHIP_HEIGHT / 2;
    object.add(
      this.mesh(this.body, this.red),
      ridge,
      this.mesh(this.core, this.dark),
      rim,
      share,
    );
    return { object, share };
  }

  private mesh(shape: BufferGeometry, material: Material) {
    const mesh = new Mesh(shape, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** Part of a thick ring with rounded edges, between two angles. */
function sector(from: number, to: number): BufferGeometry {
  const shape = new Shape();
  shape.absarc(0, 0, OUTER - BEVEL, from, to, false);
  shape.absarc(0, 0, INNER + BEVEL, to, from, true);
  shape.closePath();
  const depth = CHIP_HEIGHT - 2 * BEVEL;
  const flat = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    bevelSegments: 5,
    curveSegments: 48,
  }).translate(0, 0, -depth / 2);
  return toCreasedNormals(flat, SMOOTH_BELOW);
}

/** Like lacquer: a coloured body under a clear, shiny coat. */
function gloss(color: number): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color,
    roughness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
}

/**
 * Lets a reflection fade out the further it is below the floor. It writes the
 * canvas's own transparency, so chips still hide the ones behind them.
 */
function fadeBelow(material: MeshPhysicalMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying float vHeight;\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvHeight = (modelMatrix * vec4(transformed, 1.0)).y;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vHeight;\nvoid main() {")
      .replace(
        "#include <dithering_fragment>",
        "gl_FragColor *= 0.38 * smoothstep(-1.5, 0.0, vHeight);",
      );
  };
}
