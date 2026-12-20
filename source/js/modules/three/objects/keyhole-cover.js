import {DoubleSide, Mesh, PlaneGeometry} from 'three';
import {KEYHOLE_Y, KEYHOLE_Z} from '../camera-rig';
import {EXTRUDE_PRESETS} from '../extrude/presets';
import {createMaterial} from '../materials';

// Дальше задней грани пластины: ближе плоскость сливается со скважиной.
const COVER_GAP = 24;
const keyholePlate = EXTRUDE_PRESETS.keyhole;

export const COVER_Z = KEYHOLE_Z - (
  keyholePlate.depth + keyholePlate.bevelThickness * 2 + COVER_GAP
);

export default class KeyholeCover extends Mesh {
  constructor() {
    const material = createMaterial(`basic`, `Purple`, {
      side: DoubleSide,
    });

    super(new PlaneGeometry(1, 1), material);

    this.name = `keyholeCover`;
    this.position.set(0, KEYHOLE_Y, COVER_Z);
    this.opacityValue = 1;
    this.restoreAppearance();
  }

  restoreAppearance() {
    // Плоскость смотрит в камеру, и блик Basic заливает всё отверстие белым.
    if (this.material.specular) {
      this.material.specular.setHex(0x000000);
    }

    const opacity = this.opacityValue;

    this.opacityValue = -1;
    this.setOpacity(opacity);
  }

  setSize(width, height) {
    this.geometry.dispose();
    this.geometry = new PlaneGeometry(width, height);
  }

  setOpacity(opacity) {
    const next = Math.min(Math.max(opacity, 0), 1);

    if (next === this.opacityValue) {
      return;
    }

    this.opacityValue = next;
    this.visible = next > 0;
    this.material.opacity = next;

    const fading = next < 1;

    if (this.material.transparent !== fading) {
      this.material.transparent = fading;
      this.material.depthWrite = !fading;
      this.material.needsUpdate = true;
    }
  }
}
