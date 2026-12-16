import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader';

const FORMS = [
  {name: `flamingo`, isCCW: false},
  {name: `snowflake`, isCCW: false},
  {name: `question`, isCCW: false},
  {name: `leaf`, isCCW: false},
  {name: `keyhole`, isCCW: false},
  {name: `flower`, isCCW: false},
];

const fillFromStylesheet = (xml) => {
  const styleNode = xml.querySelector(`style`);

  if (!styleNode || !styleNode.textContent) {
    return null;
  }

  const matched = styleNode.textContent.match(/fill:\s*(#[0-9a-fA-F]{3,8})/i);

  return matched ? matched[1] : null;
};

const collectItems = (data, isCCW) => {
  const items = [];
  const fallbackFill = fillFromStylesheet(data.xml);

  data.paths.forEach((path) => {
    const color = path.color.clone();

    if (fallbackFill && color.getHex() === 0) {
      color.setStyle(fallbackFill);
    }

    path.toShapes(isCCW).forEach((shape) => {
      items.push({shape, color});
    });
  });

  return items;
};

const loadForm = (loader, {name, isCCW}) => new Promise((resolve, reject) => {
  loader.load(
      `img/module-6/svg-forms/${name}.svg`,
      (data) => {
        resolve([name, collectItems(data, isCCW)]);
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
