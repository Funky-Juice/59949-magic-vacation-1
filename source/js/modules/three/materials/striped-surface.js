import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshMatcapMaterial,
  NearestFilter,
  ShaderLib,
  ShaderMaterial,
  UniformsUtils,
  sRGBEncoding,
} from 'three';
import {COLORS, getMatcapTexture} from '../materials';
import {areLightsEnabled} from '../shadows';

const MAP_FRAGMENT = `#include <map_fragment>`;
const STRIPE_COUNT = 7;
const ROAD_MARK_SHARE = 20 / 160;
const ROAD_TEXTURE_HEIGHT = 200;

const CARPET_UNIFORMS = `
uniform vec3 lightStripeColor;
uniform vec3 darkStripeColor;
uniform float stripeCount;
`;

const CARPET_MAP = `
float stripeIndex = floor(vUv.x * stripeCount);
diffuseColor.rgb = mix(lightStripeColor, darkStripeColor, mod(stripeIndex, 2.0));
`;

const ROAD_UNIFORMS = `
uniform vec3 surfaceColor;
uniform vec3 markColor;
uniform float markHalfWidth;
`;

const ROAD_MAP = `
if (abs(vUv.y - 0.5) < markHalfWidth) {
  diffuseColor.rgb = markColor;
} else {
  diffuseColor.rgb = surfaceColor;
}
`;

const colorValue = (colorName) => {
  const color = COLORS[colorName];

  if (!color) {
    throw new Error(`Неизвестный цвет материала: ${colorName}`);
  }

  return new Color(color);
};

const withProceduralMap = (uniformBlock, mapBlock) => {
  const source = ShaderLib.lambert.fragmentShader;

  return `${uniformBlock.trim()}
${source.replace(MAP_FRAGMENT, mapBlock.trim())}`;
};

const lambertParameters = (uniformBlock, mapBlock, uniforms) => ({
  uniforms: Object.assign(UniformsUtils.clone(ShaderLib.lambert.uniforms), uniforms),
  defines: {
    USE_UV: ``,
  },
  lights: true,
  side: DoubleSide,
  precision: `mediump`,
  vertexShader: ShaderLib.lambert.vertexShader,
  fragmentShader: withProceduralMap(uniformBlock, mapBlock),
});

class CarpetMaterial extends ShaderMaterial {
  constructor({light, dark, count = STRIPE_COUNT}) {
    super(lambertParameters(CARPET_UNIFORMS, CARPET_MAP, {
      lightStripeColor: {value: colorValue(light)},
      darkStripeColor: {value: colorValue(dark)},
      stripeCount: {value: count},
    }));
  }
}

class RoadMaterial extends ShaderMaterial {
  constructor({
    surface = `Grey`,
    mark = `White`,
    markShare = ROAD_MARK_SHARE,
  } = {}) {
    super(lambertParameters(ROAD_UNIFORMS, ROAD_MAP, {
      surfaceColor: {value: colorValue(surface)},
      markColor: {value: colorValue(mark)},
      markHalfWidth: {value: markShare / 2},
    }));
  }
}

const canvasTexture = (canvas) => {
  const texture = new CanvasTexture(canvas);

  texture.encoding = sRGBEncoding;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.needsUpdate = true;

  return texture;
};

const createCarpetMap = ({light, dark, count = STRIPE_COUNT}) => {
  const canvas = document.createElement(`canvas`);
  const context = canvas.getContext(`2d`);
  const lightColor = colorValue(light);
  const darkColor = colorValue(dark);

  canvas.width = count;
  canvas.height = 1;

  for (let index = 0; index < count; index += 1) {
    context.fillStyle = (index % 2 === 0 ? lightColor : darkColor).getStyle();
    context.fillRect(index, 0, 1, 1);
  }

  return canvasTexture(canvas);
};

const createRoadMap = ({
  surface = `Grey`,
  mark = `White`,
  markShare = ROAD_MARK_SHARE,
} = {}) => {
  const canvas = document.createElement(`canvas`);
  const context = canvas.getContext(`2d`);
  const markHeight = Math.max(1, Math.round(ROAD_TEXTURE_HEIGHT * markShare));
  const markTop = Math.round((ROAD_TEXTURE_HEIGHT - markHeight) / 2);

  canvas.width = 1;
  canvas.height = ROAD_TEXTURE_HEIGHT;
  context.fillStyle = colorValue(surface).getStyle();
  context.fillRect(0, 0, 1, ROAD_TEXTURE_HEIGHT);
  context.fillStyle = colorValue(mark).getStyle();
  context.fillRect(0, markTop, 1, markHeight);

  return canvasTexture(canvas);
};

const createStripedMatcap = (map) => new MeshMatcapMaterial({
  color: 0xffffff,
  matcap: getMatcapTexture(`soft`),
  map,
  side: DoubleSide,
});

const createCarpetMaterial = (options) => (
  areLightsEnabled()
    ? new CarpetMaterial(options)
    : createStripedMatcap(createCarpetMap(options))
);

const createRoadMaterial = (options = {}) => (
  areLightsEnabled()
    ? new RoadMaterial(options)
    : createStripedMatcap(createRoadMap(options))
);

const syncStripedMaterials = (root) => {
  if (!root || typeof root.traverse !== `function`) {
    return;
  }

  root.traverse((child) => {
    const recipe = child.userData.striped;

    if (!child.isMesh || !recipe) {
      return;
    }

    const lit = Boolean(child.material && child.material.isShaderMaterial);

    if (lit === areLightsEnabled()) {
      return;
    }

    child.material = recipe.kind === `carpet`
      ? createCarpetMaterial(recipe.options)
      : createRoadMaterial(recipe.options);
  });
};

export {
  STRIPE_COUNT,
  createCarpetMaterial,
  createRoadMaterial,
  syncStripedMaterials,
};
