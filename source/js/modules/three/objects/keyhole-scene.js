import {Box3, Group, Vector3} from 'three';
import {loadShapes} from '../extrude/load-shapes';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadModel} from '../load-model';
import {createMaterial} from '../materials';
import Extrude from './extrude';
import Saturn from './saturn';

const MODEL_ROOT = `3d/module-6/scene-0-objects`;
const WORLD_UP = new Vector3(0, 1, 0);
const toRadians = (degrees) => (degrees * Math.PI) / 180;

// Позиция — центр силуэта. Больший Z ближе к камере: фламинго и арбуз впереди, вопрос у стены.
// Углы Extrude свои: форма уже перевёрнута по Y, эйлеры референса сюда не подходят.
// yaw и pitch — градусы поверх rotation. Плюс yaw — против часовой вокруг мировой Y.
// Плюс pitch (rotateX) опускает нос самолёта в глубину, от камеры.
// Крутить: yaw снежинки и чемодана, position[0] чемодана, pitch самолёта.
const EXTRUDES = [
  {preset: `keyhole`},
  {
    preset: `flamingo`,
    position: [-380, 275, 160],
    rotation: [0.2, 0.55 + Math.PI, 0.3],
  },
  {
    preset: `snowflake`,
    position: [-320, 55, 90],
    rotation: [0.35, -0.5, 0.15],
    yaw: 185,
  },
  {
    preset: `question`,
    position: [130, -310, 40],
    rotation: [0.35, 0.15, 0.4],
  },
  {
    preset: `leafKeyhole`,
    position: [490, 235, 110],
    rotation: [-0.41, -0.71, -1.41],
  },
];

const MODELS = [
  {
    name: `airplane`,
    type: `obj`,
    file: `airplane.obj`,
    scale: 1,
    position: [240, 110, 75],
    rotation: [toRadians(90), toRadians(150), toRadians(-30)],
    pitch: 20,
  },
  {
    name: `watermelon`,
    type: `gltf`,
    file: `watermelon.gltf`,
    scale: 1.5,
    position: [-490, -270, 210],
    rotation: [toRadians(18), toRadians(-20), toRadians(130)],
  },
  {
    name: `suitcase`,
    type: `gltf`,
    file: `suitcase.gltf`,
    scale: 0.4,
    position: [-40, -75, 120],
    rotation: [toRadians(40), toRadians(-120), toRadians(35)],
    yaw: -20,
  },
];

const SATURN_SCALE = 0.5;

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
    this.addSaturn();
    this.loadExtrudes();
    this.loadModels();
  }

  addSaturn() {
    const saturn = new Saturn(undefined, {withRope: false});

    saturn.scale.setScalar(SATURN_SCALE);
    saturn.position.set(360, -115, 140);
    saturn.rotation.set(2.66, -0.85, 2.87);
    this.add(saturn);
  }

  loadExtrudes() {
    loadShapes().then((shapesByName) => {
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
    pivot.position.set(item.position[0], item.position[1], item.position[2]);
    pivot.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
    pivot.rotateOnWorldAxis(WORLD_UP, toRadians(item.yaw || 0));
    this.add(pivot);
  }

  loadModels() {
    MODELS.forEach((item) => {
      const material = item.name === `airplane` ? createMaterial(`basic`, `White`) : null;

      loadModel(item.type, `${MODEL_ROOT}/${item.file}`, material).then((object) => {
        object.name = item.name;
        centerOn(object, item.scale, item.rotation, item.position, item.yaw, item.pitch);
        this.add(object);
      });
    });
  }
}
