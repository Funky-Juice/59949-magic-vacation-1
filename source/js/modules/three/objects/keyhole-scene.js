import {Box3, Group, Vector3} from 'three';
import {KEYHOLE_DISTANCE} from '../camera-rig';
import {easeOutCubic} from '../easing';
import {loadShapes} from '../extrude/load-shapes';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadModel} from '../load-model';
import Extrude from './extrude';
import KeyholeAirplane from './keyhole-airplane';
import KeyholeSuitcase from './keyhole-suitcase';
import Saturn from './saturn';

const MODEL_ROOT = `3d/module-6/scene-0-objects`;
const WORLD_UP = new Vector3(0, 1, 0);
const FLY_START_POSITION = [0, 0, 0];
const FLY_START_SCALE = 0;
// Две секунды с кубическим хвостом: вылет успевает разогнаться и долго дотормаживается.
const FLY_DURATION = 2000;
const FULL_TURN = Math.PI * 2;
const toRadians = (degrees) => (degrees * Math.PI) / 180;
// Кадр макета 1440×760 при fov 35: на этих пропорциях ландшафтные точки не сжимаются.
const MOCKUP_ASPECT = 1440 / 760;
const LANDSCAPE_FOV = 35;
const DESIGN_FRAME_HEIGHT = 2 * Math.tan((LANDSCAPE_FOV * Math.PI) / 360) * KEYHOLE_DISTANCE;
const DESIGN_FRAME_WIDTH = DESIGN_FRAME_HEIGHT * MOCKUP_ASPECT;

const fitScale = (frameSize, designSize) => {
  if (!frameSize || !designSize) {
    return 1;
  }

  return Math.min(1, frameSize / designSize);
};

// Позиция — центр силуэта. Больший Z ближе к камере: фламинго и арбуз впереди, вопрос у стены.
// Углы Extrude свои: форма уже перевёрнута по Y, эйлеры референса сюда не подходят.
// yaw — градусы поверх rotation. Плюс yaw — против часовой вокруг мировой Y.
// Крутить: yaw снежинки. Поза чемодана — в keyhole-suitcase.js, самолёта — в keyhole-airplane.js.
// flyRotation — стартовый поворот группы вылета; к финалу группа приходит в нуль.
const EXTRUDES = [
  {preset: `keyhole`},
  {
    preset: `flamingo`,
    position: [-380, 275, 160],
    rotation: [0.2, 0.55 + Math.PI, 0.3],
    flyRotation: [0.45, -0.35, 0.2],
    swayAmplitude: 7,
    swayPeriod: 3200,
  },
  {
    preset: `snowflake`,
    position: [-320, 55, 90],
    rotation: [0.35, -0.5, 0.15],
    yaw: 185,
    flyRotation: [-0.3, 0.5, -0.25],
    swayAmplitude: 4.5,
    swayPeriod: 2600,
  },
  {
    preset: `question`,
    position: [130, -310, 40],
    rotation: [0.35, 0.15, 0.4],
    flyRotation: [0.25, -0.4, 0.55],
    swayAmplitude: 8.5,
    swayPeriod: 4100,
  },
  {
    preset: `leafKeyhole`,
    position: [490, 235, 110],
    rotation: [-0.41, -0.71, -1.41],
    flyRotation: [-0.5, 0.3, -0.35],
    swayAmplitude: 5.5,
    swayPeriod: 2900,
  },
];

const MODELS = [
  {
    name: `watermelon`,
    type: `gltf`,
    file: `watermelon.gltf`,
    scale: 1.5,
    position: [-490, -270, 210],
    rotation: [toRadians(18), toRadians(-20), toRadians(130)],
    flyRotation: [0.5, -0.2, -0.45],
    swayAmplitude: 6.5,
    swayPeriod: 3800,
  },
];

const SATURN_POSE = {
  name: `saturn`,
  scale: 0.5,
  position: [360, -115, 140],
  rotation: [2.66, -0.85, 2.87],
  flyRotation: [0.35, 0.45, -0.4],
  swayAmplitude: 5,
  swayPeriod: 3600,
};

const centerOn = (object, scale, rotation, position, yaw = 0, pitch = 0) => {
  const box = new Box3();
  const center = new Vector3();

  object.rotation.set(rotation[0], rotation[1], rotation[2]);
  object.rotateOnWorldAxis(WORLD_UP, toRadians(yaw));
  object.rotateX(toRadians(pitch));
  object.scale.setScalar(scale);
  object.position.set(0, 0, 0);
  object.updateWorldMatrix(true, true);
  box.setFromObject(object);
  box.getCenter(center);
  object.position.set(
      position[0] - center.x,
      position[1] - center.y,
      position[2] - center.z
  );
};

export default class KeyholeScene extends Group {
  constructor() {
    super();

    this.name = `keyholeScene`;
    this.flyRigs = [];
    this.elapsed = null;
    this.layoutScaleX = 1;
    this.layoutScaleY = 1;
    this.layoutShiftY = 0;
    this.suitcase = new KeyholeSuitcase();
    this.airplane = new KeyholeAirplane();
    this.add(this.suitcase);
    this.add(this.airplane);
    this.addSaturn();
    this.ready = Promise.all([
      this.loadExtrudes(),
      this.loadModels(),
      this.suitcase.whenReady(),
      this.airplane.whenReady(),
    ]);
  }

  whenReady() {
    return this.ready;
  }

  addFlyRig(object, item) {
    const flyGroup = new Group();
    const swayGroup = new Group();
    const startRotation = item.flyRotation;

    flyGroup.name = `${item.name}Fly`;
    swayGroup.name = `${item.name}Sway`;
    flyGroup.position.set(
        FLY_START_POSITION[0],
        FLY_START_POSITION[1],
        FLY_START_POSITION[2]
    );
    flyGroup.rotation.set(startRotation[0], startRotation[1], startRotation[2]);
    flyGroup.scale.setScalar(FLY_START_SCALE);

    swayGroup.add(object);
    flyGroup.add(swayGroup);
    const rig = {
      name: item.name,
      flyGroup,
      swayGroup,
      landscapePosition: item.position.slice(),
      finalPosition: this.layoutPosition(item.position),
      startRotation: startRotation.slice(),
      swayAmplitude: item.swayAmplitude,
      swayPeriod: item.swayPeriod,
      flightDone: false,
    };

    this.flyRigs.push(rig);
    this.add(flyGroup);

    if (this.elapsed !== null) {
      this.applyRig(rig, this.elapsed);
    }
  }

  layout(frameWidth, frameHeight) {
    this.layoutScaleX = fitScale(frameWidth, DESIGN_FRAME_WIDTH);
    this.layoutScaleY = fitScale(frameHeight, DESIGN_FRAME_HEIGHT);
    // Портрет выше: поднимаем группу, чтобы арбуз и вопрос не ушли под нижний текст.
    this.layoutShiftY = frameHeight > frameWidth ? Math.min(90, frameHeight * 0.08) : 0;
    this.flyRigs.forEach((rig) => {
      rig.finalPosition = this.layoutPosition(rig.landscapePosition);

      if (rig.flightDone) {
        this.placeFlight(rig, 1);
      }
    });
  }

  layoutPosition(position) {
    const y = position[1] * this.layoutScaleY;

    return [
      position[0] * this.layoutScaleX,
      y < 0 ? y + this.layoutShiftY : y,
      position[2],
    ];
  }

  update(elapsed) {
    this.elapsed = elapsed;
    this.flyRigs.forEach((rig) => {
      this.applyRig(rig, elapsed);
    });
    this.suitcase.update(elapsed);
    this.airplane.update(elapsed);
  }

  applyRig(rig, elapsed) {
    const flightRate = elapsed < FLY_DURATION ? 1 : 0;

    if (flightRate !== 0) {
      this.placeFlight(rig, easeOutCubic(elapsed / FLY_DURATION));
      rig.swayGroup.position.y = 0;
      return;
    }

    if (!rig.flightDone) {
      this.placeFlight(rig, 1);
      rig.flightDone = true;
    }

    const swayTime = elapsed - FLY_DURATION;

    rig.swayGroup.position.y = rig.swayAmplitude * Math.sin(
        (swayTime / rig.swayPeriod) * FULL_TURN
    );
  }

  placeFlight(rig, eased) {
    const remain = 1 - eased;

    rig.flyGroup.position.set(
        rig.finalPosition[0] * eased,
        rig.finalPosition[1] * eased,
        rig.finalPosition[2] * eased
    );
    rig.flyGroup.scale.setScalar(eased);
    rig.flyGroup.rotation.set(
        rig.startRotation[0] * remain,
        rig.startRotation[1] * remain,
        rig.startRotation[2] * remain
    );
  }

  addSaturn() {
    const saturn = new Saturn(undefined, {withRope: false});

    saturn.scale.setScalar(SATURN_POSE.scale);
    saturn.rotation.set(
        SATURN_POSE.rotation[0],
        SATURN_POSE.rotation[1],
        SATURN_POSE.rotation[2]
    );
    this.addFlyRig(saturn, SATURN_POSE);
  }

  loadExtrudes() {
    return loadShapes().then((shapesByName) => {
      EXTRUDES.forEach((item) => {
        const preset = EXTRUDE_PRESETS[item.preset];
        const extrude = new Extrude(preset.name, preset, shapesByName);

        this.placeExtrude(extrude, item, preset);
      });
    });
  }

  placeExtrude(extrude, item, preset) {
    if (!item.position) {
      this.add(extrude);

      return;
    }

    const pivot = new Group();

    pivot.name = extrude.name;
    extrude.position.y = -preset.height / 2;
    pivot.add(extrude);
    pivot.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
    pivot.rotateOnWorldAxis(WORLD_UP, toRadians(item.yaw || 0));
    this.addFlyRig(pivot, {
      name: extrude.name,
      position: item.position,
      flyRotation: item.flyRotation,
      swayAmplitude: item.swayAmplitude,
      swayPeriod: item.swayPeriod,
    });
  }

  loadModels() {
    return Promise.all(MODELS.map((item) => loadModel(item.type, `${MODEL_ROOT}/${item.file}`).then((object) => {
      object.name = item.name;
      centerOn(object, item.scale, item.rotation, [0, 0, 0], item.yaw, item.pitch);
      this.addFlyRig(object, item);
    })));
  }
}
