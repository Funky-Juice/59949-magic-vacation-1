import {Group} from 'three';
import {easeOutCubic} from '../easing';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadShapes} from '../extrude/load-shapes';
import Extrude from './extrude';
import Lantern from './lantern';
import Pyramid from './pyramid';
import Room from './room';

const DEGREE = Math.PI / 180;
// Короткий толчок до вершины. Дальше затухающий синус стартует с той же вершины.
const GUST_DURATION = 420;
// Колебание живёт несколько периодов, пока огибающая не спадёт.
const SWAY_MIN = 3200;
const PAUSE_DURATION = 1800;
// 1/мс. За SWAY_MIN огибающая падает примерно до 0.1.
const DECAY = 0.00072;
// Первый показ комнаты 2. Большой лист, затем малый. Повтор главы часы не сбрасывает.
const TALL_DELAY = 500;
const SHORT_DELAY = TALL_DELAY + 300;
const GUST_PHASE = Math.PI / 2;

// Черешок на нуле Extrude. Листья стоят на ковре слева от кактуса, пластиной от проёма.
// Периоды разные. Старт большого и малого разведён задержкой, не фазой внутри цикла.
const LEAVES = [
  {
    preset: `leafShort`,
    position: [100, 0, 460],
    rotation: [0, Math.PI / 2, 0.4],
    scale: 1.9,
    amplitude: 11 * DEGREE,
    period: 1500,
    delay: SHORT_DELAY,
  },
  {
    preset: `leafTall`,
    position: [80, 0, 450],
    rotation: [0.15, Math.PI / 2, -0.3],
    scale: 1.2,
    amplitude: 14 * DEGREE,
    period: 2100,
    delay: TALL_DELAY,
  },
];

// Ближайший ноль синуса после SWAY_MIN: пауза начинается из покоя.
const swayDuration = (period) => {
  const omega = (Math.PI * 2) / period;
  const turns = Math.ceil((omega * SWAY_MIN + GUST_PHASE) / Math.PI);

  return (turns * Math.PI - GUST_PHASE) / omega;
};

const leafAngle = (time, leaf) => {
  if (time < leaf.delay) {
    return 0;
  }

  const cycle = GUST_DURATION + leaf.swayDuration + PAUSE_DURATION;
  const local = (time - leaf.delay) % cycle;

  if (local < GUST_DURATION) {
    return leaf.amplitude * easeOutCubic(local / GUST_DURATION);
  }

  const elapsed = local - GUST_DURATION;

  if (elapsed >= leaf.swayDuration) {
    return 0;
  }

  const omega = (Math.PI * 2) / leaf.period;

  // Порыв сажает лист на вершину. sin(ωt + π/2) продолжает её без скачка.
  return leaf.amplitude * Math.exp(-DECAY * elapsed) * Math.sin(omega * elapsed + GUST_PHASE);
};

export default class RoomTwo extends Room {
  constructor() {
    super({
      wall: {reflection: `basic`, color: `Blue`},
      floor: {color: `BrightBlue`},
      staticScene: `scene2-static-output-1.gltf`,
    });

    this.name = `roomTwo`;
    this.leafHinges = [];
    this.shown = false;
    this.shownAt = null;
    this.addPyramid();
    this.addLantern();
    this.leavesReady = this.addLeaves();
  }

  whenReady() {
    return Promise.all([
      super.whenReady(),
      this.leavesReady,
    ]);
  }

  markShown() {
    this.shown = true;
  }

  updateIdle(time) {
    if (!this.shown) {
      return;
    }

    if (this.shownAt === null) {
      this.shownAt = time;
    }

    if (this.leafHinges.length === 0) {
      return;
    }

    const elapsed = time - this.shownAt;

    this.leafHinges.forEach((leaf) => {
      leaf.hinge.rotation.z = leafAngle(elapsed, leaf);
    });
  }

  addPyramid() {
    const pyramid = new Pyramid();

    pyramid.position.set(190, 0, 230);
    this.addObject(pyramid);
  }

  addLantern() {
    const lantern = new Lantern();

    lantern.position.set(640, 0, 110);
    lantern.rotation.y = -0.3;
    this.addObject(lantern);
  }

  placeStatic(object) {
    object.traverse((child) => {
      if (child.name !== `RoofPart4` || child.position.y <= 400) {
        return;
      }

      // Левый скат высокой башни. Локальный X +22 выносит кромку поверх стены.
      child.position.x += 22;
    });
  }

  addLeaves() {
    return loadShapes().then((shapes) => {
      LEAVES.forEach((item) => {
        const preset = EXTRUDE_PRESETS[item.preset];
        const sway = new Group();
        const pose = new Group();
        const hinge = new Group();
        const leaf = new Extrude(preset.name, preset, shapes);

        sway.name = item.preset;
        sway.position.set(item.position[0], item.position[1], item.position[2]);
        sway.scale.setScalar(item.scale);
        pose.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
        // Ось шарнира — локальный Z пластины: мах в плоскости листа, от черешка.
        hinge.name = `${item.preset}Hinge`;
        hinge.add(leaf);
        pose.add(hinge);
        sway.add(pose);
        this.leafHinges.push({
          hinge,
          amplitude: item.amplitude,
          period: item.period,
          delay: item.delay,
          swayDuration: swayDuration(item.period),
        });
        this.addObject(sway);
      });
    });
  }
}
