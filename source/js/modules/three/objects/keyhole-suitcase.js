import {Box3, Group, Vector3} from 'three';
import {easeInOutSine} from '../easing';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/scene-0-objects/suitcase.gltf`;
const FULL_TURN = Math.PI * 2;
const ROTATION_ORDER = `YZX`;

const REST_SCALE = 0.4;
// Вертикаль вдвое короче референса: покой ближе к скважине, пик ниже.
const REST_POSITION = [-50, -75, 120];
const REST_ROTATION = [-0.4, -2.5, 0];
const START_ROTATION = [0.2, -1.5, 1.3];
const SWAY_AMPLITUDE = 7.5;
const SWAY_PERIOD = 4400;

// Две фазы около 1.1 с: сначала вылет колёсиками и проседание, затем доворот в покой.
const DROP_DURATION = 500;
const TURN_DURATION = 600;
const APPEAR_DURATION = DROP_DURATION + TURN_DURATION;
const SCALE_DURATION = 1000;

const DROP_POSITION = [0, 0, 60];
const CURVE_LIFT = 45;

const mix = (from, to, progress) => from + (to - from) * progress;

const centerModel = (object) => {
  const box = new Box3();
  const center = new Vector3();

  object.rotation.set(0, 0, 0);
  object.scale.setScalar(REST_SCALE);
  object.position.set(0, 0, 0);
  object.updateWorldMatrix(true, true);
  box.setFromObject(object);
  box.getCenter(center);
  object.position.set(-center.x, -center.y, -center.z);
};

export default class KeyholeSuitcase extends Group {
  constructor() {
    super();

    const travel = new Group();
    const curve = new Group();
    const pose = new Group();

    this.name = `keyholeSuitcase`;
    travel.name = `suitcaseTravel`;
    curve.name = `suitcaseCurve`;
    pose.name = `suitcasePose`;

    pose.rotation.order = ROTATION_ORDER;
    pose.scale.setScalar(0);
    curve.add(pose);
    travel.add(curve);
    this.add(travel);

    this.travel = travel;
    this.curve = curve;
    this.pose = pose;
    this.model = null;
    this.flightDone = false;
    this.swayAmplitude = SWAY_AMPLITUDE;
    this.swayPeriod = SWAY_PERIOD;
    this.ready = this.load();
    this.applyFlight(0);
  }

  whenReady() {
    return this.ready;
  }

  load() {
    return loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `suitcase`;
      centerModel(model);
      this.pose.add(model);
      this.model = model;
      this.applyFlight(0);
    });
  }

  update(elapsed) {
    if (elapsed < APPEAR_DURATION) {
      this.flightDone = false;
      this.applyFlight(elapsed);
      return;
    }

    if (!this.flightDone) {
      this.applyFlight(APPEAR_DURATION);
      this.flightDone = true;
    }

    const swayTime = elapsed - APPEAR_DURATION;

    if (this.swayAmplitude === 0) {
      this.curve.position.y = 0;
      return;
    }

    this.curve.position.y = this.swayAmplitude * Math.sin(
        (swayTime / this.swayPeriod) * FULL_TURN
    );
  }

  applyFlight(elapsed) {
    this.applyTravel(elapsed);
    this.applyCurve(elapsed);
    this.applyPose(elapsed);
  }

  applyTravel(elapsed) {
    if (elapsed <= DROP_DURATION) {
      const progress = easeInOutSine(elapsed / DROP_DURATION);

      this.travel.position.set(
          mix(0, DROP_POSITION[0], progress),
          mix(0, DROP_POSITION[1], progress),
          mix(0, DROP_POSITION[2], progress)
      );
      return;
    }

    const progress = easeInOutSine(
        Math.min(1, (elapsed - DROP_DURATION) / TURN_DURATION)
    );

    this.travel.position.set(
        mix(DROP_POSITION[0], REST_POSITION[0], progress),
        mix(DROP_POSITION[1], REST_POSITION[1], progress),
        mix(DROP_POSITION[2], REST_POSITION[2], progress)
    );
  }

  applyCurve(elapsed) {
    if (elapsed <= DROP_DURATION) {
      this.curve.position.y = CURVE_LIFT * easeInOutSine(elapsed / DROP_DURATION);
      return;
    }

    const progress = easeInOutSine(
        Math.min(1, (elapsed - DROP_DURATION) / TURN_DURATION)
    );

    this.curve.position.y = mix(CURVE_LIFT, 0, progress);
  }

  applyPose(elapsed) {
    const scaleProgress = elapsed >= SCALE_DURATION ?
      1 :
      easeInOutSine(elapsed / SCALE_DURATION);

    this.pose.scale.setScalar(scaleProgress);
    this.applyRotation(elapsed);
  }

  applyRotation(elapsed) {
    if (elapsed <= DROP_DURATION) {
      const progress = easeInOutSine(elapsed / DROP_DURATION);

      this.pose.rotation.set(
          mix(START_ROTATION[0], REST_ROTATION[0], progress),
          START_ROTATION[1],
          START_ROTATION[2]
      );
      return;
    }

    const progress = easeInOutSine(
        Math.min(1, (elapsed - DROP_DURATION) / TURN_DURATION)
    );

    this.pose.rotation.set(
        REST_ROTATION[0],
        mix(START_ROTATION[1], REST_ROTATION[1], progress),
        mix(START_ROTATION[2], REST_ROTATION[2], progress)
    );
  }
}
