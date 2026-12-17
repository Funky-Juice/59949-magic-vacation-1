import {Group, sRGBEncoding, TextureLoader} from 'three';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/rooms-scenes/objects/sonya.gltf`;
const SCREEN_TEXTURE_PATH = `img/module-6/textures/Sonya-s-screen-512x1024-2.jpg`;
// Между креслом и лыжами, над ковром.
const POSITION = [440, 120, 280];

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
  });
};

export default class Sonya extends Group {
  constructor() {
    super();

    this.name = `sonya`;
    this.position.set(POSITION[0], POSITION[1], POSITION[2]);

    loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `sonyaModel`;
      assignScreenTexture(model);
      this.add(model);
    });
  }
}
