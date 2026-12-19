import {Group} from 'three';
import {easeInOutCubic} from '../easing';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/rooms-scenes/objects/compass.gltf`;
const DEGREE = Math.PI / 180;
// Постоянное колебание без огибающей. Края положе синуса.
const ARROW_PERIOD = 5000;
const ARROW_AMPLITUDE = 10 * DEGREE;

// Полуволна через кубический ease: у краёв положе синуса, середина круче.
const arrowAngle = (time) => {
  const half = ARROW_PERIOD / 2;
  const local = time % ARROW_PERIOD;
  const forward = local < half;
  const progress = easeInOutCubic((forward ? local : local - half) / half);
  const from = forward ? -ARROW_AMPLITUDE : ARROW_AMPLITUDE;
  const to = -from;

  return from + (to - from) * progress;
};

export default class Compass extends Group {
  constructor() {
    super();

    this.name = `compass`;
    this.arrow = null;
    this.arrowRest = null;
    // Узел Compas в glTF уже стоит на льдине справа от снеговика.
    this.ready = loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `compassModel`;
      this.arrow = model.getObjectByName(`ArrowCenter`);

      if (this.arrow) {
        this.arrowRest = this.arrow.quaternion.clone();
      }

      this.add(model);
    });
  }

  whenReady() {
    return this.ready;
  }

  updateIdle(time) {
    if (!this.arrow) {
      return;
    }

    // Корпус Compas стоит. Стрелка и Arrows крутятся вокруг покоя ArrowCenter.
    // Локальный Z — нормаль циферблата: мах остаётся в плоскости стрелки.
    this.arrow.quaternion.copy(this.arrowRest);
    this.arrow.rotateZ(arrowAngle(time));
  }
}
