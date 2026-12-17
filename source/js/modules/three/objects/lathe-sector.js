import {
  Group,
  LatheGeometry,
  Mesh,
  Vector2,
} from 'three';
import {CarpetMaterial, RoadMaterial} from '../materials/striped-surface';

const RADIAL_SEGMENTS = 32;
const DEGREE = Math.PI / 180;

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

const writeRadialUv = (geometry, innerRadius, width) => {
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;

  for (let index = 0; index < position.count; index += 1) {
    const radius = Math.hypot(position.getX(index), position.getZ(index));

    uv.setY(index, (radius - innerRadius) / width);
  }
};

export default class LatheSector extends Group {
  constructor(innerRadius, width, thickness, phiStart, phiLength, material, radialUv = false) {
    super();

    const geometry = new LatheGeometry(
        sectionPoints(innerRadius, width, thickness),
        RADIAL_SEGMENTS,
        phiStart,
        phiLength
    );

    if (radialUv) {
      writeRadialUv(geometry, innerRadius, width);
    }

    this.add(new Mesh(geometry, material));
  }
}

export const createCarpet = (colors) => {
  const carpet = new LatheSector(
      763,
      180,
      3,
      16 * DEGREE,
      (74 - 16) * DEGREE,
      new CarpetMaterial(colors)
  );

  carpet.name = `carpet`;

  return carpet;
};

export const createRoad = () => {
  const road = new LatheSector(
      720,
      200,
      3,
      0,
      90 * DEGREE,
      new RoadMaterial({markShare: 20 / 200}),
      true
  );

  road.name = `road`;

  return road;
};
