import {
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshLambertMaterial,
  Vector2,
} from 'three';

const RADIAL_SEGMENTS = 32;
const DEGREE = Math.PI / 180;
const LIGHT_PURPLE = 0xc299e1;
const GREY = 0x767d8f;

const sectionPoints = (innerRadius, width, thickness) => {
  const outerRadius = innerRadius + width;

  return [
    new Vector2(outerRadius, 0),
    new Vector2(outerRadius, thickness),
    new Vector2(innerRadius, thickness),
    new Vector2(innerRadius, 0),
    new Vector2(outerRadius, 0),
  ];
};

export default class LatheSector extends Group {
  constructor(innerRadius, width, thickness, phiStart, phiLength, color) {
    super();

    const geometry = new LatheGeometry(
        sectionPoints(innerRadius, width, thickness),
        RADIAL_SEGMENTS,
        phiStart,
        phiLength
    );
    const mesh = new Mesh(geometry, new MeshLambertMaterial({
      color,
      side: DoubleSide,
    }));

    this.add(mesh);
  }
}

export const createCarpet = () => {
  const carpet = new LatheSector(
      763,
      180,
      3,
      16 * DEGREE,
      (74 - 16) * DEGREE,
      LIGHT_PURPLE
  );

  carpet.name = `carpet`;

  return carpet;
};

export const createRoad = () => {
  const road = new LatheSector(
      732,
      160,
      3,
      0,
      90 * DEGREE,
      GREY
  );

  road.name = `road`;

  return road;
};
