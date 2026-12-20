import {Group, sRGBEncoding, TextureLoader} from 'three';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/rooms-scenes/objects/sonya.gltf`;
const SCREEN_TEXTURE_PATH = `img/module-6/textures/Sonya-s-screen-512x1024-2.jpg`;
// Между креслом и лыжами, над ковром.
const POSITION = [440, 120, 280];
const DEGREE = Math.PI / 180;
// Парение от текущей высоты. Руки — тот же период, фаза позже тела.
const FLOAT_PERIOD = 3600;
const FLOAT_AMPLITUDE = 10;
const HAND_AMPLITUDE = 8 * DEGREE;
const HAND_PHASE = 1.2;

const collectBareScreenMaterials = (object) => {
  const materials = [];

  object.traverse((child) => {
    if (!child.isMesh || child.name !== `Screen`) {
      return;
    }

    const childMaterials = Array.isArray(child.material) ? child.material : [child.material];

    childMaterials.forEach((material) => {
      if (material && !material.map) {
        materials.push(material);
      }
    });
  });

  return materials;
};

const assignScreenTexture = (object) => {
  const materials = collectBareScreenMaterials(object);

  if (materials.length === 0) {
    return;
  }

  const texture = new TextureLoader().load(SCREEN_TEXTURE_PATH);

  texture.encoding = sRGBEncoding;
  texture.flipY = false;

  materials.forEach((material) => {
    material.map = texture;
    material.needsUpdate = true;

    if (material.userData.gltfSource) {
      material.userData.gltfSource.map = texture;
      material.userData.gltfSource.needsUpdate = true;
    }
  });
};

export default class Sonya extends Group {
  constructor() {
    super();

    this.name = `sonya`;
    this.position.set(POSITION[0], POSITION[1], POSITION[2]);
    this.rightHand = null;
    this.leftHand = null;
    this.rightHandRest = null;
    this.leftHandRest = null;
    this.ready = loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `sonyaModel`;
      assignScreenTexture(model);
      this.rightHand = model.getObjectByName(`RightHand`);
      this.leftHand = model.getObjectByName(`LeftHand`);

      if (this.rightHand) {
        this.rightHandRest = this.rightHand.quaternion.clone();
      }

      if (this.leftHand) {
        this.leftHandRest = this.leftHand.quaternion.clone();
      }

      this.add(model);
    });
  }

  whenReady() {
    return this.ready;
  }

  updateIdle(time) {
    if (!this.rightHand || !this.leftHand) {
      return;
    }

    const phase = (time / FLOAT_PERIOD) * Math.PI * 2;

    this.position.y = POSITION[1] + FLOAT_AMPLITUDE * Math.sin(phase);

    // Знаки противоположные: зеркальные оси рук дают общий замах вперёд-назад.
    // Локальный Z качает предплечье поперёк его длины, без закручивания кисти.
    const swing = HAND_AMPLITUDE * Math.sin(phase - HAND_PHASE);

    this.rightHand.quaternion.copy(this.rightHandRest);
    this.rightHand.rotateZ(swing);
    this.leftHand.quaternion.copy(this.leftHandRest);
    this.leftHand.rotateZ(-swing);
  }
}
