import {Group} from 'three';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadShapes} from '../extrude/load-shapes';
import Extrude from './extrude';
import Lantern from './lantern';
import Pyramid from './pyramid';
import Room from './room';

// Черешок на нуле Extrude. Листья стоят на ковре слева от кактуса, пластиной от проёма.
const LEAVES = [
  {
    preset: `leafShort`,
    position: [100, 0, 460],
    rotation: [0, Math.PI / 2, 0.4],
    scale: 1.9,
  },
  {
    preset: `leafTall`,
    position: [80, 0, 450],
    rotation: [0.15, Math.PI / 2, -0.3],
    scale: 1.2,
  },
];

export default class RoomTwo extends Room {
  constructor() {
    super({
      wall: {reflection: `basic`, color: `Blue`},
      floor: {color: `BrightBlue`},
      staticScene: `scene2-static-output-1.gltf`,
    });

    this.name = `roomTwo`;
    this.addPyramid();
    this.addLantern();
    this.addLeaves();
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
    loadShapes().then((shapes) => {
      LEAVES.forEach((item) => {
        const preset = EXTRUDE_PRESETS[item.preset];
        const sway = new Group();
        const leaf = new Extrude(preset.name, preset, shapes);

        sway.name = item.preset;
        sway.position.set(item.position[0], item.position[1], item.position[2]);
        sway.scale.setScalar(item.scale);
        leaf.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
        sway.add(leaf);
        this.addObject(sway);
      });
    });
  }
}
