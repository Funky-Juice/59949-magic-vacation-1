import {Group} from 'three';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {loadShapes} from '../extrude/load-shapes';
import Dog from './dog';
import Extrude from './extrude';
import {createCarpet} from './lathe-sector';
import Room from './room';
import Saturn from './saturn';

const FLOWER_COLOR = `ShadowedLightPurple`;
// Верх каната. Планета висит на 1000 ниже — там ось будущего покачивания.
const HANGER_POSITION = [318, 1500, 212];
const ROPE_LENGTH = 1000;

export default class RoomOne extends Room {
  constructor() {
    super({
      wall: {reflection: `soft`, color: `Purple`},
      floor: {color: `DarkPurple`},
      staticScene: `scene1-static-output-1.gltf`,
    });

    this.name = `roomOne`;
    this.addCarpet();
    this.addChandelier();
    this.addFlower();
    this.addDog();
  }

  addDog() {
    this.addObject(new Dog());
  }

  addCarpet() {
    this.addObject(createCarpet({
      light: `LightPurple`,
      dark: `AdditionalPurple`,
    }));
  }

  addChandelier() {
    const hanger = new Group();
    const saturn = new Saturn();

    hanger.name = `chandelier`;
    hanger.position.set(HANGER_POSITION[0], HANGER_POSITION[1], HANGER_POSITION[2]);
    saturn.position.y = -ROPE_LENGTH;
    saturn.rotation.y = -Math.PI / 2;
    hanger.add(saturn);
    this.addObject(hanger);
  }

  addFlower() {
    loadShapes().then((shapes) => {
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
