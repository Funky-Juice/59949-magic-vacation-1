import {
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
} from 'three';

const BEVEL_SEGMENTS = 4;
const CURVE_SEGMENTS = 12;
const POINT_DIVISIONS = 48;

const measureItems = (items) => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  items.forEach(({shape}) => {
    shape.getPoints(POINT_DIVISIONS).forEach((point) => {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    });
  });

  return {
    minX,
    minY,
    maxX,
    maxY,
    height: maxY - minY,
  };
};

export default class Extrude extends Group {
  constructor(name, settings, shapesByName) {
    super();

    const items = shapesByName[name];
    const bounds = measureItems(items);
    const scale = settings.height / bounds.height;
    const offsetX = -((bounds.minX + bounds.maxX) / 2) * scale;
    const offsetY = bounds.maxY * scale;
    const materials = new Map();

    this.name = name;

    items.forEach(({shape, color}) => {
      const geometry = new ExtrudeGeometry(shape, {
        depth: settings.depth,
        bevelEnabled: true,
        bevelSize: 0,
        bevelThickness: settings.bevelThickness,
        bevelSegments: BEVEL_SEGMENTS,
        curveSegments: CURVE_SEGMENTS,
      });

      geometry.scale(scale, -scale, 1);
      geometry.translate(offsetX, offsetY, -settings.depth / 2);
      geometry.computeVertexNormals();

      const key = color.getHexString();

      if (!materials.has(key)) {
        materials.set(key, new MeshLambertMaterial({
          color,
          side: DoubleSide,
        }));
      }

      this.add(new Mesh(geometry, materials.get(key)));
    });
  }
}
