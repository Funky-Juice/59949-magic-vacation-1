import {
  Group,
  LatheGeometry,
  Mesh,
  Vector2,
} from 'three';
import {createCarpetMaterial, createRoadMaterial} from '../materials/striped-surface';
import {setMeshShadows} from '../shadows';

const RADIAL_SEGMENTS = 32;
const DEGREE = Math.PI / 180;
const CARPET_INNER_RADIUS = 763;
const CARPET_WIDTH = 180;
const CARPET_ANGLE_START = 16;
const CARPET_ANGLE_END = 74;
const CARPET_CENTER_RADIUS = CARPET_INNER_RADIUS + CARPET_WIDTH / 2;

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

    const mesh = new Mesh(geometry, material);

    this.surface = mesh;
    this.add(mesh);
    setMeshShadows(this);
  }
}

export const createCarpet = (colors) => {
  const carpet = new LatheSector(
      CARPET_INNER_RADIUS,
      CARPET_WIDTH,
      3,
      CARPET_ANGLE_START * DEGREE,
      (CARPET_ANGLE_END - CARPET_ANGLE_START) * DEGREE,
      createCarpetMaterial(colors)
  );

  carpet.name = `carpet`;
  carpet.surface.userData.striped = {
    kind: `carpet`,
    options: colors,
  };

  return carpet;
};

export const createRoad = () => {
  const options = {markShare: 20 / 200};
  const road = new LatheSector(
      720,
      200,
      3,
      0,
      90 * DEGREE,
      createRoadMaterial(options),
      true
  );

  road.name = `road`;
  road.surface.userData.striped = {
    kind: `road`,
    options,
  };

  return road;
};

export {CARPET_ANGLE_END, CARPET_ANGLE_START, CARPET_CENTER_RADIUS};
