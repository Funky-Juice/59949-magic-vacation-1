import {Group} from 'three';
import {easeInOutSine} from './easing';

const QUARTER_TURN = Math.PI / 2;
const DEGREE = Math.PI / 180;

export const KEYHOLE_Z = 3270;
export const KEYHOLE_DISTANCE = 1405;
// Горизонтальная дистанция референса: 1750 + 505 * cos(15°) ≈ 2238.
const ROOM_DISTANCE = 2200;
// Та же дистанция, что в горизонтали: иначе комната мельчает и поля больше 10%.
const PORTRAIT_ROOM_DISTANCE = 2200;

const ROOM_LOOK_Y = 130;
const ROOM_TILT = 15 * DEGREE;
const PORTRAIT_LOOK_Y = -160;
const PORTRAIT_TILT = 20 * DEGREE;
// Плюс yaw: камера смотрит левее, угол комнаты уходит вправо, как в портретном макете.
const PORTRAIT_YAW = 5 * DEGREE;
const KEYHOLE_DROP = 250;

const roomHeight = (lookY, tilt, distance = ROOM_DISTANCE) => lookY + distance * Math.tan(tilt);

export const LANDSCAPE_RIG = {
  name: `cameraRig`,
  lookY: ROOM_LOOK_Y,
  tilt: ROOM_TILT,
  yaw: 0,
  roomDistance: ROOM_DISTANCE,
};

export const PORTRAIT_RIG = {
  name: `cameraRigPortrait`,
  lookY: PORTRAIT_LOOK_Y,
  tilt: PORTRAIT_TILT,
  yaw: PORTRAIT_YAW,
  roomDistance: PORTRAIT_ROOM_DISTANCE,
};

export const KEYHOLE_Y = roomHeight(ROOM_LOOK_Y, ROOM_TILT) - KEYHOLE_DROP;
export const KEYHOLE_DEPTH = KEYHOLE_Z + KEYHOLE_DISTANCE;
// Запас за пластиной и закрывающей плоскостью: камера уже прошла отверстие.
const INSIDE_DEPTH = KEYHOLE_Z - 160;
const KEYHOLE_FLIGHT_MS = 1500;
const ROOM_FLIGHT_MS = 1200;
const POSE_EPSILON = 0.001;
const PITCH_LIMIT = 4 * DEGREE;
const AROUND_LIMIT = 4 * DEGREE;
const PITCH_FOLLOW = 10;
const PITCH_EPSILON = 0.00001;
const PITCH_DEPTH_MIN = 1;

const followAngle = (current, target, dt) => {
  const delta = target - current;

  if (Math.abs(delta) <= PITCH_EPSILON) {
    return target;
  }

  const blend = dt > 0 ? 1 - Math.exp(-PITCH_FOLLOW * dt) : 0;
  const next = current + delta * blend;

  return Math.abs(target - next) <= PITCH_EPSILON ? target : next;
};

const mix = (from, to, progress) => from + (to - from) * progress;

const copyPose = (pose) => ({
  angle: pose.angle,
  depth: pose.depth,
  height: pose.height,
  tilt: pose.tilt,
  yaw: pose.yaw,
});

export const getKeyholePose = () => ({
  angle: 0,
  depth: KEYHOLE_DEPTH,
  height: KEYHOLE_Y,
  tilt: 0,
  yaw: 0,
});

const getInsidePose = () => ({
  angle: 0,
  depth: INSIDE_DEPTH,
  height: KEYHOLE_Y,
  tilt: 0,
  yaw: 0,
});

const poseDistance = (from, to) => Math.hypot(
    to.depth - from.depth,
    to.height - from.height,
    (to.angle - from.angle) * ROOM_DISTANCE
);

export default class CameraRig extends Group {
  constructor(config = LANDSCAPE_RIG) {
    super();

    this.name = config.name;
    this.lookY = config.lookY;
    this.roomTilt = config.tilt;
    this.roomYaw = config.yaw;
    this.roomDistance = config.roomDistance;
    this.rotationAxis = new Group();
    this.depthTrack = new Group();
    this.tiltAxis = new Group();
    this.aroundAxis = new Group();
    this.pitchAxis = new Group();
    this.cameraNull = new Group();

    this.rotationAxis.name = `rotationAxis`;
    this.depthTrack.name = `depthTrack`;
    this.tiltAxis.name = `tiltAxis`;
    this.aroundAxis.name = `aroundAxis`;
    this.pitchAxis.name = `pitchAxis`;
    this.cameraNull.name = `cameraNull`;

    this.add(this.rotationAxis);
    this.rotationAxis.add(this.depthTrack);
    this.depthTrack.add(this.tiltAxis);
    this.tiltAxis.add(this.aroundAxis);
    this.aroundAxis.add(this.pitchAxis);
    this.pitchAxis.add(this.cameraNull);

    this.pose = getKeyholePose();
    this.angleChanged = true;
    this.depthChanged = true;
    this.heightChanged = true;
    this.tiltChanged = true;
    this.yawChanged = true;
    this.pitchChanged = true;
    this.aroundChanged = true;
    this.pitchDepthChanged = true;
    this.flight = null;
    this.pitchAngle = 0;
    this.pitchTarget = 0;
    this.aroundAngle = 0;
    this.aroundTarget = 0;
    this.pitchDepth = KEYHOLE_DISTANCE;
    this.pitchStamp = null;
    this.invalidate();
  }

  get moving() {
    return this.flight !== null;
  }

  attachCamera(camera) {
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    this.cameraNull.add(camera);
  }

  attachLights(lights) {
    this.cameraNull.add(lights);
  }

  attachSuitcase(suitcase) {
    this.rotationAxis.add(suitcase);
  }

  getRoomPose(roomIndex) {
    return {
      angle: roomIndex * QUARTER_TURN,
      depth: this.roomDistance,
      height: roomHeight(this.lookY, this.roomTilt, this.roomDistance),
      tilt: this.roomTilt,
      yaw: this.roomYaw,
    };
  }

  setPose(pose) {
    this.applyPose(pose);
    this.invalidate();
  }

  cancelFlight() {
    this.flight = null;
  }

  copyLookFrom(other) {
    this.pitchAngle = other.pitchAngle;
    this.pitchTarget = other.pitchTarget;
    this.aroundAngle = other.aroundAngle;
    this.aroundTarget = other.aroundTarget;
    this.pitchStamp = other.pitchStamp;
    this.pitchChanged = true;
    this.aroundChanged = true;
    this.pitchDepthChanged = true;
  }

  flyToKeyhole(now) {
    const waypoints = [];

    if (this.pose.depth < KEYHOLE_Z) {
      waypoints.push(getInsidePose());
    }

    waypoints.push(getKeyholePose());
    this.startFlight(waypoints, KEYHOLE_FLIGHT_MS, now);
  }

  flyToRoom(roomIndex, now) {
    const waypoints = [];

    if (this.pose.depth > KEYHOLE_Z) {
      waypoints.push(getInsidePose());
    }

    waypoints.push(this.getRoomPose(roomIndex));
    this.startFlight(waypoints, KEYHOLE_FLIGHT_MS, now);
  }

  orbitToRoom(roomIndex, now) {
    this.startFlight(
        [this.getRoomPose(roomIndex)],
        ROOM_FLIGHT_MS,
        now
    );
  }

  snapRoomPose(roomIndex) {
    if (this.flight) {
      this.flight.points[this.flight.points.length - 1] = this.getRoomPose(roomIndex);
      return;
    }

    this.setPose(this.getRoomPose(roomIndex));
  }

  setLookFromCursor(clientX, clientY, viewportWidth, viewportHeight) {
    if (viewportHeight) {
      this.pitchTarget = ((viewportHeight / 2 - clientY) / viewportHeight) * 2 * PITCH_LIMIT;
    }

    if (viewportWidth) {
      this.aroundTarget = ((clientX - viewportWidth / 2) / viewportWidth) * 2 * AROUND_LIMIT;
    }
  }

  resetPitchClock() {
    this.pitchStamp = null;
  }

  getPitchFade() {
    if (this.pose.depth < KEYHOLE_Z) {
      return 1;
    }

    const fade = (this.pose.depth - KEYHOLE_Z) / KEYHOLE_DISTANCE;

    return Math.min(Math.max(fade, 0), 1);
  }

  getPitchDepth() {
    if (this.pose.depth >= KEYHOLE_Z) {
      return Math.max(
          Math.hypot(this.pose.height - KEYHOLE_Y, this.pose.depth - KEYHOLE_Z),
          PITCH_DEPTH_MIN
      );
    }

    return Math.max(
        Math.hypot(this.pose.depth, this.pose.height - this.lookY),
        PITCH_DEPTH_MIN
    );
  }

  getAroundTarget() {
    if (this.pose.depth < KEYHOLE_Z) {
      return 0;
    }

    return this.aroundTarget * this.getPitchFade();
  }

  updateLook(now) {
    const nextDepth = this.getPitchDepth();

    if (nextDepth !== this.pitchDepth) {
      this.pitchDepth = nextDepth;
      this.pitchDepthChanged = true;
    }

    const fade = this.getPitchFade();
    const pitchTarget = this.pitchTarget * fade;
    const aroundTarget = this.getAroundTarget();
    let dt = 0;

    if (this.pitchStamp !== null) {
      dt = Math.max(now - this.pitchStamp, 0) / 1000;
    }

    this.pitchStamp = now;

    const nextPitch = followAngle(this.pitchAngle, pitchTarget, dt);
    const nextAround = followAngle(this.aroundAngle, aroundTarget, dt);

    if (nextPitch !== this.pitchAngle) {
      this.pitchAngle = nextPitch;
      this.pitchChanged = true;
    }

    if (nextAround !== this.aroundAngle) {
      this.aroundAngle = nextAround;
      this.aroundChanged = true;
    }

    if (this.pitchChanged || this.aroundChanged || this.pitchDepthChanged) {
      this.invalidate();
    }

    return Math.abs(pitchTarget - this.pitchAngle) > PITCH_EPSILON ||
      Math.abs(aroundTarget - this.aroundAngle) > PITCH_EPSILON;
  }

  startFlight(waypoints, duration, now) {
    const points = [copyPose(this.pose)].concat(waypoints.map(copyPose));
    const lengths = [];
    let total = 0;

    points.forEach((point, index) => {
      if (index === 0) {
        return;
      }

      const length = poseDistance(points[index - 1], point);

      lengths.push(length);
      total += length;
    });

    if (total < POSE_EPSILON) {
      this.flight = null;
      this.setPose(points[points.length - 1]);
      return;
    }

    this.flight = {
      startedAt: now,
      duration,
      points,
      lengths,
      total,
    };
  }

  update(now) {
    if (!this.flight) {
      return false;
    }

    const elapsed = now - this.flight.startedAt;
    const raw = Math.min(Math.max(elapsed / this.flight.duration, 0), 1);
    const eased = easeInOutSine(raw);

    this.applyPose(this.sampleFlight(eased));
    this.invalidate();

    if (raw >= 1) {
      this.applyPose(this.flight.points[this.flight.points.length - 1]);
      this.invalidate();
      this.flight = null;
    }

    return this.flight !== null;
  }

  sampleFlight(progress) {
    const {points, lengths, total} = this.flight;
    let remaining = progress * total;
    let sampled = copyPose(points[points.length - 1]);

    lengths.some((length, index) => {
      if (remaining > length && index < lengths.length - 1) {
        remaining -= length;
        return false;
      }

      const local = length < POSE_EPSILON ? 1 : Math.min(remaining / length, 1);
      const from = points[index];
      const to = points[index + 1];

      sampled = {
        angle: mix(from.angle, to.angle, local),
        depth: mix(from.depth, to.depth, local),
        height: mix(from.height, to.height, local),
        tilt: mix(from.tilt, to.tilt, local),
        yaw: mix(from.yaw, to.yaw, local),
      };

      return true;
    });

    return sampled;
  }

  applyPose(pose) {
    if (this.pose.angle !== pose.angle) {
      this.pose.angle = pose.angle;
      this.angleChanged = true;
    }

    if (this.pose.depth !== pose.depth) {
      this.pose.depth = pose.depth;
      this.depthChanged = true;
    }

    if (this.pose.height !== pose.height) {
      this.pose.height = pose.height;
      this.heightChanged = true;
    }

    if (this.pose.tilt !== pose.tilt) {
      this.pose.tilt = pose.tilt;
      this.tiltChanged = true;
    }

    if (this.pose.yaw !== pose.yaw) {
      this.pose.yaw = pose.yaw;
      this.yawChanged = true;
    }
  }

  invalidate() {
    if (this.angleChanged) {
      this.rotationAxis.rotation.y = this.pose.angle;
      this.angleChanged = false;
    }

    if (this.depthChanged || this.heightChanged) {
      this.depthTrack.position.z = this.pose.depth;
      this.depthTrack.position.y = this.pose.height;
      this.depthChanged = false;
      this.heightChanged = false;
    }

    if (this.tiltChanged) {
      // Минус: камера смотрит вниз, взгляд остаётся на оси стыковки комнат.
      this.tiltAxis.rotation.x = -this.pose.tilt;
      this.tiltChanged = false;
    }

    if (this.yawChanged) {
      this.cameraNull.rotation.y = this.pose.yaw;
      this.yawChanged = false;
    }

    if (this.pitchChanged || this.aroundChanged || this.pitchDepthChanged) {
      // Камера смотрит в −Z: точка вращения ближе к нулю, cameraNull сдвинут назад.
      this.aroundAxis.position.z = -this.pitchDepth;
      this.cameraNull.position.z = this.pitchDepth;
      // Плюс: курсор вправо уводит камеру вправо вокруг точки взгляда.
      this.aroundAxis.rotation.y = this.aroundAngle;
      // Минус: курсор вверх поднимает камеру, взгляд остаётся в точке вращения.
      this.pitchAxis.rotation.x = -this.pitchAngle;
      this.pitchChanged = false;
      this.aroundChanged = false;
      this.pitchDepthChanged = false;
    }
  }
}
