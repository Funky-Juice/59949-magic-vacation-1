import {Box3, Group} from 'three';
import {easeInOutCubic} from '../easing';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/rooms-scenes/objects/dog.gltf`;
// Перед сундуком, мордой к левому проёму.
const POSITION = [480, 0, 420];
const YAW = 1.1;
const DEGREE = Math.PI / 180;
// Ось графика 6.49 размечена в кадрах. Кадр — 1/30 с.
const FRAME_MS = 1000 / 30;

// Две серии с графика. Угол — вершина отрезка в градусах, кадры — его длина.
// Первая: замах, сильный мах, пять почти равных, длинный возврат в ноль.
// Вторая: другой счёт махов и один короткий, который не доходит до плюса.
const TAIL_SERIES = [
  [
    {angle: -22, frames: 5},
    {angle: 24, frames: 9},
    {angle: -25, frames: 4},
    {angle: 21, frames: 6},
    {angle: -25, frames: 5},
    {angle: 21, frames: 5},
    {angle: -25, frames: 7},
    {angle: 0, frames: 7},
  ],
  [
    {angle: -22, frames: 29},
    {angle: 24, frames: 9},
    {angle: -25, frames: 5},
    {angle: 21, frames: 5},
    {angle: -25, frames: 5},
    {angle: 21, frames: 6},
    {angle: -25, frames: 5},
    {angle: -3, frames: 6},
    {angle: -25, frames: 5},
    {angle: 21, frames: 5},
    {angle: -25, frames: 5},
    {angle: 21, frames: 5},
    {angle: -25, frames: 6},
    {angle: 0, frames: 7},
  ],
];

const buildTailCycle = (series) => {
  const segments = [];
  let start = 0;

  series.forEach((swings) => {
    let from = 0;

    swings.forEach((swing) => {
      const duration = swing.frames * FRAME_MS;

      segments.push({
        from,
        to: swing.angle,
        start,
        duration,
      });
      start += duration;
      from = swing.angle;
    });
  });

  return {
    segments,
    duration: start,
  };
};

const TAIL_CYCLE = buildTailCycle(TAIL_SERIES);

const tailAngle = (time) => {
  const local = time % TAIL_CYCLE.duration;
  const segment = TAIL_CYCLE.segments.find((item) => local < item.start + item.duration)
    || TAIL_CYCLE.segments[TAIL_CYCLE.segments.length - 1];
  const progress = easeInOutCubic((local - segment.start) / segment.duration);

  return (segment.from + (segment.to - segment.from) * progress) * DEGREE;
};

const restOnFloor = (model) => {
  const box = new Box3().setFromObject(model);

  model.position.y = -box.min.y;
};

export default class Dog extends Group {
  constructor() {
    super();

    this.name = `dog`;
    this.position.set(POSITION[0], POSITION[1], POSITION[2]);
    this.rotation.y = YAW;
    this.tail = null;
    this.tailRest = null;
    this.ready = loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `dogModel`;
      restOnFloor(model);
      this.tail = model.getObjectByName(`Tail`);

      if (this.tail) {
        this.tailRest = this.tail.quaternion.clone();
      }

      this.add(model);
    });
  }

  whenReady() {
    return this.ready;
  }

  updateIdle(time) {
    if (!this.tail) {
      return;
    }

    // Угол серии прибавляется к позе. Локальный X — мах вбок, поперёк корпуса.
    this.tail.quaternion.copy(this.tailRest);

    if (time === null) {
      return;
    }

    this.tail.rotateX(tailAngle(time));
  }
}
