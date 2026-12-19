import {Group} from 'three';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadShapes} from '../extrude/load-shapes';
import Extrude from './extrude';
import {createCarpet} from './lathe-sector';
import Room from './room';
import Saturn from './saturn';
import Sonya from './sonya';

const FLOWER_COLOR = `ShadowedAdditionalPurple`;
const DARK_SATURN = {
  planet: `ShadowedDominantRed`,
  ring: `ShadowedBrightPurple`,
  rope: `MetalGrey`,
};
const HANGER_POSITION = [318, 1500, 212];
const ROPE_LENGTH = 1000;

export default class RoomFour extends Room {
  constructor() {
    super({
      wall: {reflection: `basic`, color: `ShadowedPurple`},
      floor: {color: `ShadowedDarkPurple`},
      staticScene: `scene4-static-output-1.gltf`,
    });

    this.name = `roomFour`;
    this.addCarpet();
    this.addChandelier();
    this.flowerReady = this.addFlower();
    this.addSonya();
  }

  whenReady() {
    return Promise.all([
      super.whenReady(),
      this.sonya.whenReady(),
      this.flowerReady,
    ]);
  }

  addSonya() {
    this.sonya = new Sonya();
    this.addObject(this.sonya);
  }

  updateIdle(time) {
    if (!this.sonya) {
      return;
    }

    this.sonya.updateIdle(time);
  }

  addCarpet() {
    this.addObject(createCarpet({
      light: `ShadowedLightPurple`,
      dark: `ShadowedAdditionalPurple`,
    }));
  }

  addChandelier() {
    const hanger = new Group();
    const saturn = new Saturn(DARK_SATURN);

    hanger.name = `chandelier`;
    hanger.position.set(HANGER_POSITION[0], HANGER_POSITION[1], HANGER_POSITION[2]);
    saturn.position.y = -ROPE_LENGTH;
    saturn.rotation.y = -Math.PI / 2;
    hanger.add(saturn);
    this.addObject(hanger);
  }

  addFlower() {
    return loadShapes().then((shapes) => {
      const flower = new Extrude(`flower`, {
        ...EXTRUDE_PRESETS.flower,
        reflection: `soft`,
        color: FLOWER_COLOR,
      }, shapes);

      flower.position.set(60, 0, 250);
      flower.rotation.y = Math.PI / 2;
      this.addObject(flower);
    });
  }
}
