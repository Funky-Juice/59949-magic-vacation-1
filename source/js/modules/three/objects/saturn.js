import {
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  SphereGeometry,
  Vector2,
} from 'three';
import {createMaterial} from '../materials';
import {setMeshShadows} from '../shadows';

const DEGREE = Math.PI / 180;
const ROUND_SEGMENTS = 32;

const LIGHT_PALETTE = {
  planet: `DominantRed`,
  ring: `BrightPurple`,
  rope: `MetalGrey`,
};

const PLANET_RADIUS = 60;
const BEAD_RADIUS = 10;
const BEAD_Y = 120;
const RING_INNER_RADIUS = 80;
const RING_WIDTH = 40;
const RING_THICKNESS = 2;
const RING_TILT = 18 * DEGREE;
const ROPE_RADIUS = 1;
const ROPE_HEIGHT = 1000;
const ROPE_Y = 500;

const ringPoints = () => {
  const outerRadius = RING_INNER_RADIUS + RING_WIDTH;
  const halfThickness = RING_THICKNESS / 2;

  return [
    new Vector2(outerRadius, -halfThickness),
    new Vector2(outerRadius, halfThickness),
    new Vector2(RING_INNER_RADIUS, halfThickness),
    new Vector2(RING_INNER_RADIUS, -halfThickness),
    new Vector2(outerRadius, -halfThickness),
  ];
};

export default class Saturn extends Group {
  constructor(palette = LIGHT_PALETTE, {withRope = true} = {}) {
    super();

    this.name = `saturn`;

    const purple = createMaterial(`soft`, palette.ring, {
      side: DoubleSide,
    });
    const planet = new Group();
    const ring = new Group();

    planet.name = `saturnPlanet`;
    planet.add(new Mesh(
        new SphereGeometry(PLANET_RADIUS, ROUND_SEGMENTS, ROUND_SEGMENTS),
        createMaterial(`soft`, palette.planet)
    ));

    ring.name = `saturnRing`;
    ring.rotation.x = RING_TILT;
    ring.add(new Mesh(
        new LatheGeometry(ringPoints(), ROUND_SEGMENTS),
        purple
    ));

    this.add(planet, ring);

    // Люстра комнат держит канат и бусину. На скважине остаётся сфера и диск.
    if (withRope) {
      const bead = new Group();
      const rope = new Group();

      bead.name = `saturnBead`;
      bead.position.y = BEAD_Y;
      bead.add(new Mesh(
          new SphereGeometry(BEAD_RADIUS, ROUND_SEGMENTS, ROUND_SEGMENTS),
          purple
      ));

      rope.name = `saturnRope`;
      rope.position.y = ROPE_Y;
      rope.add(new Mesh(
          new CylinderGeometry(ROPE_RADIUS, ROPE_RADIUS, ROPE_HEIGHT, ROUND_SEGMENTS),
          createMaterial(`soft`, palette.rope)
      ));

      this.add(bead, rope);
    }

    setMeshShadows(this);
  }
}
