import {applyGltfMaterials} from './materials';
import {getModelByPath, preloadAssets} from './assets';
import {setMeshShadows} from './shadows';

const applyMaterial = (object, material) => {
  object.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
    }
  });
};

const loadModel = (type, path, material) => preloadAssets().then(() => {
  const object = getModelByPath(path);

  if (material) {
    applyMaterial(object, material);
  } else if (type === `gltf`) {
    applyGltfMaterials(object);
  }

  setMeshShadows(object);

  return object;
});

export {loadModel};
