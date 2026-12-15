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
precision mediump int;

uniform sampler2D map;
uniform float hue;
uniform vec3 bubble1;
uniform vec3 bubble2;
uniform vec3 bubble3;
uniform float strokeWidth;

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

vec2 applySphericalLens(vec2 uv, vec3 bubble) {
  float radius = bubble.z;

  if (radius <= 0.0) {
    return uv;
  }

  vec2 point = vec2(uv.x * 2.0, uv.y);
  vec2 center = vec2(bubble.x * 2.0, bubble.y);
  float distanceToCenter = distance(point, center);
  float capHeight = radius / 2.0;
  float visibleRadius = radius * sqrt(1.0 - pow((radius - capHeight) / radius, 2.0));

  if (distanceToCenter > visibleRadius) {
    return uv;
  }

  vec2 shifted = center + (point - center) * (radius - capHeight) / sqrt(radius * radius - distanceToCenter * distanceToCenter);

  return vec2(shifted.x / 2.0, shifted.y);
}

float bubbleStroke(vec2 uv, vec3 bubble) {
  float radius = bubble.z;

  if (radius <= 0.0) {
    return 0.0;
  }

  vec2 point = vec2(uv.x * 2.0, uv.y);
  vec2 center = vec2(bubble.x * 2.0, bubble.y);
  vec2 delta = point - center;
  float distanceToCenter = length(delta);
  float capHeight = radius / 2.0;
  float visibleRadius = radius * sqrt(1.0 - pow((radius - capHeight) / radius, 2.0));
  float ringInner = visibleRadius - strokeWidth;

  if (distanceToCenter <= visibleRadius && distanceToCenter >= ringInner) {
    return 1.0;
  }

  if (
    delta.x < 0.0 &&
    delta.y > 0.0 &&
    distanceToCenter < ringInner &&
    distanceToCenter >= visibleRadius - 2.0 * strokeWidth
  ) {
    return 1.0;
  }

  return 0.0;
}

void main() {
  vec2 uv = applySphericalLens(vUv, bubble1);

  uv = applySphericalLens(uv, bubble2);
  uv = applySphericalLens(uv, bubble3);
  uv = clamp(uv, 0.0, 1.0);

  vec4 texel = texture2D(map, uv);
  vec3 color = texel.rgb;

  if (hue != 0.0) {
    vec3 hsv = rgb2hsv(texel.rgb);

    hsv.x = fract(hsv.x + hue / 360.0);
    color = hsv2rgb(hsv);
  }

  if (bubbleStroke(vUv, bubble1) + bubbleStroke(vUv, bubble2) + bubbleStroke(vUv, bubble3) > 0.5) {
    color += vec3(0.15);
  }

  gl_FragColor = vec4(color, texel.a);
}
`;

export default class ScenePlaneMaterial extends RawShaderMaterial {
  constructor(map, hue, bubbles) {
    super({
      uniforms: {
        map: {value: map},
        hue: {value: hue},
        bubble1: {value: bubbles[0]},
        bubble2: {value: bubbles[1]},
        bubble3: {value: bubbles[2]},
        strokeWidth: {value: 0.0},
      },
      vertexShader,
      fragmentShader,
    });
  }
}
