import {RawShaderMaterial} from 'three';

const vertexShader = `
precision mediump float;

uniform mat4 projectionMatrix;
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;

attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;

varying vec2 vUv;

void main() {
  vUv = uv;

  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
precision mediump float;

uniform sampler2D map;
uniform float hue;

varying vec2 vUv;

vec3 rgb2hsv(vec3 color) {
  float maxComponent = max(color.r, max(color.g, color.b));
  float minComponent = min(color.r, min(color.g, color.b));
  float delta = maxComponent - minComponent;
  float hueValue = 0.0;
  float saturation = 0.0;

  if (maxComponent > 0.0) {
    saturation = delta / maxComponent;
  }

  if (delta > 0.0) {
    if (maxComponent == color.r) {
      hueValue = (color.g - color.b) / delta;

      if (hueValue < 0.0) {
        hueValue += 6.0;
      }
    } else if (maxComponent == color.g) {
      hueValue = (color.b - color.r) / delta + 2.0;
    } else {
      hueValue = (color.r - color.g) / delta + 4.0;
    }

    hueValue /= 6.0;
  }

  return vec3(hueValue, saturation, maxComponent);
}

vec3 hsv2rgb(vec3 hsv) {
  float sector = floor(hsv.x * 6.0);
  float fraction = hsv.x * 6.0 - sector;
  float value = hsv.z;
  float p = value * (1.0 - hsv.y);
  float q = value * (1.0 - fraction * hsv.y);
  float t = value * (1.0 - (1.0 - fraction) * hsv.y);
  float sectorIndex = mod(sector, 6.0);

  if (sectorIndex < 0.5) {
    return vec3(value, t, p);
  }

  if (sectorIndex < 1.5) {
    return vec3(q, value, p);
  }

  if (sectorIndex < 2.5) {
    return vec3(p, value, t);
  }

  if (sectorIndex < 3.5) {
    return vec3(p, q, value);
  }

  if (sectorIndex < 4.5) {
    return vec3(t, p, value);
  }

  return vec3(value, p, q);
}

void main() {
  vec4 texel = texture2D(map, vUv);

  if (hue == 0.0) {
    gl_FragColor = texel;
  } else {
    vec3 hsv = rgb2hsv(texel.rgb);

    hsv.x = fract(hsv.x + hue / 360.0);
    gl_FragColor = vec4(hsv2rgb(hsv).rgb, texel.a);
  }
}
`;

export default class ScenePlaneMaterial extends RawShaderMaterial {
  constructor(map, hue) {
    super({
      uniforms: {
        map: {value: map},
        hue: {value: hue},
      },
      vertexShader,
      fragmentShader,
    });
  }
}
