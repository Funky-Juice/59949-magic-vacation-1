import {Box3, Group} from 'three';
import {loadModel} from '../load-model';
import {STRIPE_COUNT} from '../materials/striped-surface';
import {CARPET_ANGLE_END, CARPET_ANGLE_START, CARPET_CENTER_RADIUS} from './lathe-sector';

const MODEL_PATH = `3d/module-6/scene-0-objects/suitcase.gltf`;
const DEGREE = Math.PI / 180;
// Середина коврика комнаты 1. Проём WallCornerUnit по полу 720–920, радиус 853 внутри арки.
const TRAIL_RADIUS = CARPET_CENTER_RADIUS;
const WALL_OFFSET = (20 * Math.PI) / 180;
// Ось +Z модели смотрит по рысканью. Биссектриса первой полосы кладёт её вдоль радиуса полосы.
const FIRST_STRIPE_YAW = (
  CARPET_ANGLE_START + (CARPET_ANGLE_END - CARPET_ANGLE_START) / STRIPE_COUNT / 2
) * DEGREE;

const restOnFloor = (model) => {
  const box = new Box3().setFromObject(model);

  model.position.y = -box.min.y;
};

export default class Suitcase extends Group {
  constructor() {
    super();

    const placement = new Group();

    this.name = `suitcaseRig`;
    placement.name = `suitcase`;
    placement.position.set(
        Math.sin(WALL_OFFSET) * TRAIL_RADIUS,
        0,
        Math.cos(WALL_OFFSET) * TRAIL_RADIUS
    );
    placement.rotation.y = FIRST_STRIPE_YAW;
    this.add(placement);

    loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `suitcaseModel`;
      restOnFloor(model);
      placement.add(model);
    });
  }
}
