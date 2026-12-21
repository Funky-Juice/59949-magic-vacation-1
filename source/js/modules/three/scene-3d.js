import {
  DirectionalLight,
  Group,
  Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass';
import {releaseUnusedModels} from './assets';
import ScenePlaneMaterial from './scene-plane-material';
import CameraRig, {
  getKeyholePose,
  KEYHOLE_DEPTH,
  KEYHOLE_DISTANCE,
  KEYHOLE_Y,
  KEYHOLE_Z,
  LANDSCAPE_RIG,
  PORTRAIT_RIG,
} from './camera-rig';
import KeyholeCover, {COVER_Z} from './objects/keyhole-cover';
import KeyholeScene from './objects/keyhole-scene';
import RoomsScene, {OPENING_YAW} from './objects/rooms-scene';
import Suitcase from './objects/suitcase';
import {syncMobileObjects} from './hide-objects';
import {syncSceneMaterials} from './materials';
import {syncStripedMaterials} from './materials/striped-surface';
import {
  areLightsEnabled,
  areStoryShadowsEnabled,
  setMeshShadows,
  setShadowsActive,
} from './shadows';

const FOV = 35;
const PORTRAIT_FOV_BASE = 32;
const PORTRAIT_FOV_ASPECT = 1.15;
const NEAR = 0.1;
// Камера на «Начале» стоит около 3270 + 1405, комнаты уходят дальше скважины.
const FAR = 10000;
const CLEAR_COLOR = 0x5f458c;
const LIGHT_DISTANCE = 750;
const LIGHT_PITCH = (15 * Math.PI) / 180;
const SHADOW_MAP_SIZE = 512;
const SHADOW_NEAR = 0.5;
const SHADOW_BIAS = -0.02;
// Three.js подставляет distance в far теневой камеры. При 975 комнаты оказываются
// за картой, и у Lambert это обнуляет в том числе направленный свет.
const POINT_LIGHT_DISTANCE = 4500;
const STORY_SIDE_INTENSITY = 0.3;
const STORY_FILL_INTENSITY = 0.45;
// Запас, чтобы край кадра не открыл крест комнат из-за округления.
const COVER_FRAME_MARGIN = 1.08;
const ROOM_POSE_EPSILON = 0.001;
// Пока эффект комнаты 2 выключен, пасс пропускает кадр: hue 0 и нулевые радиусы.
const EFFECT_PASS_THROUGH_HUE = 0.0;
const EFFECT_PASS_THROUGH_BUBBLES = [
  new Vector3(0.0, 0.0, 0.0),
  new Vector3(0.0, 0.0, 0.0),
  new Vector3(0.0, 0.0, 0.0),
];
const EFFECT_PASS_THROUGH_MOTION = {
  speed: 1 / 3,
  amplitude: 0.1,
  beta: 2.2,
  period: 1 / 3,
};
const ROOM_2_INDEX = 1;
const HUE_PEAK = -11;
const HUE_FLICKER_DURATION = 1.8;
const HUE_FLICKER_AMPLITUDES = [0.7, 1];
const BUBBLE_SIZE = 1 / 1.7;
// x — дорожка, y — задержка старта в долях подъёма, z — радиус.
const ROOM_2_BUBBLES = [
  new Vector3(0.3, 0.0, 0.17 * BUBBLE_SIZE),
  new Vector3(0.52, 0.35, 0.1 * BUBBLE_SIZE),
  new Vector3(0.72, 0.7, 0.23 * BUBBLE_SIZE),
];

const getFov = (width, height) => {
  if (width >= height) {
    return FOV;
  }

  return (PORTRAIT_FOV_BASE * height) / Math.min(width * PORTRAIT_FOV_ASPECT, height);
};

const enablePointShadow = (light) => {
  light.castShadow = true;
  light.shadow.mapSize.width = SHADOW_MAP_SIZE;
  light.shadow.mapSize.height = SHADOW_MAP_SIZE;
  light.shadow.bias = SHADOW_BIAS;
  light.shadow.camera.near = SHADOW_NEAR;
  light.shadow.camera.far = light.distance;
};
const HIDDEN_CLASS = `animation-screen--hidden`;
const SCENE_SCREENS = [`top`, `story`];

let activeScene = null;

export const showStoryRoom = (index) => {
  if (activeScene) {
    activeScene.showStoryRoom(index);
  }
};

export const isStoryCameraMoving = () => Boolean(activeScene && activeScene.isStoryCameraMoving());

export const shouldDelayStoryUi = () => {
  if (!activeScene) {
    return false;
  }

  // slider.js слушает screenChanged раньше scene-3d, поэтому screenName ещё от прошлого 3D-экрана.
  if (!activeScene.sceneAssembled) {
    return true;
  }

  return activeScene.screenName === `top` && activeScene.sceneReady;
};

export default class Scene3D {
  constructor() {
    this.container = null;
    this.renderer = null;
    this.composer = null;
    this.effectMaterial = null;
    this.scene = null;
    this.camera = null;
    this.running = false;
    this.frameId = null;
    this.lights = null;
    this.suitcase = null;
    this.keyholeCover = null;
    this.coverDepth = null;
    this.roomLightsOn = null;
    this.sceneReady = false;
    this.sceneAssembled = false;
    this.storyHold = false;
    this.shadowsEnabled = null;
    this.screenName = `top`;
    this.storyRoom = 0;
    this.isPortrait = window.innerHeight > window.innerWidth;
    this.keyholeShownAt = null;
    this.keyholeAssembled = false;
    this.storyIdleTime = 0;
    this.storyIdleStamp = null;
    this.storyCameraMoving = false;
    this.room2EffectActive = false;
    this.hueFlickerStart = null;
    this.bubbleTime = 0;
    this.bubbleClock = null;

    this.tick = this.tick.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onScreenChanged = this.onScreenChanged.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
  }

  init() {
    this.container = document.querySelector(`.animation-screen`);

    if (!this.container) {
      return;
    }

    this.renderer = new WebGLRenderer();
    this.renderer.setClearColor(CLEAR_COLOR);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, NEAR, FAR);
    this.initComposer();
    this.landscapeRig = new CameraRig(LANDSCAPE_RIG);
    this.portraitRig = new CameraRig(PORTRAIT_RIG);
    this.rig = this.isPortrait ? this.portraitRig : this.landscapeRig;
    this.keyhole = new KeyholeScene();
    this.keyholeCover = new KeyholeCover();
    this.rooms = new RoomsScene();
    this.suitcase = new Suitcase();
    // Крест комнат повёрнут на −45°, иначе чемодан окажется не в комнате 1.
    this.suitcase.rotation.y = OPENING_YAW;
    this.rooms.bindSuitcase(this.suitcase);
    this.keyhole.position.set(0, KEYHOLE_Y, KEYHOLE_Z);
    activeScene = this;

    this.scene.add(this.keyhole);
    this.scene.add(this.keyholeCover);
    this.scene.add(this.rooms);
    this.rig.attachCamera(this.camera);
    this.rig.attachLights(this.createLightGroup());
    this.rig.attachSuitcase(this.suitcase);
    this.scene.add(this.landscapeRig);
    this.scene.add(this.portraitRig);
    this.showKeyhole();
    this.updateSize();
    this.updateKeyholeCover();
    this.waitForScene();

    window.addEventListener(`resize`, this.onResize);
    document.body.addEventListener(`screenChanged`, this.onScreenChanged);
  }

  initComposer() {
    this.effectMaterial = new ScenePlaneMaterial(
        null,
        EFFECT_PASS_THROUGH_HUE,
        EFFECT_PASS_THROUGH_BUBBLES,
        EFFECT_PASS_THROUGH_MOTION
    );
    this.composer = new EffectComposer(this.renderer);
    // 24-битный DEPTH_STENCIL: без stencil r128 ставит DEPTH_COMPONENT16.
    this.composer.renderTarget1.stencilBuffer = true;
    this.composer.renderTarget2.stencilBuffer = true;
    this.composer.reset();
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Последний пасс всегда включён: при enabled = false кадр на экран не попадает.
    this.composer.addPass(new ShaderPass(this.effectMaterial, `map`));
  }

  waitForScene() {
    this.keyhole.whenReady().then(() => {
      if (!this.renderer) {
        return;
      }

      this.renderer.compile(this.scene, this.camera);
      this.syncMobilePresentation();
      this.keyholeAssembled = true;
    });

    Promise.all([
      this.keyhole.whenReady(),
      this.rooms.whenReady(),
      this.suitcase.whenReady(),
    ]).then(() => {
      if (!this.renderer) {
        return;
      }

      this.renderer.compile(this.scene, this.camera);
      this.syncMobilePresentation();
      this.sceneAssembled = true;
      releaseUnusedModels();
      this.startHeldStoryFlight();
    });
  }

  startHeldStoryFlight() {
    if (!this.storyHold || this.screenName !== `story` || !this.running) {
      this.storyHold = false;
      this.syncStoryCameraIdle();
      return;
    }

    this.storyHold = false;
    this.suitcase.requestAppear();
    this.rig.flyToRoom(this.storyRoom, performance.now());
    this.updatePointLights();
    this.updateKeyholeCover();
    this.syncStoryCameraIdle();
  }

  createLightGroup() {
    const lights = new Group();
    const keyLight = new DirectionalLight(0xffffff, 0.84);
    const keyTarget = new Object3D();

    keyLight.position.set(0, 0, 0);
    keyLight.castShadow = false;
    keyTarget.position.set(0, -Math.tan(LIGHT_PITCH) * LIGHT_DISTANCE, -LIGHT_DISTANCE);
    keyLight.target = keyTarget;

    const sideLight = new PointLight(0xf6f2ff, STORY_SIDE_INTENSITY, POINT_LIGHT_DISTANCE, 2);
    sideLight.position.set(-785, -350, -710);
    enablePointShadow(sideLight);

    const fillLight = new PointLight(0xf5feff, STORY_FILL_INTENSITY, POINT_LIGHT_DISTANCE, 2);
    fillLight.position.set(730, 800, -985);
    enablePointShadow(fillLight);

    this.sideLight = sideLight;
    this.fillLight = fillLight;
    lights.add(keyLight, keyTarget, sideLight, fillLight);
    this.lights = lights;
    this.updateLighting();
    this.updatePointLights();

    return lights;
  }

  updateLighting() {
    const lightsOn = areLightsEnabled();
    const shadowsOn = this.screenName === `story` && areStoryShadowsEnabled();

    setShadowsActive(shadowsOn);
    this.renderer.shadowMap.enabled = shadowsOn;

    if (this.sideLight) {
      this.sideLight.castShadow = shadowsOn;
    }

    if (this.fillLight) {
      this.fillLight.castShadow = shadowsOn;
    }

    if (this.lights) {
      this.lights.visible = lightsOn;
    }

    if (!this.scene || shadowsOn === this.shadowsEnabled) {
      return;
    }

    this.shadowsEnabled = shadowsOn;
    setMeshShadows(this.scene);
  }

  start() {
    if (this.running || !this.renderer) {
      return;
    }

    this.running = true;
    this.container.classList.remove(HIDDEN_CLASS);
    this.rig.resetPitchClock();
    window.addEventListener(`mousemove`, this.onMouseMove);
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    this.storyIdleStamp = null;
    this.resetRoom2Effect();
    window.removeEventListener(`mousemove`, this.onMouseMove);

    if (this.rig) {
      this.rig.resetPitchClock();
    }

    if (this.frameId !== null) {
      window.cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }

    if (this.container) {
      this.container.classList.add(HIDDEN_CLASS);
    }
  }

  tick() {
    if (!this.running) {
      return;
    }

    this.invalidate(performance.now());
    this.composer.render();
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  invalidate(now) {
    this.updateRig(now);
    this.syncStoryCameraIdle();
    this.updatePointLights();
    this.updateKeyholeCover();
    this.updateKeyhole(now);
    this.updateSuitcase(now);
    this.updateStoryIdle(now);
    this.updateRoom2Effect(now);
  }

  isRoom2EffectVisible() {
    return this.screenName === `story` &&
      this.storyRoom === ROOM_2_INDEX &&
      this.sceneAssembled &&
      !this.storyHold &&
      this.running &&
      !this.isStoryCameraMoving();
  }

  startRoom2Effect(now) {
    this.room2EffectActive = true;
    this.hueFlickerStart = now;
    this.bubbleTime = 0;
    this.bubbleClock = null;
    this.effectMaterial.setBubbles(ROOM_2_BUBBLES);
    this.effectMaterial.setTime(0);
    this.effectMaterial.setHue(0);
  }

  resetRoom2Effect() {
    this.room2EffectActive = false;
    this.hueFlickerStart = null;
    this.bubbleTime = 0;
    this.bubbleClock = null;

    if (this.effectMaterial) {
      this.effectMaterial.setPassThrough();
    }
  }

  updateBubbleTime(now) {
    if (this.bubbleClock !== null) {
      this.bubbleTime += (now - this.bubbleClock) / 1000;
    }

    this.bubbleClock = now;
    this.effectMaterial.setTime(this.bubbleTime);
  }

  updateHueFlicker(now) {
    if (this.hueFlickerStart === null) {
      return;
    }

    const elapsed = (now - this.hueFlickerStart) / 1000;

    if (elapsed >= HUE_FLICKER_DURATION) {
      this.hueFlickerStart = null;
      this.effectMaterial.setHue(0);
      return;
    }

    const flashSpan = HUE_FLICKER_DURATION / HUE_FLICKER_AMPLITUDES.length;
    const flashIndex = Math.floor(elapsed / flashSpan);
    const local = (elapsed - flashIndex * flashSpan) / flashSpan;
    const strength = HUE_FLICKER_AMPLITUDES[flashIndex] * Math.sin(local * Math.PI);

    this.effectMaterial.setHue(HUE_PEAK * strength);
  }

  updateRoom2Effect(now) {
    if (!this.effectMaterial) {
      return;
    }

    if (!this.isRoom2EffectVisible()) {
      if (this.room2EffectActive) {
        this.resetRoom2Effect();
      }

      return;
    }

    if (!this.room2EffectActive) {
      this.startRoom2Effect(now);
    }

    this.updateBubbleTime(now);
    this.updateHueFlicker(now);
  }

  updateRig(now) {
    this.rig.update(now);
    this.rig.updateLook(now);
  }

  isStoryRoomSettled() {
    if (!this.rig) {
      return false;
    }

    const roomPose = this.rig.getRoomPose(this.storyRoom);
    const pose = this.rig.pose;

    return Math.abs(pose.angle - roomPose.angle) <= ROOM_POSE_EPSILON &&
      Math.abs(pose.depth - roomPose.depth) <= ROOM_POSE_EPSILON &&
      Math.abs(pose.height - roomPose.height) <= ROOM_POSE_EPSILON &&
      Math.abs(pose.tilt - roomPose.tilt) <= ROOM_POSE_EPSILON &&
      Math.abs(pose.yaw - roomPose.yaw) <= ROOM_POSE_EPSILON;
  }

  isStoryCameraMoving() {
    if (this.screenName !== `story` || !this.rig) {
      return false;
    }

    if (this.storyHold || this.rig.moving) {
      return true;
    }

    return !this.isStoryRoomSettled();
  }

  syncStoryCameraIdle() {
    const moving = this.isStoryCameraMoving();

    if (this.storyCameraMoving && !moving) {
      document.body.dispatchEvent(new CustomEvent(`storyCameraIdle`));
    }

    this.storyCameraMoving = moving;
  }

  onMouseMove(evt) {
    this.rig.setLookFromCursor(
        evt.clientX,
        evt.clientY,
        window.innerWidth,
        window.innerHeight
    );
  }

  updateStoryIdle(now) {
    if (!this.rooms.visible) {
      this.storyIdleStamp = null;
      return;
    }

    if (this.storyIdleStamp !== null) {
      this.storyIdleTime += now - this.storyIdleStamp;
    }

    this.storyIdleStamp = now;
    this.rooms.updateIdle(this.storyIdleTime);
  }

  updateKeyhole(now) {
    if (this.keyholeShownAt === null) {
      if (!this.keyhole.visible || !this.keyholeAssembled) {
        return;
      }

      this.keyholeShownAt = now;
    }

    const elapsed = now - this.keyholeShownAt;

    if (!this.keyhole.visible) {
      this.keyhole.elapsed = elapsed;
      return;
    }

    this.keyhole.update(elapsed);
  }

  updateSuitcase(now) {
    if (!this.suitcase.isAppearing()) {
      return;
    }

    if (this.suitcase.appearStartedAt === null) {
      this.suitcase.tryStartAppear();
      return;
    }

    this.suitcase.updateAppear(now);
  }

  updatePointLights() {
    if (!this.sideLight || !this.fillLight || !this.rig) {
      return;
    }

    // За пластиной камера уже в комнатах: точечные едут с cameraNull.
    const lightsOn = this.rig.pose.depth < KEYHOLE_Z;

    if (lightsOn === this.roomLightsOn) {
      return;
    }

    this.roomLightsOn = lightsOn;
    this.sideLight.visible = lightsOn;
    this.fillLight.visible = lightsOn;
  }

  updateKeyholeCover() {
    if (!this.keyholeCover || !this.rig) {
      return;
    }

    const depth = this.rig.pose.depth;

    if (depth === this.coverDepth) {
      return;
    }

    this.coverDepth = depth;
    // На «Начале» плоскость закрывает комнаты, к касанию уже прозрачна.
    this.keyholeCover.setOpacity((depth - COVER_Z) / (KEYHOLE_DEPTH - COVER_Z));
  }

  updateCoverSize() {
    if (!this.keyholeCover || !this.camera) {
      return;
    }

    const distance = KEYHOLE_DEPTH - COVER_Z;
    const frameHeight = 2 * Math.tan((this.camera.fov * Math.PI) / 360) * distance * COVER_FRAME_MARGIN;
    const frameWidth = frameHeight * this.camera.aspect;

    this.keyholeCover.setSize(frameWidth, frameHeight);
  }

  updateSize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    if (!width || !height) {
      return;
    }

    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(width, height);
    this.composer.setPixelRatio(window.devicePixelRatio);
    this.composer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.fov = getFov(width, height);
    this.camera.updateProjectionMatrix();
    this.effectMaterial.setFrameSize(width, height);
    this.updateCoverSize();
    this.updateKeyholeLayout();
  }

  syncMobilePresentation() {
    if (!this.scene) {
      return;
    }

    this.updateLighting();
    syncSceneMaterials(this.scene);
    syncStripedMaterials(this.scene);
    syncMobileObjects(this.scene);

    if (this.keyholeCover) {
      this.keyholeCover.restoreAppearance();
    }

    if (this.renderer && this.camera) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  updateKeyholeLayout() {
    if (!this.keyhole || !this.camera) {
      return;
    }

    const frameHeight = 2 * Math.tan((this.camera.fov * Math.PI) / 360) * KEYHOLE_DISTANCE;
    const frameWidth = frameHeight * this.camera.aspect;

    this.keyhole.layout(frameWidth, frameHeight);
  }

  restPose() {
    if (this.screenName === `story` && this.sceneAssembled && !this.storyHold) {
      return this.rig.getRoomPose(this.storyRoom);
    }

    return getKeyholePose();
  }

  switchRig() {
    const nextRig = this.isPortrait ? this.portraitRig : this.landscapeRig;

    if (nextRig === this.rig) {
      return;
    }

    const previousRig = this.rig;

    previousRig.cancelFlight();
    nextRig.attachCamera(this.camera);
    nextRig.attachLights(this.lights);
    nextRig.attachSuitcase(this.suitcase);
    nextRig.copyLookFrom(previousRig);
    this.rig = nextRig;
    this.rig.setPose(this.restPose());
    this.coverDepth = null;
    this.syncStoryCameraIdle();
  }

  onResize() {
    this.updateSize();
    this.updateLighting();
    this.syncMobilePresentation();

    const nextPortrait = window.innerHeight > window.innerWidth;

    if (nextPortrait !== this.isPortrait) {
      this.isPortrait = nextPortrait;
      this.switchRig();
    } else if (this.screenName === `story` && this.sceneAssembled && !this.storyHold) {
      this.rig.snapRoomPose(this.storyRoom);
    }

    this.syncStoryCameraIdle();
  }

  showKeyhole() {
    const fromStory = this.screenName === `story`;

    this.storyHold = false;
    this.screenName = `top`;
    this.keyhole.visible = true;
    this.rooms.visible = true;
    this.updateLighting();

    if (fromStory) {
      this.suitcase.cancelPendingAppear();
      this.rig.flyToKeyhole(performance.now());
      this.updatePointLights();
      this.updateKeyholeCover();
      this.syncStoryCameraIdle();
      return;
    }

    this.rig.setPose(getKeyholePose());
    this.updatePointLights();
    this.updateKeyholeCover();
    this.syncStoryCameraIdle();
  }

  showRooms() {
    const fromTop = this.screenName === `top`;
    const snapOnReload = !this.sceneReady;
    const waitingAtKeyhole = this.rig.pose.depth >= KEYHOLE_Z;

    this.screenName = `story`;
    this.keyhole.visible = true;
    this.rooms.visible = true;
    this.updateLighting();

    if (!this.sceneAssembled) {
      this.storyHold = true;
      this.rig.setPose(getKeyholePose());
      this.updatePointLights();
      this.updateKeyholeCover();
      this.syncStoryCameraIdle();
      return;
    }

    this.storyHold = false;
    this.suitcase.requestAppear();

    if (snapOnReload) {
      this.rig.setPose(this.rig.getRoomPose(this.storyRoom));
    } else if (fromTop) {
      this.rig.flyToRoom(this.storyRoom, performance.now());
    } else if (waitingAtKeyhole) {
      this.rig.setPose(this.rig.getRoomPose(this.storyRoom));
    }

    this.updatePointLights();
    this.updateKeyholeCover();
    this.syncStoryCameraIdle();
  }

  showStoryRoom(index) {
    this.storyRoom = this.rooms.showRoom(index);

    if (this.screenName !== `story` || !this.sceneAssembled || this.storyHold) {
      this.syncStoryCameraIdle();
      return;
    }

    if (this.rig.moving) {
      this.rig.snapRoomPose(this.storyRoom);
      this.syncStoryCameraIdle();
      return;
    }

    this.rig.orbitToRoom(this.storyRoom, performance.now());
    this.syncStoryCameraIdle();
  }

  onScreenChanged(evt) {
    const screenName = evt.detail.screenName;

    if (!SCENE_SCREENS.includes(screenName)) {
      this.storyHold = false;
      this.sceneReady = true;
      this.stop();
      this.syncStoryCameraIdle();
      return;
    }

    if (screenName === `story`) {
      this.showRooms();
    } else {
      this.showKeyhole();
    }

    this.sceneReady = true;
    this.start();
  }
}
