import {
  Box3,
  DirectionalLight,
  Group,
  Object3D,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import {loadShapes} from './extrude/load-shapes';
import {EXTRUDE_PRESETS} from './extrude/presets';
import {loadModel} from './load-model';
import {createMaterial} from './materials';
import Extrude from './objects/extrude';
import Lantern from './objects/lantern';
import {createCarpet, createRoad} from './objects/lathe-sector';
import Pyramid from './objects/pyramid';
import Saturn from './objects/saturn';
import Snowman from './objects/snowman';

const FOV = 35;
const NEAR = 0.1;
const FAR = 5000;
const CAMERA_Y = 1100;
const CAMERA_Z = 3600;
const LOOK_Y = 500;
const LIGHT_DISTANCE = 750;
const CLEAR_COLOR = 0x5f458c;
const LIGHT_PITCH = (15 * Math.PI) / 180;
const HIDDEN_CLASS = `animation-screen--hidden`;
const SCENE_SCREENS = [`top`, `story`];
const SNOWMAN_X = -450;
const LANTERN_X = 450;
const SATURN_Y = 420;
const SATURN_Z = -200;
const DARK_SATURN_X = 280;
const DARK_SATURN_PALETTE = {
  planet: `ShadowedDominantRed`,
  ring: `ShadowedBrightPurple`,
  rope: `MetalGrey`,
};
const MODEL_FIT = 250;
const MODEL_Z = 280;
const MODEL_ROOT = `3d/module-6/scene-0-objects`;
const toRadians = (degrees) => (degrees * Math.PI) / 180;
const KEYHOLE_MODELS = [
  {
    name: `airplane`,
    type: `obj`,
    file: `airplane.obj`,
    x: 80,
    rotation: [toRadians(90), toRadians(140), toRadians(-30)],
  },
  {
    name: `watermelon`,
    type: `gltf`,
    file: `watermelon.gltf`,
    x: 420,
    rotation: [0.5, -0.6, 0],
  },
  {
    name: `suitcase`,
    type: `gltf`,
    file: `suitcase.gltf`,
    x: 760,
    rotation: [0, Math.PI / 5, 0],
  },
];
const EXTRUDE_TURN = 0.7;
const fitModel = (object, x, rotation) => {
  const box = new Box3();
  const size = new Vector3();
  const center = new Vector3();

  object.rotation.set(rotation[0], rotation[1], rotation[2]);
  object.position.set(0, 0, 0);
  object.scale.set(1, 1, 1);
  object.updateMatrixWorld(true);

  box.setFromObject(object);
  box.getSize(size);
  object.scale.setScalar(MODEL_FIT / Math.max(size.x, size.y, size.z));
  object.updateMatrixWorld(true);

  box.setFromObject(object);
  box.getCenter(center);
  object.position.set(x - center.x, LOOK_Y - center.y, MODEL_Z - center.z);
};

const EXTRUDE_ROW = [
  {preset: `flamingo`, x: -420, y: 0, z: 100, rotationY: EXTRUDE_TURN},
  {preset: `snowflake`, x: -300, y: 0, z: 110, rotationY: EXTRUDE_TURN},
  {preset: `question`, x: -160, y: 0, z: 140, rotationY: EXTRUDE_TURN},
  {preset: `leafKeyhole`, x: 30, y: 0, z: 150, rotationY: EXTRUDE_TURN},
  {preset: `flower`, x: 280, y: 0, z: -40, rotationY: 0.55},
  {preset: `leafTall`, x: -140, y: 0, z: 30, rotationY: 0.55},
  {preset: `leafShort`, x: 170, y: 0, z: 120, rotationY: -0.6},
  {preset: `keyhole`, x: -340, y: 250, z: 0, rotationY: 0.5},
];

export default class Scene3D {
  constructor() {
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.running = false;
    this.frameId = null;

    this.tick = this.tick.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onScreenChanged = this.onScreenChanged.bind(this);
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
    this.container.appendChild(this.renderer.domElement);

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, NEAR, FAR);
    this.camera.position.set(0, CAMERA_Y, CAMERA_Z);
    this.camera.lookAt(0, LOOK_Y, 0);

    this.scene.add(...this.createObjects());
    this.camera.add(this.createLightGroup());
    this.scene.add(this.camera);
    this.updateSize();

    window.addEventListener(`resize`, this.onResize);
    document.body.addEventListener(`screenChanged`, this.onScreenChanged);
    this.loadExtrudes();
    this.loadModels();
  }

  loadModels() {
    KEYHOLE_MODELS.forEach((item) => {
      const material = item.name === `airplane` ? createMaterial(`basic`, `White`) : null;

      loadModel(item.type, `${MODEL_ROOT}/${item.file}`, material).then((object) => {
        if (!this.scene) {
          return;
        }

        object.name = item.name;
        fitModel(object, item.x, item.rotation);
        this.scene.add(object);
      });
    });
  }

  loadExtrudes() {
    loadShapes().then((shapesByName) => {
      if (!this.scene) {
        return;
      }

      EXTRUDE_ROW.forEach((item) => {
        const preset = EXTRUDE_PRESETS[item.preset];
        const extrude = new Extrude(preset.name, preset, shapesByName);

        extrude.position.set(item.x, item.y, item.z);
        extrude.rotation.y = item.rotationY;
        this.scene.add(extrude);
      });
    });
  }

  createObjects() {
    const snowman = new Snowman();
    const pyramid = new Pyramid();
    const lantern = new Lantern();
    const saturn = new Saturn();
    const saturnDark = new Saturn(DARK_SATURN_PALETTE);

    const carpet = createCarpet({
      light: `LightPurple`,
      dark: `AdditionalPurple`,
    });
    const darkCarpet = createCarpet({
      light: `ShadowedLightPurple`,
      dark: `ShadowedAdditionalPurple`,
    });

    snowman.position.set(SNOWMAN_X, 0, 0);
    lantern.position.set(LANTERN_X, 0, 0);
    saturn.position.set(0, SATURN_Y, SATURN_Z);
    saturnDark.position.set(DARK_SATURN_X, SATURN_Y, SATURN_Z);
    darkCarpet.rotation.y = Math.PI;
    darkCarpet.name = `darkCarpet`;

    return [snowman, pyramid, lantern, carpet, darkCarpet, createRoad(), saturn, saturnDark];
  }

  createLightGroup() {
    const lights = new Group();
    const keyLight = new DirectionalLight(0xffffff, 0.84);
    const keyTarget = new Object3D();

    keyLight.position.set(0, 0, 0);
    keyTarget.position.set(0, -Math.tan(LIGHT_PITCH) * LIGHT_DISTANCE, -LIGHT_DISTANCE);
    keyLight.target = keyTarget;

    const sideLight = new PointLight(0xf6f2ff, 0.6, 975, 2);
    sideLight.position.set(-785, -350, -710);

    const fillLight = new PointLight(0xf5feff, 0.95, 975, 2);
    fillLight.position.set(730, 800, -985);

    lights.add(keyLight, keyTarget, sideLight, fillLight);

    return lights;
  }

  start() {
    if (this.running || !this.renderer) {
      return;
    }

    this.running = true;
    this.container.classList.remove(HIDDEN_CLASS);
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;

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
    this.camera.updateProjectionMatrix();
  }

  onResize() {
    this.updateSize();
  }

  onScreenChanged(evt) {
    if (SCENE_SCREENS.includes(evt.detail.screenName)) {
      this.start();
      return;
    }

    this.stop();
  }
}
