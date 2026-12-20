import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader';
import {applyGltfMaterials} from './materials';
import {setMeshShadows} from './shadows';

const LOADERS = {
  obj: OBJLoader,
  gltf: GLTFLoader,
};

const applyMaterial = (object, material) => {
  object.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
    }
  });
};

const loadModel = (type, path, material) => new Promise((resolve, reject) => {
  const Loader = LOADERS[type];

  if (!Loader) {
    reject(new Error(`Неизвестный тип модели: ${type}`));

    return;
  }

  new Loader().load(
      path,
      (asset) => {
        const object = type === `gltf` ? asset.scene : asset;

        if (!object) {
          reject(new Error(`Модель не загрузилась: ${path}`));

          return;
        }

        if (material) {
          applyMaterial(object, material);
        } else if (type === `gltf`) {
          applyGltfMaterials(object);
        }

        setMeshShadows(object);
        resolve(object);
      },
      null,
      () => {
        reject(new Error(`Модель не загрузилась: ${path}`));
      }
  );
});

export {loadModel};
