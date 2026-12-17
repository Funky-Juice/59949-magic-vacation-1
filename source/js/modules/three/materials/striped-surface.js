import {
  Color,
  DoubleSide,
  ShaderLib,
  ShaderMaterial,
  UniformsUtils,
} from 'three';
import {COLORS} from '../materials';

const MAP_FRAGMENT = `#include <map_fragment>`;
const STRIPE_COUNT = 7;
const ROAD_MARK_SHARE = 20 / 160;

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

export class CarpetMaterial extends ShaderMaterial {
  constructor({light, dark, count = STRIPE_COUNT}) {
    super(lambertParameters(CARPET_UNIFORMS, CARPET_MAP, {
      lightStripeColor: {value: colorValue(light)},
      darkStripeColor: {value: colorValue(dark)},
      stripeCount: {value: count},
    }));
  }
}

export class RoadMaterial extends ShaderMaterial {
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

export {STRIPE_COUNT};
