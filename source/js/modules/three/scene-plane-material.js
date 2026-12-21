import {RawShaderMaterial} from 'three';

const STROKE_PX = 2.0;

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
uniform float aspect;
uniform float time;
uniform float speed;
uniform float amplitude;
uniform float beta;
uniform float period;

varying vec2 vUv;

const float PI = 3.14159265359;
const float BUBBLE_PLAYS = 2.0;
const float BUBBLE_VISIBLE_FACTOR = 0.8660254;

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

  vec2 point = vec2(uv.x * aspect, uv.y);
  vec2 center = vec2(bubble.x * aspect, bubble.y);
  float distanceToCenter = distance(point, center);
  float capHeight = radius / 2.0;
  float visibleRadius = radius * sqrt(1.0 - pow((radius - capHeight) / radius, 2.0));

  if (distanceToCenter > visibleRadius) {
    return uv;
  }

  vec2 shifted = center + (point - center) * (radius - capHeight) / sqrt(radius * radius - distanceToCenter * distanceToCenter);

  return vec2(shifted.x / aspect, shifted.y);
}

vec3 movingBubble(vec3 bubble) {
  if (bubble.z <= 0.0) {
    return bubble;
  }

  float delay = bubble.y;
  float played = time * speed - delay;

  if (played < 0.0 || played >= BUBBLE_PLAYS) {
    return vec3(bubble.x, -1.0, 0.0);
  }

  float progress = fract(played);
  float reach = bubble.z * BUBBLE_VISIBLE_FACTOR + strokeWidth;
  float y = mix(-reach, 1.0 + reach, progress);
  float x = bubble.x + amplitude * exp(-beta * progress) * sin((2.0 * PI * progress) / period + delay);

  return vec3(x, y, bubble.z);
}

float bubbleStroke(vec2 uv, vec3 bubble) {
  float radius = bubble.z;

  if (radius <= 0.0) {
    return 0.0;
  }

  vec2 point = vec2(uv.x * aspect, uv.y);
  vec2 center = vec2(bubble.x * aspect, bubble.y);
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
  vec3 center1 = movingBubble(bubble1);
  vec3 center2 = movingBubble(bubble2);
  vec3 center3 = movingBubble(bubble3);

  // Вне комнаты 2 hue = 0 и радиусы 0: кадр уходит на экран без линз и сдвига цвета.
  if (hue == 0.0 && center1.z <= 0.0 && center2.z <= 0.0 && center3.z <= 0.0) {
    gl_FragColor = texture2D(map, vUv);
    return;
  }

  vec2 uv = applySphericalLens(vUv, center1);

  uv = applySphericalLens(uv, center2);
  uv = applySphericalLens(uv, center3);
  uv = clamp(uv, 0.0, 1.0);

  vec4 texel = texture2D(map, uv);
  vec3 color = texel.rgb;

  if (hue != 0.0) {
    vec3 hsv = rgb2hsv(texel.rgb);

    hsv.x = fract(hsv.x + hue / 360.0);
    color = hsv2rgb(hsv);
  }

  if (bubbleStroke(vUv, center1) + bubbleStroke(vUv, center2) + bubbleStroke(vUv, center3) > 0.5) {
    color += vec3(0.15);
  }

  gl_FragColor = vec4(color, texel.a);
}
`;

export default class ScenePlaneMaterial extends RawShaderMaterial {
  constructor(map, hue, bubbles, motion) {
    super({
      uniforms: {
        map: {value: map},
        hue: {value: hue},
        bubble1: {value: bubbles[0]},
        bubble2: {value: bubbles[1]},
        bubble3: {value: bubbles[2]},
        strokeWidth: {value: 0.0},
        aspect: {value: 1.0},
        time: {value: 0.0},
        speed: {value: motion.speed},
        amplitude: {value: motion.amplitude},
        beta: {value: motion.beta},
        period: {value: motion.period},
      },
      vertexShader,
      fragmentShader,
    });
  }

  setFrameSize(width, height) {
    if (!width || !height) {
      return;
    }

    this.uniforms.aspect.value = width / height;
    this.uniforms.strokeWidth.value = STROKE_PX / height;
  }

  setHue(degrees) {
    this.uniforms.hue.value = degrees;
  }

  setTime(time) {
    this.uniforms.time.value = time;
  }

  setBubbles(bubbles) {
    this.uniforms.bubble1.value.copy(bubbles[0]);
    this.uniforms.bubble2.value.copy(bubbles[1]);
    this.uniforms.bubble3.value.copy(bubbles[2]);
  }

  setPassThrough() {
    this.setHue(0);
    this.setTime(0);
    this.uniforms.bubble1.value.set(0, 0, 0);
    this.uniforms.bubble2.value.set(0, 0, 0);
    this.uniforms.bubble3.value.set(0, 0, 0);
  }
}
