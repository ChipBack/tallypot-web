import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene as World,
  ShadowMaterial,
  SpotLight,
  type Texture,
  type WebGLRenderer,
} from "three";

/** What the gloss reflects: x, y, z, width, height, and a colour with its strength. */
const PANELS: [number, number, number, number, number, number, number][] = [
  [-1, 9, 2, 7, 2.2, 0xffffff, 9], // Overhead, the main shine.
  [-9, 3, 3, 1.2, 9, 0xffe4e0, 12], // A tall strip on the left.
  [5, 2, 10, 1.6, 8, 0xffd9d9, 3], // Behind the camera, for the final face.
  [-6, 6, 9, 5, 2, 0xff5068, 2.5],
  [9, 1, -2, 3, 9, 0xff1238, 11], // Crimson from the right.
  [-4, 0, -9, 12, 3, 0xc00a2a, 6], // Crimson from behind.
];

/** A dark room with a few glowing panels, turned into a reflection map. */
export function reflections(renderer: WebGLRenderer): Texture {
  const room = new World();
  const walls = new Mesh(
    new BoxGeometry(30, 30, 30),
    new MeshBasicMaterial({ color: 0x0b0203, side: BackSide }),
  );
  room.add(walls);
  for (const [x, y, z, width, height, color, strength] of PANELS) {
    const panel = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({
        color: new Color(color).multiplyScalar(strength),
      }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  return new PMREMGenerator(renderer).fromScene(room, 0.03).texture;
}

export interface Studio {
  /** Keeps the light on what the camera looks at, `height` above the floor. */
  follow: (height: number, time: number) => void;
}

/** The lamp that casts the soft shadow, crimson light behind, and the floor. */
export function furnish(world: World): Studio {
  const lamp = new SpotLight(0xffe9e4, 130, 0, 0.42, 1);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 9;
  lamp.shadow.bias = -0.0005;
  lamp.shadow.normalBias = 0.02;

  const glow = new PointLight(0xff1a3f, 70);
  const shine = new PointLight(0xffd0d0, 0);

  const floor = new Mesh(
    new PlaneGeometry(40, 40),
    new ShadowMaterial({ color: 0x030001, opacity: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;

  world.add(lamp, lamp.target, glow, shine, floor);
  return {
    follow(height, time) {
      lamp.position.set(-2.4, height + 8, 3.4);
      lamp.target.position.set(0, height, 0);
      glow.position.set(3.2, height + 1.4, -3.2);
      // Slides across the face of the last chip as it settles.
      shine.position.set(time * 5 - 11, height + 1.6, 2.6);
      shine.intensity = Math.max(0, height - 4) * 7;
    },
  };
}
