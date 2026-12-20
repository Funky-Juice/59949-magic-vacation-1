import {
  MeshLambertMaterial,
  MeshMatcapMaterial,
  MeshPhongMaterial,
  sRGBEncoding,
  TextureLoader,
} from 'three';
import {areLightsEnabled} from './shadows';

const SPECULAR = 0xffffff;

// У Phong ширина блика растёт как 1/sqrt(shininess).
// Вчетверо меньший показатель даёт пятно примерно вдвое шире Basic.
const BASIC_SHININESS = 40;
const STRONG_SHININESS = 10;

const COLORS = {
  Blue: `rgb(51, 113, 235)`,
  BrightBlue: `rgb(47, 58, 201)`,
  LightBlue: `rgb(150, 176, 243)`,
  DarkBlue: `rgb(12, 49, 112)`,
  SkyLightBlue: `rgb(161, 200, 240)`,
  MountainBlue: `rgb(101, 152, 219)`,
  DominantRed: `rgb(255, 32, 66)`,
  LightDominantRed: `rgb(255, 105, 120)`,
  ShadowedDominantRed: `rgb(124, 26, 48)`,
  Purple: `rgb(163, 118, 235)`,
  BrightPurple: `rgb(118, 76, 225)`,
  LightPurple: `rgb(194, 153, 225)`,
  AdditionalPurple: `rgb(119, 85, 189)`,
  DarkPurple: `rgb(76, 49, 121)`,
  ShadowedPurple: `rgb(75, 50, 116)`,
  ShadowedBrightPurple: `rgb(56, 37, 108)`,
  ShadowedLightPurple: `rgb(77, 53, 106)`,
  ShadowedAdditionalPurple: `rgb(55, 38, 89)`,
  ShadowedDarkPurple: `rgb(49, 42, 71)`,
  Grey: `rgb(118, 125, 143)`,
  MetalGrey: `rgb(126, 141, 164)`,
  Orange: `rgb(230, 80, 0)`,
  Green: `rgb(0, 210, 134)`,
  White: `rgb(255, 255, 255)`,
  SnowColor: `rgb(182, 206, 240)`,
};

const createSoftMaterial = (color, parameters) => new MeshLambertMaterial({
  ...parameters,
  color,
});

const createPhongMaterial = (color, shininess, parameters) => new MeshPhongMaterial({
  ...parameters,
  color,
  specular: SPECULAR,
  shininess,
});

const REFLECTIONS = {
  soft: (color, parameters) => createSoftMaterial(color, parameters),
  basic: (color, parameters) => createPhongMaterial(color, BASIC_SHININESS, parameters),
  strong: (color, parameters) => createPhongMaterial(color, STRONG_SHININESS, parameters),
};

const MATCAP_PATHS = {
  soft: `img/module-7/matcaps/Soft-Mat.png`,
  basic: `img/module-7/matcaps/Basic-Mat.png`,
  strong: `img/module-7/matcaps/Strong-Mat-SnowColor.png`,
};

const matcapTextures = {};
const textureLoader = new TextureLoader();

const getMatcapTexture = (reflection) => {
  if (!matcapTextures[reflection]) {
    const texture = textureLoader.load(MATCAP_PATHS[reflection]);

    texture.encoding = sRGBEncoding;
    matcapTextures[reflection] = texture;
  }

  return matcapTextures[reflection];
};

const createMatcapMaterial = (reflection, color, parameters) => new MeshMatcapMaterial({
  ...parameters,
  color,
  matcap: getMatcapTexture(reflection),
});

const tagFactoryMaterial = (material, reflection, color, parameters) => {
  material.userData.factory = {
    reflection,
    color,
    parameters,
  };

  return material;
};

const createMaterialFromColor = (reflection, color, parameters = {}) => {
  const kind = String(reflection).toLowerCase();
  const create = REFLECTIONS[kind];

  if (!create) {
    throw new Error(`Неизвестный тип отражения: ${reflection}`);
  }

  const material = areLightsEnabled()
    ? create(color, parameters)
    : createMatcapMaterial(kind, color, parameters);

  return tagFactoryMaterial(material, kind, color, parameters);
};

const createMaterial = (reflection, colorName, parameters = {}) => {
  const color = COLORS[colorName];

  if (!color) {
    throw new Error(`Неизвестный цвет материала: ${colorName}`);
  }

  return createMaterialFromColor(reflection, color, parameters);
};

const gltfReflection = (name) => {
  const label = String(name || ``);

  if (label.indexOf(`Metal`) !== -1) {
    return `strong`;
  }

  if (label.indexOf(`Basic`) !== -1) {
    return `basic`;
  }

  return `soft`;
};

const toGltfMatcap = (source) => {
  const material = new MeshMatcapMaterial({
    name: source.name,
    color: source.color.clone(),
    matcap: getMatcapTexture(gltfReflection(source.name)),
    map: source.map || null,
    side: source.side,
    transparent: source.transparent,
    opacity: source.opacity,
  });

  material.userData.gltfSource = source;

  return material;
};

const restoreGltfSource = (material) => {
  const source = material.userData.gltfSource;

  if (!source.map && material.map) {
    source.map = material.map;
    source.needsUpdate = true;
  }

  return source;
};

const syncGltfMaterial = (material) => {
  if (!material) {
    return material;
  }

  if (material.userData.gltfSource) {
    return areLightsEnabled() ? restoreGltfSource(material) : material;
  }

  if (!material.isMeshStandardMaterial || areLightsEnabled()) {
    return material;
  }

  return toGltfMatcap(material);
};

const syncFactoryMaterial = (material) => {
  const recipe = material.userData.factory;

  if (!recipe) {
    return material;
  }

  if (Boolean(material.isMeshMatcapMaterial) === !areLightsEnabled()) {
    return material;
  }

  return createMaterialFromColor(recipe.reflection, recipe.color, recipe.parameters);
};

const meshMaterials = (mesh) => (
  Array.isArray(mesh.material) ? mesh.material : [mesh.material]
);

const assignMeshMaterials = (mesh, materials) => {
  mesh.material = Array.isArray(mesh.material) ? materials : materials[0];
};

const applyGltfMaterials = (object) => {
  if (!object || typeof object.traverse !== `function`) {
    return;
  }

  object.traverse((child) => {
    if (!child.isMesh) {
      return;
    }

    assignMeshMaterials(child, meshMaterials(child).map(syncGltfMaterial));
  });
};

const syncSceneMaterials = (root) => {
  if (!root || typeof root.traverse !== `function`) {
    return;
  }

  root.traverse((child) => {
    if (!child.isMesh || child.userData.striped) {
      return;
    }

    assignMeshMaterials(child, meshMaterials(child).map((material) => {
      if (!material) {
        return material;
      }

      if (material.userData.factory) {
        return syncFactoryMaterial(material);
      }

      return syncGltfMaterial(material);
    }));
  });
};

export {
  COLORS,
  applyGltfMaterials,
  createMaterial,
  createMaterialFromColor,
  getMatcapTexture,
  syncSceneMaterials,
};
