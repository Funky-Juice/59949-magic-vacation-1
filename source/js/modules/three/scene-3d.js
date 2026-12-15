import {
  DirectionalLight,
  Group,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  PointLight,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three';

const FOV = 35;
const NEAR = 0.1;
const FAR = 1000;
const CAMERA_Z = 750;
const CLEAR_COLOR = 0x5f458c;
const SPHERE_RADIUS = 100;
const LIGHT_PITCH = (15 * Math.PI) / 180;
const HIDDEN_CLASS = `animation-screen--hidden`;
const SCENE_SCREENS = [`top`, `story`];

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
    this.camera.position.z = CAMERA_Z;

    const sphere = new Mesh(
        new SphereGeometry(SPHERE_RADIUS, 32, 32),
        new MeshLambertMaterial({color: 0xffffff})
    );

    this.scene.add(sphere);
    this.camera.add(this.createLightGroup());
    this.scene.add(this.camera);
    this.updateSize();

    window.addEventListener(`resize`, this.onResize);
    document.body.addEventListener(`screenChanged`, this.onScreenChanged);
  }

  createLightGroup() {
    const lights = new Group();
    const keyLight = new DirectionalLight(0xffffff, 0.84);
    const keyTarget = new Object3D();

    keyLight.position.set(0, 0, 0);
    keyTarget.position.set(0, -Math.tan(LIGHT_PITCH) * CAMERA_Z, -CAMERA_Z);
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
