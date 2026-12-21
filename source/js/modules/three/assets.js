import {
  LoadingManager,
  sRGBEncoding,
  TextureLoader,
} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader';

const MODEL_ITEMS = {
  airplane: {type: `obj`, path: `3d/module-6/scene-0-objects/airplane.obj`},
  suitcase: {type: `gltf`, path: `3d/module-6/scene-0-objects/suitcase.gltf`},
  watermelon: {type: `gltf`, path: `3d/module-6/scene-0-objects/watermelon.gltf`},
  wall: {type: `obj`, path: `3d/module-6/rooms-scenes/common/WallCornerUnit.obj`},
  scene1: {type: `gltf`, path: `3d/module-6/rooms-scenes/scenesStatic/scene1-static-output-1.gltf`},
  scene2: {type: `gltf`, path: `3d/module-6/rooms-scenes/scenesStatic/scene2-static-output-1.gltf`},
  scene3: {type: `gltf`, path: `3d/module-6/rooms-scenes/scenesStatic/scene3-static-output-1.gltf`},
  scene4: {type: `gltf`, path: `3d/module-6/rooms-scenes/scenesStatic/scene4-static-output-1.gltf`},
  dog: {type: `gltf`, path: `3d/module-6/rooms-scenes/objects/dog.gltf`},
  compass: {type: `gltf`, path: `3d/module-6/rooms-scenes/objects/compass.gltf`},
  sonya: {type: `gltf`, path: `3d/module-6/rooms-scenes/objects/sonya.gltf`},
};

const TEXTURE_ITEMS = {
  map: {
    path: `img/module-6/textures/map-texture-1024x512.jpg`,
    encoding: sRGBEncoding,
    flipY: false,
  },
  sonyaScreen: {
    path: `img/module-6/textures/Sonya-s-screen-512x1024-2.jpg`,
    encoding: sRGBEncoding,
    flipY: false,
  },
  matcapSoft: {
    path: `img/module-7/matcaps/Soft-Mat.png`,
    encoding: sRGBEncoding,
  },
  matcapBasic: {
    path: `img/module-7/matcaps/Basic-Mat.png`,
    encoding: sRGBEncoding,
  },
  matcapStrong: {
    path: `img/module-7/matcaps/Strong-Mat-SnowColor.png`,
    encoding: sRGBEncoding,
  },
  scene0: {path: `img/module-5/scenes-textures/scene-0.png`},
  scene1: {path: `img/module-5/scenes-textures/scene-1.png`},
  scene2: {path: `img/module-5/scenes-textures/scene-2.png`},
  scene3: {path: `img/module-5/scenes-textures/scene-3.png`},
  scene4: {path: `img/module-5/scenes-textures/scene-4.png`},
};

const SVG_NAMES = [
  `flamingo`,
  `snowflake`,
  `question`,
  `leaf`,
  `keyhole`,
  `flower`,
];

const KEPT_MODELS = [`suitcase`, `wall`];

const manager = new LoadingManager();
const models = {};
const textures = {};
const svgData = {};
const modelNamesByPath = {};

Object.keys(MODEL_ITEMS).forEach((name) => {
  modelNamesByPath[MODEL_ITEMS[name].path] = name;
});

let preloadPromise = null;
let assetsReady = false;

const cloneMaterial = (material) => {
  if (!material) {
    return material;
  }

  const cloned = material.clone();

  cloned.userData = {...material.userData};

  if (material.userData.factory) {
    cloned.userData.factory = {
      ...material.userData.factory,
      parameters: material.userData.factory.parameters
        ? {...material.userData.factory.parameters}
        : material.userData.factory.parameters,
    };
  }

  if (material.userData.gltfSource) {
    cloned.userData.gltfSource = cloneMaterial(material.userData.gltfSource);
  }

  return cloned;
};

const cloneMeshMaterials = (object) => {
  object.traverse((child) => {
    if (!child.isMesh || !child.material) {
      return;
    }

    child.material = Array.isArray(child.material)
      ? child.material.map(cloneMaterial)
      : cloneMaterial(child.material);
  });
};

const cloneModel = (template) => {
  const clone = template.clone(true);

  cloneMeshMaterials(clone);

  return clone;
};

const reportProgress = (onProgress, loaded, total) => {
  if (typeof onProgress !== `function` || !total) {
    return;
  }

  onProgress(Math.round((loaded / total) * 100));
};

const loadModelAsset = (name, loaderGltf, loaderObj) => new Promise((resolve, reject) => {
  const item = MODEL_ITEMS[name];
  const onError = () => {
    reject(new Error(`Модель не загрузилась: ${item.path}`));
  };

  if (item.type === `gltf`) {
    loaderGltf.load(
        item.path,
        (asset) => {
          if (!asset.scene) {
            onError();
            return;
          }

          models[name] = asset.scene;
          resolve();
        },
        null,
        onError
    );

    return;
  }

  loaderObj.load(
      item.path,
      (object) => {
        models[name] = object;
        resolve();
      },
      null,
      onError
  );
});

const loadTextureAsset = (name, loader) => new Promise((resolve, reject) => {
  const item = TEXTURE_ITEMS[name];

  loader.load(
      item.path,
      (texture) => {
        if (item.encoding) {
          texture.encoding = item.encoding;
        }

        if (item.flipY === false) {
          texture.flipY = false;
        }

        textures[name] = texture;
        resolve();
      },
      null,
      () => {
        reject(new Error(`Текстура не загрузилась: ${item.path}`));
      }
  );
});

const loadSvgAsset = (name, loader) => new Promise((resolve, reject) => {
  loader.load(
      `img/module-6/svg-forms/${name}.svg`,
      (data) => {
        svgData[name] = data;
        resolve();
      },
      null,
      () => {
        reject(new Error(`SVG form failed to load: ${name}`));
      }
  );
});

const preloadAssets = (onProgress) => {
  if (preloadPromise) {
    return preloadPromise.then(() => {
      reportProgress(onProgress, 1, 1);
    });
  }

  preloadPromise = new Promise((resolve, reject) => {
    const loaderGltf = new GLTFLoader(manager);
    const loaderObj = new OBJLoader(manager);
    const loaderTexture = new TextureLoader(manager);
    const loaderSvg = new SVGLoader(manager);
    const jobs = [];

    manager.onProgress = (url, loaded, total) => {
      reportProgress(onProgress, loaded, total);
    };

    manager.onError = (url) => {
      reject(new Error(`Не загрузился файл: ${url}`));
    };

    Object.keys(MODEL_ITEMS).forEach((name) => {
      jobs.push(loadModelAsset(name, loaderGltf, loaderObj));
    });

    Object.keys(TEXTURE_ITEMS).forEach((name) => {
      jobs.push(loadTextureAsset(name, loaderTexture));
    });

    SVG_NAMES.forEach((name) => {
      jobs.push(loadSvgAsset(name, loaderSvg));
    });

    Promise.all(jobs).then(() => {
      assetsReady = true;
      reportProgress(onProgress, 1, 1);
      resolve();
    }).catch(reject);
  });

  return preloadPromise;
};

const requireReady = () => {
  if (!assetsReady) {
    throw new Error(`Ресурсы ещё не загружены`);
  }
};

const getModelName = (path) => {
  const name = modelNamesByPath[path];

  if (!name) {
    throw new Error(`Нет модели в словаре: ${path}`);
  }

  return name;
};

const getModel = (name) => {
  requireReady();

  const template = models[name];

  if (!template) {
    throw new Error(`Модель уже удалена из словаря: ${name}`);
  }

  return cloneModel(template);
};

const getModelByPath = (path) => getModel(getModelName(path));

const getTexture = (name) => {
  requireReady();

  const texture = textures[name];

  if (!texture) {
    throw new Error(`Нет текстуры в словаре: ${name}`);
  }

  return texture;
};

const getSvgData = (name) => {
  requireReady();

  const data = svgData[name];

  if (!data) {
    throw new Error(`Нет SVG в словаре: ${name}`);
  }

  return data;
};

const releaseUnusedModels = () => {
  Object.keys(models).forEach((name) => {
    if (KEPT_MODELS.indexOf(name) === -1) {
      delete models[name];
    }
  });
};

export {
  getModel,
  getModelByPath,
  getSvgData,
  getTexture,
  preloadAssets,
  releaseUnusedModels,
};
