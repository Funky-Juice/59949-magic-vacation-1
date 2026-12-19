import {Group} from 'three';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadShapes} from '../extrude/load-shapes';
import Dog from './dog';
import Extrude from './extrude';
import {createCarpet} from './lathe-sector';
import Room from './room';
import Saturn from './saturn';

const FLOWER_COLOR = `ShadowedLightPurple`;
// Верх каната. Планета висит на 1000 ниже — ось маха.
const HANGER_POSITION = [318, 1500, 212];
const ROPE_LENGTH = 1000;
const DEGREE = Math.PI / 180;
// Один угол плоскости. π/4 выводит ось маха на камеру, когда проём комнаты 1 смотрит в неё.
const PLANE_ANGLE = Math.PI / 4;
// Синус без затухания. Несколько градусов на канате 1000 уже сдвигают планету.
const SWING_PERIOD = 3600;
const SWING_AMPLITUDE = 5 * DEGREE;
// Первый мах хвоста — после касания пола, не после сжатия чемодана.
const TAIL_DELAY = 200;

export default class RoomOne extends Room {
  constructor() {
    super({
      wall: {reflection: `soft`, color: `Purple`},
      floor: {color: `DarkPurple`},
      staticScene: `scene1-static-output-1.gltf`,
    });

    this.name = `roomOne`;
    this.tailStart = null;
    this.suitcase = null;
    this.addCarpet();
    this.addChandelier();
    this.flowerReady = this.addFlower();
    this.addDog();
  }

  whenReady() {
    return Promise.all([
      super.whenReady(),
      this.dog.whenReady(),
      this.flowerReady,
    ]);
  }

  addDog() {
    this.dog = new Dog();
    this.addObject(this.dog);
  }

  bindSuitcase(suitcase) {
    this.suitcase = suitcase;
  }

  updateIdle(time) {
    this.updateTail(time);

    if (!this.swing || !this.saturn) {
      return;
    }

    const phase = (time / SWING_PERIOD) * Math.PI * 2;

    this.swing.rotation.z = SWING_AMPLITUDE * Math.sin(phase);
    this.saturn.updateIdle(time, SWING_PERIOD);
  }

  updateTail(time) {
    if (!this.dog) {
      return;
    }

    const suitcase = this.suitcase;

    if (!suitcase || !suitcase.hasTouchedFloor()) {
      this.dog.updateIdle(null);
      return;
    }

    // 200 мс только у первого касания. Если падение уже не играется, хвост не ждёт снова.
    if (this.tailStart === null) {
      this.tailStart = time + (suitcase.appearDone ? 0 : TAIL_DELAY);
    }

    this.dog.updateIdle(time < this.tailStart ? null : time - this.tailStart);
  }

  addCarpet() {
    this.addObject(createCarpet({
      light: `LightPurple`,
      dark: `AdditionalPurple`,
    }));
  }

  addChandelier() {
    const hanger = new Group();
    const plane = new Group();
    const swing = new Group();
    const saturn = new Saturn();

    hanger.name = `chandelier`;
    hanger.position.set(HANGER_POSITION[0], HANGER_POSITION[1], HANGER_POSITION[2]);
    plane.name = `chandelierPlane`;
    plane.rotation.y = PLANE_ANGLE;
    swing.name = `chandelierSwing`;
    saturn.position.y = -ROPE_LENGTH;
    saturn.rotation.y = -Math.PI / 2;
    swing.add(saturn);
    plane.add(swing);
    hanger.add(plane);
    this.swing = swing;
    this.saturn = saturn;
    this.addObject(hanger);
  }

  addFlower() {
    return loadShapes().then((shapes) => {
      const flower = new Extrude(`flower`, {
        ...EXTRUDE_PRESETS.flower,
        reflection: `soft`,
        color: FLOWER_COLOR,
      }, shapes);

      // Горшок уже на нуле группы. Пластина смотрит в противоположную сторону по X.
      flower.position.set(60, 0, 250);
      flower.rotation.y = Math.PI / 2;
      this.addObject(flower);
    });
  }
}
