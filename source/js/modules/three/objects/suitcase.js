import {Box3, Group} from 'three';
import {easeInCubic, easeInOutSine, easeOutCubic} from '../easing';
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

const DROP_HEIGHT_RATIO = 0.6;
const APPEAR_DELAY_MS = 800;
const FALL_DURATION = 400;
const SQUASH_DURATION = 200;
const REBOUND_DURATION = 200;
const SETTLE_DURATION = 200;
const APPEAR_DURATION = FALL_DURATION + SQUASH_DURATION + REBOUND_DURATION + SETTLE_DURATION;
const SCALE_REST = 1;
const SCALE_STRETCH = 1.1;
const SCALE_SQUASH = 0.95;
const SCALE_REBOUND = 1.03;

const restOnFloor = (model) => {
  const box = new Box3().setFromObject(model);

  model.position.y = -box.min.y;
};

const mix = (from, to, progress) => from + (to - from) * progress;

export default class Suitcase extends Group {
  constructor() {
    super();

    const placement = new Group();
    const fall = new Group();
    const squash = new Group();

    this.name = `suitcaseRig`;
    placement.name = `suitcase`;
    fall.name = `suitcaseFall`;
    squash.name = `suitcaseSquash`;
    placement.position.set(
        Math.sin(WALL_OFFSET) * TRAIL_RADIUS,
        0,
        Math.cos(WALL_OFFSET) * TRAIL_RADIUS
    );
    placement.rotation.y = FIRST_STRIPE_YAW;

    this.fall = fall;
    this.squash = squash;
    this.height = 0;
    this.assembled = false;
    this.appearRequested = false;
    this.appearAt = null;
    this.appearStartedAt = null;
    this.appearDone = false;
    // Конец падения, не сжатия. Хвост стартует от этого касания.
    this.touchedFloor = false;

    fall.visible = false;
    fall.add(squash);
    placement.add(fall);
    this.add(placement);

    this.ready = loadModel(`gltf`, MODEL_PATH).then((model) => {
      const box = new Box3();

      model.name = `suitcaseModel`;
      restOnFloor(model);
      squash.add(model);
      box.setFromObject(model);
      this.height = box.max.y - box.min.y;
      this.resetAppearPose();
      this.assembled = true;
      this.tryStartAppear();
    });
  }

  whenReady() {
    return this.ready;
  }

  applyScale(scaleY) {
    const scaleXZ = 1 / Math.sqrt(scaleY);

    this.squash.scale.set(scaleXZ, scaleY, scaleXZ);
  }

  resetAppearPose() {
    this.fall.visible = false;
    this.fall.position.y = this.height * DROP_HEIGHT_RATIO;
    this.applyScale(SCALE_REST);
  }

  requestAppear() {
    if (this.appearDone || this.appearStartedAt !== null || this.appearRequested) {
      return;
    }

    this.appearRequested = true;
    // Задержка от входа на «Историю»: если модель ещё грузится, падение стартует сразу после этой паузы.
    this.appearAt = performance.now() + APPEAR_DELAY_MS;
    this.tryStartAppear();
  }

  cancelPendingAppear() {
    if (this.appearStartedAt !== null || this.appearDone) {
      return;
    }

    this.appearRequested = false;
    this.appearAt = null;
    this.resetAppearPose();
  }

  tryStartAppear() {
    if (!this.appearRequested || !this.assembled || this.appearDone || this.appearStartedAt !== null) {
      return;
    }

    if (!this.parent || !this.parent.visible) {
      return;
    }

    if (this.appearAt !== null && performance.now() < this.appearAt) {
      return;
    }

    this.appearStartedAt = performance.now();
    this.fall.visible = true;
    this.updateAppear(this.appearStartedAt);
  }

  isAppearing() {
    return this.appearRequested && !this.appearDone;
  }

  hasTouchedFloor() {
    return this.touchedFloor;
  }

  updateAppear(now) {
    if (!this.isAppearing() || this.appearStartedAt === null) {
      return;
    }

    const elapsed = now - this.appearStartedAt;

    if (!this.touchedFloor && elapsed >= FALL_DURATION) {
      this.touchedFloor = true;
    }

    if (elapsed >= APPEAR_DURATION) {
      this.fall.position.y = 0;
      this.applyScale(SCALE_REST);
      this.appearDone = true;
      return;
    }

    if (elapsed < FALL_DURATION) {
      const progress = easeInCubic(elapsed / FALL_DURATION);

      this.fall.position.y = mix(this.height * DROP_HEIGHT_RATIO, 0, progress);
      this.applyScale(mix(SCALE_REST, SCALE_STRETCH, progress));
      return;
    }

    this.fall.position.y = 0;

    if (elapsed < FALL_DURATION + SQUASH_DURATION) {
      const progress = easeOutCubic((elapsed - FALL_DURATION) / SQUASH_DURATION);

      this.applyScale(mix(SCALE_STRETCH, SCALE_SQUASH, progress));
      return;
    }

    if (elapsed < FALL_DURATION + SQUASH_DURATION + REBOUND_DURATION) {
      const sinceSquash = elapsed - FALL_DURATION - SQUASH_DURATION;
      const progress = easeInOutSine(sinceSquash / REBOUND_DURATION);

      this.applyScale(mix(SCALE_SQUASH, SCALE_REBOUND, progress));
      return;
    }

    const sinceRebound = elapsed - FALL_DURATION - SQUASH_DURATION - REBOUND_DURATION;
    const progress = easeInCubic(sinceRebound / SETTLE_DURATION);

    this.applyScale(mix(SCALE_REBOUND, SCALE_REST, progress));
  }
}
