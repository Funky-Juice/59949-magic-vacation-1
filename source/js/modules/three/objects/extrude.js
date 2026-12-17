import {
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
} from 'three';
import {createMaterial} from '../materials';
import {setMeshShadows} from '../shadows';

const BEVEL_SEGMENTS = 4;
const CURVE_SEGMENTS = 12;
const POINT_DIVISIONS = 48;
// Дальше задней грани: на текущей камере ближе плоскость сливается с пластиной.
const COVER_GAP = 24;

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

const materialFromSvg = (materials, color) => {
  const key = color.getHexString();

  if (!materials.has(key)) {
    materials.set(key, new MeshLambertMaterial({
      color,
      side: DoubleSide,
    }));
  }

  return materials.get(key);
};

const artboardCenter = (items) => {
  const box = items.viewBox;

  if (!box) {
    return null;
  }

  return {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  };
};

// Точка SVG, которую нужно поставить в нуль группы. Без якоря пластина стоит на нижней кромке.
const anchorPoint = (settings, items, bounds) => {
  if (!settings.anchor) {
    return null;
  }

  if (settings.anchor === `artboard`) {
    return artboardCenter(items) || {
      x: (bounds.minX + bounds.maxX) / 2,
      y: (bounds.minY + bounds.maxY) / 2,
    };
  }

  return settings.anchor;
};

const createCover = (extrude, settings, bounds) => {
  const width = (bounds.maxX - bounds.minX) * extrude.svgScale;
  const center = extrude.svgPointOnFront(
      (bounds.minX + bounds.maxX) / 2,
      (bounds.minY + bounds.maxY) / 2
  );
  const cover = new Mesh(
      new PlaneGeometry(width, settings.height),
      createMaterial(`basic`, settings.coverColor, {side: DoubleSide})
  );

  cover.name = `cover`;
  // Плоскость смотрит в камеру, и блик Basic заливает всё отверстие белым.
  cover.material.specular.setHex(0x000000);
  cover.position.set(
      center.x,
      center.y,
      extrude.frontZ - (settings.depth + settings.bevelThickness * 2 + COVER_GAP)
  );

  return cover;
};

export default class Extrude extends Group {
  constructor(name, settings, shapesByName) {
    super();

    const items = shapesByName[name];
    const bounds = measureItems(items);
    const scale = settings.height / bounds.height;
    const anchor = anchorPoint(settings, items, bounds);
    const offsetX = anchor
      ? -anchor.x * scale
      : -((bounds.minX + bounds.maxX) / 2) * scale;
    const offsetY = anchor
      ? anchor.y * scale
      : bounds.maxY * scale;
    // Передняя грань экструда: z = depth + bevel. Якорь сажает её в нуль, иначе толщина по центру.
    const offsetZ = anchor
      ? -(settings.depth + settings.bevelThickness)
      : -settings.depth / 2;
    const materials = new Map();
    const painted = settings.reflection
      ? createMaterial(settings.reflection, settings.color, {side: DoubleSide})
      : null;

    this.name = name;
    this.svgScale = scale;
    this.svgShift = {x: offsetX, y: offsetY};
    this.frontZ = offsetZ + settings.depth + settings.bevelThickness;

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
      geometry.translate(offsetX, offsetY, offsetZ);
      geometry.computeVertexNormals();

      this.add(new Mesh(geometry, painted || materialFromSvg(materials, color)));
    });

    if (settings.coverColor) {
      this.add(createCover(this, settings, bounds));
    }

    setMeshShadows(this);
  }

  svgPointOnFront(svgX, svgY) {
    return {
      x: svgX * this.svgScale + this.svgShift.x,
      y: -svgY * this.svgScale + this.svgShift.y,
      z: this.frontZ,
    };
  }
}
