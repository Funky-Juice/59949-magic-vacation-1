import {
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';
import ScenePlaneMaterial from './scene-plane-material';

const FOV = 45;
const NEAR = 0.1;
const FAR = 1000;
const CLEAR_COLOR = 0x5f458c;
const PLANE_WIDTH = 2;
const PLANE_HEIGHT = 1;
const HIDDEN_CLASS = `animation-screen--hidden`;

const SCENE_TEXTURES = [
  `img/module-5/scenes-textures/scene-0.png`,
  `img/module-5/scenes-textures/scene-1.png`,
  `img/module-5/scenes-textures/scene-2.png`,
  `img/module-5/scenes-textures/scene-3.png`,
  `img/module-5/scenes-textures/scene-4.png`,
];

const SCENE_HUE = [0.0, 0.0, 0.0, 0.0, 0.0];

const SCENE_2_INDEX = 2;
const HUE_PEAK = -11;
const HUE_FLICKER_DURATION = 1.8;
const HUE_FLICKER_AMPLITUDES = [0.7, 1];

// Полный подъём 3 с. Амплитуда — доля ширины картинки, к верху затухает.
const BUBBLE_SPEED = 1 / 3;
const BUBBLE_AMPLITUDE = 0.1;
const BUBBLE_BETA = 2.2;
const BUBBLE_PERIOD = 1 / 3;
const BUBBLE_MOTION = {
  speed: BUBBLE_SPEED,
  amplitude: BUBBLE_AMPLITUDE,
  beta: BUBBLE_BETA,
  period: BUBBLE_PERIOD,
};

const BUBBLE_SIZE = 1 / 1.7;

// x — дорожка, y — задержка старта в долях подъёма, z — радиус. Только scene-2.
const SCENE_2_BUBBLES = [
  new Vector3(0.3, 0.0, 0.17 * BUBBLE_SIZE),
  new Vector3(0.52, 0.35, 0.1 * BUBBLE_SIZE),
  new Vector3(0.72, 0.7, 0.23 * BUBBLE_SIZE),
];

const getSceneBubbles = (index) => {
  if (index !== SCENE_2_INDEX) {
    return [
      new Vector3(0.0, 0.0, 0.0),
      new Vector3(0.0, 0.0, 0.0),
      new Vector3(0.0, 0.0, 0.0),
    ];
  }

  return SCENE_2_BUBBLES;
};

let activeScenePlanes = null;

const getCameraDistance = (aspect) => {
  const halfFovTan = Math.tan((FOV * Math.PI) / 360);
  const distanceByHeight = (PLANE_HEIGHT / 2) / halfFovTan;
  const distanceByWidth = (PLANE_WIDTH / 2) / (halfFovTan * aspect);

  // Небольшой запас, чтобы край картинки не срезало округлением кадра
  return Math.max(distanceByHeight, distanceByWidth) * 1.02;
};

export const showScene = (sceneIndex) => {
  if (activeScenePlanes) {
    activeScenePlanes.showScene(sceneIndex);
  }
};

export default class ScenePlanes {
  constructor() {
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.planes = [];
    this.storySceneIndex = 1;
    this.sceneIndex = 0;
    this.hueFlickerStart = null;
    this.bubbleTime = 0;
    this.bubbleClock = null;
    this.running = false;
    this.frameId = null;

    this.tick = this.tick.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onScreenChanged = this.onScreenChanged.bind(this);
  }

  init() {
    if (activeScenePlanes) {
      return;
    }

    this.container = document.querySelector(`.animation-screen`);

    if (!this.container) {
      return;
    }

    activeScenePlanes = this;
    this.container.classList.add(HIDDEN_CLASS);

    this.renderer = new WebGLRenderer();
    this.renderer.setClearColor(CLEAR_COLOR);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, NEAR, FAR);

    const geometry = new PlaneGeometry(PLANE_WIDTH, PLANE_HEIGHT);
    const loader = new TextureLoader();

    SCENE_TEXTURES.forEach((path, index) => {
      const plane = new Mesh(
          geometry,
          new ScenePlaneMaterial(loader.load(path), SCENE_HUE[index], getSceneBubbles(index), BUBBLE_MOTION)
      );

      plane.visible = index === 0;
      this.scene.add(plane);
      this.planes.push(plane);
    });

    this.updateSize();

    window.addEventListener(`resize`, this.onResize);
    document.body.addEventListener(`screenChanged`, this.onScreenChanged);
  }

  showScene(sceneIndex) {
    if (sceneIndex < 0 || sceneIndex >= this.planes.length) {
      return;
    }

    const previousIndex = this.sceneIndex;

    if (sceneIndex > 0) {
      this.storySceneIndex = sceneIndex;
    }

    this.planes.forEach((plane, index) => {
      plane.visible = index === sceneIndex;
    });

    this.sceneIndex = sceneIndex;

    if (sceneIndex === SCENE_2_INDEX && previousIndex !== SCENE_2_INDEX) {
      this.hueFlickerStart = performance.now();
      this.bubbleTime = 0;
      this.bubbleClock = null;
      this.planes[SCENE_2_INDEX].material.uniforms.time.value = 0;
    }

    if (sceneIndex !== SCENE_2_INDEX && previousIndex === SCENE_2_INDEX) {
      this.hueFlickerStart = null;
      this.bubbleClock = null;
      this.setPyramidHue(0);
    }
  }

  updateBubbleTime(now) {
    if (this.sceneIndex !== SCENE_2_INDEX) {
      this.bubbleClock = null;
      return;
    }

    if (this.bubbleClock !== null) {
      this.bubbleTime += (now - this.bubbleClock) / 1000;
    }

    this.bubbleClock = now;

    const material = this.planes[SCENE_2_INDEX].material;

    material.uniforms.time.value = this.bubbleTime;
    material.uniformsNeedUpdate = true;
  }

  setPyramidHue(degrees) {
    const material = this.planes[SCENE_2_INDEX].material;

    material.uniforms.hue.value = degrees;
    material.uniformsNeedUpdate = true;
  }

  updateHueFlicker() {
    if (this.hueFlickerStart === null) {
      return;
    }

    const elapsed = (performance.now() - this.hueFlickerStart) / 1000;

    if (elapsed >= HUE_FLICKER_DURATION) {
      this.hueFlickerStart = null;
      this.setPyramidHue(0);
      return;
    }

    const flashSpan = HUE_FLICKER_DURATION / HUE_FLICKER_AMPLITUDES.length;
    const flashIndex = Math.floor(elapsed / flashSpan);
    const local = (elapsed - flashIndex * flashSpan) / flashSpan;
    const strength = HUE_FLICKER_AMPLITUDES[flashIndex] * Math.sin(local * Math.PI);

    this.setPyramidHue(HUE_PEAK * strength);
  }

  start() {
    if (this.running) {
      return;
    }

    this.running = true;

    if (!this.renderer.domElement.isConnected) {
      this.container.appendChild(this.renderer.domElement);
    }

    this.container.classList.remove(HIDDEN_CLASS);
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;

    if (this.frameId !== null) {
      window.cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }

    if (this.sceneIndex === SCENE_2_INDEX) {
      this.hueFlickerStart = null;
      this.setPyramidHue(0);
      this.sceneIndex = -1;
    }

    this.bubbleClock = null;

    if (this.renderer.domElement.isConnected) {
      this.renderer.domElement.remove();
    }

    this.container.classList.add(HIDDEN_CLASS);
  }

  tick() {
    if (!this.running) {
      return;
    }

    this.updateBubbleTime(performance.now());
    this.updateHueFlicker();
    this.renderer.render(this.scene, this.camera);
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  updateSize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    if (!width || !height) {
      return;
    }

    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.position.z = getCameraDistance(this.camera.aspect);
    this.camera.updateProjectionMatrix();

    const visibleHeight = 2 * Math.tan((FOV * Math.PI) / 360) * this.camera.position.z;
    const planeHeightPx = height * (PLANE_HEIGHT / visibleHeight);
    const strokeWidth = 2 / planeHeightPx;

    this.planes.forEach((plane) => {
      plane.material.uniforms.strokeWidth.value = strokeWidth;
    });
  }

  onResize() {
    this.updateSize();
  }

  onScreenChanged(evt) {
    const screenName = evt.detail.screenName;

    if (screenName === `top`) {
      this.showScene(0);
      return;
    }

    if (screenName === `story`) {
      this.showScene(this.storySceneIndex);
      return;
    }

    this.stop();
  }
}
