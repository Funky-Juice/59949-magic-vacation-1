import {Box3, Euler, Group, Quaternion, Vector3} from 'three';
import {easeOutCubic} from '../easing';
import {loadModel} from '../load-model';
import {createMaterial} from '../materials';

const MODEL_PATH = `3d/module-6/scene-0-objects/airplane.obj`;
const FULL_TURN = Math.PI * 2;
const HALF_TURN = Math.PI;
const toRadians = (degrees) => (degrees * Math.PI) / 180;
const WORLD_X = new Vector3(1, 0, 0);
const WORLD_Y = new Vector3(0, 1, 0);

const REST_SCALE = 1;
// Риг сдвинут вправо: орбита 5/4 π проходит через проём и сажает самолёт около x = 240.
const RIG_OFFSET_X = 124;
const START_RADIUS = 100;
const END_RADIUS = 124;
const REST_POSITION = [
  RIG_OFFSET_X + END_RADIUS * Math.SQRT1_2,
  80,
  END_RADIUS * Math.SQRT1_2,
];
const REST_ROTATION = [toRadians(90), toRadians(150), toRadians(-30)];
// Плюс pitch (rotateX) опускает нос самолёта в глубину, от камеры.
const REST_PITCH = 20;
const SWAY_AMPLITUDE = 4;
const SWAY_PERIOD = 3500;

const FLIGHT_DELAY = 850;
const FLIGHT_DURATION = 2000;
const START_HEIGHT = -48;
const START_ORBIT = -HALF_TURN;
const ORBIT_SWEEP = (5 * Math.PI) / 4;
const END_ORBIT = START_ORBIT + ORBIT_SWEEP;
const START_SCALE = 0.38;
const START_BANK = 0;
const MID_BANK = -HALF_TURN / 2;
const END_BANK = 0;
const START_PITCH = toRadians(-18);
const END_PITCH = 0;

const mix = (from, to, progress) => from + (to - from) * progress;

const restQuaternion = () => {
  const quaternion = new Quaternion();
  const pitch = new Quaternion();

  quaternion.setFromEuler(new Euler(
      REST_ROTATION[0],
      REST_ROTATION[1],
      REST_ROTATION[2]
  ));
  pitch.setFromAxisAngle(WORLD_X, toRadians(REST_PITCH));
  quaternion.multiply(pitch);

  return quaternion;
};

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

export default class KeyholeAirplane extends Group {
  constructor() {
    super();

    const sway = new Group();
    const orbit = new Group();
    const radius = new Group();
    const pitch = new Group();
    const bank = new Group();
    const pose = new Group();

    this.name = `keyholeAirplane`;
    this.position.x = RIG_OFFSET_X;
    sway.name = `airplaneSway`;
    orbit.name = `airplaneOrbit`;
    radius.name = `airplaneRadius`;
    pitch.name = `airplanePitch`;
    bank.name = `airplaneBank`;
    pose.name = `airplanePose`;

    pose.quaternion.copy(this.restPose());
    bank.add(pose);
    pitch.add(bank);
    radius.add(pitch);
    orbit.add(radius);
    sway.add(orbit);
    this.add(sway);

    this.sway = sway;
    this.orbitNode = orbit;
    this.radiusNode = radius;
    this.pitchNode = pitch;
    this.bankNode = bank;
    this.pose = pose;
    this.model = null;
    this.flightDone = false;
    this.swayAmplitude = SWAY_AMPLITUDE;
    this.swayPeriod = SWAY_PERIOD;

    this._radius = START_RADIUS;
    this._height = START_HEIGHT;
    this._orbit = START_ORBIT;
    this._bank = START_BANK;
    this._pitch = START_PITCH;
    this._scale = START_SCALE;
    this._radiusChanged = true;
    this._heightChanged = true;
    this._orbitChanged = true;
    this._bankChanged = true;
    this._pitchChanged = true;
    this._scaleChanged = true;

    this.ready = this.load();
    this.applyFlight(0);
  }

  restPose() {
    const orbitCancel = new Quaternion();

    orbitCancel.setFromAxisAngle(WORLD_Y, -END_ORBIT);
    orbitCancel.multiply(restQuaternion());

    return orbitCancel;
  }

  get radius() {
    return this._radius;
  }

  set radius(value) {
    if (value === this._radius) {
      return;
    }

    this._radius = value;
    this._radiusChanged = true;
  }

  get height() {
    return this._height;
  }

  set height(value) {
    if (value === this._height) {
      return;
    }

    this._height = value;
    this._heightChanged = true;
  }

  get orbit() {
    return this._orbit;
  }

  set orbit(value) {
    if (value === this._orbit) {
      return;
    }

    this._orbit = value;
    this._orbitChanged = true;
  }

  get bank() {
    return this._bank;
  }

  set bank(value) {
    if (value === this._bank) {
      return;
    }

    this._bank = value;
    this._bankChanged = true;
  }

  get pitch() {
    return this._pitch;
  }

  set pitch(value) {
    if (value === this._pitch) {
      return;
    }

    this._pitch = value;
    this._pitchChanged = true;
  }

  get scaleValue() {
    return this._scale;
  }

  set scaleValue(value) {
    if (value === this._scale) {
      return;
    }

    this._scale = value;
    this._scaleChanged = true;
  }

  whenReady() {
    return this.ready;
  }

  load() {
    const material = createMaterial(`basic`, `White`);

    return loadModel(`obj`, MODEL_PATH, material).then((model) => {
      model.name = `airplane`;
      centerModel(model);
      this.pose.add(model);
      this.model = model;
      this.applyFlight(0);
    });
  }

  update(elapsed) {
    if (elapsed < FLIGHT_DELAY) {
      this.flightDone = false;
      this.applyFlight(0);
      this.sway.position.y = 0;
      return;
    }

    const flightElapsed = elapsed - FLIGHT_DELAY;

    if (flightElapsed < FLIGHT_DURATION) {
      this.flightDone = false;
      this.applyFlight(flightElapsed);
      this.sway.position.y = 0;
      return;
    }

    if (!this.flightDone) {
      this.applyFlight(FLIGHT_DURATION);
      this.flightDone = true;
    }

    const swayTime = elapsed - FLIGHT_DELAY - FLIGHT_DURATION;

    if (this.swayAmplitude === 0) {
      this.sway.position.y = 0;
      return;
    }

    this.sway.position.y = this.swayAmplitude * Math.sin(
        (swayTime / this.swayPeriod) * FULL_TURN
    );
  }

  applyFlight(elapsed) {
    const progress = elapsed >= FLIGHT_DURATION ?
      1 :
      easeOutCubic(elapsed / FLIGHT_DURATION);
    this.radius = mix(START_RADIUS, END_RADIUS, progress);
    this.height = mix(START_HEIGHT, REST_POSITION[1], progress);
    this.orbit = mix(START_ORBIT, END_ORBIT, progress);
    this.bank = this.bankAt(progress);
    this.pitch = mix(START_PITCH, END_PITCH, progress);
    this.scaleValue = mix(START_SCALE, REST_SCALE, progress);
    this.invalidate();
  }

  bankAt(progress) {
    if (progress < 0.5) {
      return mix(START_BANK, MID_BANK, progress / 0.5);
    }

    return mix(MID_BANK, END_BANK, (progress - 0.5) / 0.5);
  }

  invalidate() {
    if (this._heightChanged) {
      this.orbitNode.position.y = this._height;
      this._heightChanged = false;
    }

    if (this._orbitChanged) {
      this.orbitNode.rotation.y = this._orbit;
      this._orbitChanged = false;
    }

    if (this._radiusChanged) {
      this.radiusNode.position.z = this._radius;
      this._radiusChanged = false;
    }

    if (this._pitchChanged) {
      this.pitchNode.rotation.z = this._pitch;
      this._pitchChanged = false;
    }

    if (this._bankChanged) {
      this.bankNode.rotation.x = this._bank;
      this._bankChanged = false;
    }

    if (this._scaleChanged) {
      this.pose.scale.setScalar(this._scale);
      this._scaleChanged = false;
    }
  }
}
