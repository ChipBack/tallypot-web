import {
  ACESFilmicToneMapping,
  Group,
  PCFShadowMap,
  PerspectiveCamera,
  Scene as World,
  WebGLRenderer,
} from "three";
import { type Chip, ChipMaker } from "./chip";
import { camera as cameraAt, CHIPS, falling, flying, shareOut } from "./motion";
import { furnish, reflections } from "./studio";

const FIELD_OF_VIEW = 28;

/** The size to draw at, in CSS pixels. */
export interface View {
  width: number;
  height: number;
  /** How many real pixels there are to each of those. */
  density: number;
}

export interface Scene {
  /** Draws what it looks like this many seconds after the start. */
  draw: (time: number) => void;
  /** Draws fewer pixels and no shadows from now on. */
  simplify: () => void;
}

/** Chips drop into a pile. The last one flies up and becomes the mark. */
export async function createScene(
  canvas: OffscreenCanvas,
  context: WebGL2RenderingContext,
  { width, height, density }: View,
): Promise<Scene> {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(Math.min(density, 2));
  renderer.setSize(width, height, false);

  const world = new World();
  world.environment = reflections(renderer);
  const studio = furnish(world);
  const piles = [new ChipMaker(), new ChipMaker(true)].map((maker) =>
    Array.from({ length: CHIPS }, () => maker.make()),
  );
  piles.forEach((chips, index) => {
    const pile = new Group();
    pile.add(...chips.map(({ object }) => object));
    pile.scale.y = index === 0 ? 1 : -1; // The second one is the reflection.
    world.add(pile);
  });

  // As `--mark` and `--lift` in splash.css, so that the words fit below it.
  const mark = Math.min(width * 0.46, height * 0.25);
  const lift = 36;
  const halfView = Math.tan(((FIELD_OF_VIEW / 2) * Math.PI) / 180);
  const distance = height / mark / halfView;
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, width / height, 0.1, 60);
  camera.setViewOffset(width, height, 0, lift, width, height);

  function draw(time: number) {
    for (const chips of piles) {
      chips.forEach((chip, index) => place(chip, index, time));
    }
    const { lookAt, distance: near, angle } = cameraAt(time);
    const away = distance * near;
    camera.position.set(
      0,
      lookAt + away * Math.sin(angle),
      away * Math.cos(angle),
    );
    camera.lookAt(0, lookAt, 0);
    studio.follow(lookAt, time);
    renderer.render(world, camera);
  }

  await renderer.compileAsync(world, camera);
  draw(0);
  return {
    draw,
    simplify() {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
    },
  };
}

function place({ object, share }: Chip, index: number, time: number) {
  const { height, tilt, turn } = falling(index, time);
  const flight = flying(time);
  if (index < CHIPS - 1 || flight.t === 0) {
    object.position.set(0, height, 0);
    object.rotation.set(-Math.PI / 2 + tilt, tilt / 2, turn);
    return;
  }
  object.position.set(flight.x - 0.1 * flight.t, flight.y, flight.z);
  object.rotation.set(flight.pitch, flight.yaw, turn * (1 - flight.t), "YXZ");
  share.position.x = shareOut(time);
}
