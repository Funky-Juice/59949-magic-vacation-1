import {
  CubicBezierCurve,
  EllipseCurve,
  LineCurve,
  Path,
  QuadraticBezierCurve,
  Shape,
  ShapeUtils,
} from 'three';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader';

const FORMS = [
  {name: `flamingo`, isCCW: false},
  {name: `snowflake`, isCCW: false},
  {name: `question`, isCCW: false},
  {name: `leaf`, isCCW: false},
  {name: `keyhole`, isCCW: false},
  {name: `flower`, isCCW: false},
];

// Щель Illustrator: почти вертикальный ход длиннее ножки и уже двадцати единиц.
const SLIT_RUN = 200;
const SLIT_SLANT = 20;
const STEM_GAP = 0.01;

const fillFromStylesheet = (xml) => {
  const styleNode = xml.querySelector(`style`);

  if (!styleNode || !styleNode.textContent) {
    return null;
  }

  const matched = styleNode.textContent.match(/fill:\s*(#[0-9a-fA-F]{3,8})/i);

  return matched ? matched[1] : null;
};

const viewBoxOf = (svg) => {
  const raw = svg.getAttribute(`viewBox`);

  if (!raw) {
    return null;
  }

  const [x, y, width, height] = raw.trim().split(/[\s,]+/).map(Number);

  if ([x, y, width, height].some((value) => Number.isNaN(value))) {
    return null;
  }

  return {x, y, width, height};
};

const pointInside = (point, box) => point.x > box.x
  && point.y > box.y
  && point.x < box.x + box.width
  && point.y < box.y + box.height;

const isSlit = (start, end) => {
  const dx = Math.abs(end.x - start.x);
  const dy = Math.abs(end.y - start.y);

  return dy > SLIT_RUN && dx < SLIT_SLANT;
};

const sourceCurves = (path) => {
  const curves = [];

  path.subPaths.forEach((subPath) => {
    subPath.curves.forEach((curve) => {
      curves.push(curve);
    });
  });

  return curves;
};

const artboardShape = (box) => {
  const shape = new Shape();
  const right = box.x + box.width;
  const bottom = box.y + box.height;

  shape.moveTo(box.x, box.y);
  shape.lineTo(right, box.y);
  shape.lineTo(right, bottom);
  shape.lineTo(box.x, bottom);
  shape.closePath();

  return shape;
};

const bridge = (from, to) => new LineCurve(from.clone(), to.clone());

const holeCurves = (path, box) => {
  const kept = sourceCurves(path).filter((curve) => {
    const start = curve.getPoint(0);
    const end = curve.getPoint(1);

    return pointInside(start, box)
      && pointInside(end, box)
      && !isSlit(start, end)
      && start.distanceTo(end) > STEM_GAP;
  });
  const curves = [];

  kept.forEach((curve, index) => {
    if (index > 0) {
      const previous = kept[index - 1].getPoint(1);
      const start = curve.getPoint(0);

      if (previous.distanceTo(start) > STEM_GAP) {
        curves.push(bridge(previous, start));
      }
    }

    curves.push(curve);
  });

  if (kept.length > 0) {
    const first = kept[0].getPoint(0);
    const last = kept[kept.length - 1].getPoint(1);

    if (last.distanceTo(first) > STEM_GAP) {
      curves.push(bridge(last, first));
    }
  }

  return curves;
};

const reverseCurve = (curve) => {
  switch (curve.type) {
    case `LineCurve`:
      return new LineCurve(curve.v2.clone(), curve.v1.clone());
    case `CubicBezierCurve`:
      return new CubicBezierCurve(
          curve.v3.clone(),
          curve.v2.clone(),
          curve.v1.clone(),
          curve.v0.clone()
      );
    case `QuadraticBezierCurve`:
      return new QuadraticBezierCurve(
          curve.v2.clone(),
          curve.v1.clone(),
          curve.v0.clone()
      );
    case `EllipseCurve`:
    case `ArcCurve`:
      return new EllipseCurve(
          curve.aX,
          curve.aY,
          curve.xRadius,
          curve.yRadius,
          curve.aEndAngle,
          curve.aStartAngle,
          !curve.aClockwise,
          curve.aRotation
      );
    default:
      return curve;
  }
};

const withOppositeHole = (shape, curves) => {
  const hole = new Path();

  hole.autoClose = true;
  hole.curves = curves;

  if (ShapeUtils.isClockWise(shape.getPoints()) === ShapeUtils.isClockWise(hole.getPoints())) {
    hole.curves = curves.reduceRight((list, curve) => {
      list.push(reverseCurve(curve));

      return list;
    }, []);
  }

  shape.holes.push(hole);

  return shape;
};

// Стена — прямоугольник артборда. Дырка — голова и ножка, без щели до кромки.
const keyholeWall = (path, box) => {
  const curves = holeCurves(path, box);

  if (curves.length === 0) {
    return null;
  }

  return withOppositeHole(artboardShape(box), curves);
};

const collectItems = (data, isCCW, name) => {
  const items = [];
  const fallbackFill = fillFromStylesheet(data.xml);
  const box = viewBoxOf(data.xml);

  data.paths.forEach((path) => {
    const color = path.color.clone();

    if (fallbackFill && color.getHex() === 0) {
      color.setStyle(fallbackFill);
    }

    const shapes = path.toShapes(isCCW);
    const walls = name === `keyhole` && box
      ? [keyholeWall(path, box)].filter(Boolean)
      : shapes;

    walls.forEach((shape) => {
      items.push({shape, color});
    });
  });

  items.viewBox = box;

  return items;
};

const loadForm = (loader, {name, isCCW}) => new Promise((resolve, reject) => {
  loader.load(
      `img/module-6/svg-forms/${name}.svg`,
      (data) => {
        resolve([name, collectItems(data, isCCW, name)]);
      },
      null,
      () => {
        reject(new Error(`SVG form failed to load: ${name}`));
      }
  );
});

export const loadShapes = () => {
  const loader = new SVGLoader();
  const shapesByName = {};

  return Promise.all(FORMS.map((form) => loadForm(loader, form).then(([name, items]) => {
    shapesByName[name] = items;
  }))).then(() => shapesByName);
};
