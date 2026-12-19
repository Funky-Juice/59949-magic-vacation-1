import {Group} from 'three';
import {easeInOutSine} from './easing';

const QUARTER_TURN = Math.PI / 2;
const DEGREE = Math.PI / 180;

export const KEYHOLE_Z = 3270;
const KEYHOLE_DISTANCE = 1405;
// Горизонтальная дистанция референса: 1750 + 505 * cos(15°) ≈ 2238.
const ROOM_DISTANCE = 2200;

const ROOM_LOOK_Y = 130;
const ROOM_TILT = 15 * DEGREE;
const PORTRAIT_LOOK_Y = -160;
const PORTRAIT_TILT = 20 * DEGREE;
const KEYHOLE_DROP = 250;

const roomTilt = (isPortrait) => (isPortrait ? PORTRAIT_TILT : ROOM_TILT);

const roomHeight = (isPortrait) => {
  const lookY = isPortrait ? PORTRAIT_LOOK_Y : ROOM_LOOK_Y;

  return lookY + ROOM_DISTANCE * Math.tan(roomTilt(isPortrait));
};

export const KEYHOLE_Y = roomHeight(false) - KEYHOLE_DROP;
export const KEYHOLE_DEPTH = KEYHOLE_Z + KEYHOLE_DISTANCE;
// Запас за пластиной и закрывающей плоскостью: камера уже прошла отверстие.
const INSIDE_DEPTH = KEYHOLE_Z - 160;
const KEYHOLE_FLIGHT_MS = 1500;
const ROOM_FLIGHT_MS = 1200;
const POSE_EPSILON = 0.001;

const mix = (from, to, progress) => from + (to - from) * progress;

const copyPose = (pose) => ({
  angle: pose.angle,
  depth: pose.depth,
  height: pose.height,
  tilt: pose.tilt,
});

export const getKeyholePose = () => ({
  angle: 0,
  depth: KEYHOLE_DEPTH,
  height: KEYHOLE_Y,
  tilt: 0,
});

export const getRoomPose = (roomIndex, isPortrait) => ({
  angle: roomIndex * QUARTER_TURN,
  depth: ROOM_DISTANCE,
  height: roomHeight(isPortrait),
  tilt: roomTilt(isPortrait),
});

const getInsidePose = () => ({
  angle: 0,
  depth: INSIDE_DEPTH,
  height: KEYHOLE_Y,
  tilt: 0,
});

const poseDistance = (from, to) => Math.hypot(
    to.depth - from.depth,
    to.height - from.height,
    (to.angle - from.angle) * ROOM_DISTANCE
);

export default class CameraRig extends Group {
  constructor() {
    super();

    this.name = `cameraRig`;
    this.rotationAxis = new Group();
    this.depthTrack = new Group();
    this.tiltAxis = new Group();
    this.cameraNull = new Group();

    this.rotationAxis.name = `rotationAxis`;
    this.depthTrack.name = `depthTrack`;
    this.tiltAxis.name = `tiltAxis`;
    this.cameraNull.name = `cameraNull`;

    this.add(this.rotationAxis);
    this.rotationAxis.add(this.depthTrack);
    this.depthTrack.add(this.tiltAxis);
    this.tiltAxis.add(this.cameraNull);

    this.pose = getKeyholePose();
    this.angleChanged = true;
    this.depthChanged = true;
    this.heightChanged = true;
    this.tiltChanged = true;
    this.flight = null;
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

  setPose(pose) {
    this.applyPose(pose);
    this.invalidate();
  }

  flyToKeyhole(now) {
    const waypoints = [];

    if (this.pose.depth < KEYHOLE_Z) {
      waypoints.push(getInsidePose());
    }

    waypoints.push(getKeyholePose());
    this.startFlight(waypoints, KEYHOLE_FLIGHT_MS, now);
  }

  flyToRoom(roomIndex, isPortrait, now) {
    const waypoints = [];

    if (this.pose.depth > KEYHOLE_Z) {
      waypoints.push(getInsidePose());
    }

    waypoints.push(getRoomPose(roomIndex, isPortrait));
    this.startFlight(waypoints, KEYHOLE_FLIGHT_MS, now);
  }

  orbitToRoom(roomIndex, isPortrait, now) {
    this.startFlight(
        [getRoomPose(roomIndex, isPortrait)],
        ROOM_FLIGHT_MS,
        now
    );
  }

  snapRoomPose(roomIndex, isPortrait) {
    if (this.flight) {
      this.flight.points[this.flight.points.length - 1] = getRoomPose(
          roomIndex,
          isPortrait
      );
      return;
    }

    this.setPose(getRoomPose(roomIndex, isPortrait));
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
  }
}
