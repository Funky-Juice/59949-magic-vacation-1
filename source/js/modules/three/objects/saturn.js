import {
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  Vector2,
} from 'three';

const DEGREE = Math.PI / 180;
const ROUND_SEGMENTS = 32;
const RED = 0xff2042;
const PURPLE = 0x764ce1;
const GREY = 0x7e8da4;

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
  constructor() {
    super();

    this.name = `saturn`;

    const purple = new MeshLambertMaterial({
      color: PURPLE,
      side: DoubleSide,
    });
    const planet = new Group();
    const ring = new Group();
    const bead = new Group();
    const rope = new Group();

    planet.name = `saturnPlanet`;
    planet.add(new Mesh(
        new SphereGeometry(PLANET_RADIUS, ROUND_SEGMENTS, ROUND_SEGMENTS),
        new MeshLambertMaterial({color: RED})
    ));

    ring.name = `saturnRing`;
    ring.rotation.x = RING_TILT;
    ring.add(new Mesh(
        new LatheGeometry(ringPoints(), ROUND_SEGMENTS),
        purple
    ));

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
        new MeshLambertMaterial({color: GREY})
    ));

    this.add(planet, ring, bead, rope);
  }
}
