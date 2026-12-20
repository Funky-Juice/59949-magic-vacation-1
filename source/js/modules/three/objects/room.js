import {
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  sRGBEncoding,
  TextureLoader,
} from 'three';
import {loadModel} from '../load-model';
import {createMaterial} from '../materials';
import {setMeshShadows} from '../shadows';

const ROOMS_ROOT = `3d/module-6/rooms-scenes`;
const WALL_PATH = `${ROOMS_ROOT}/common/WallCornerUnit.obj`;
const STATIC_ROOT = `${ROOMS_ROOT}/scenesStatic`;
const MAP_TEXTURE_PATH = `img/module-6/textures/map-texture-1024x512.jpg`;
const FLOOR_RADIUS = 1350;
const FLOOR_SEGMENTS = 16;
const QUARTER_TURN = Math.PI / 2;

let wallTemplate = null;
let wallRequest = null;

const loadWallTemplate = () => {
  if (wallTemplate) {
    return Promise.resolve(wallTemplate);
  }

  if (!wallRequest) {
    wallRequest = loadModel(`obj`, WALL_PATH).then((object) => {
      wallTemplate = object;

      return object;
    });
  }

  return wallRequest;
};

const collectBareMapMaterials = (object) => {
  const materials = [];

  object.traverse((child) => {
    if (!child.isMesh || child.name !== `Map`) {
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

const assignMissingMapTexture = (object) => {
  const materials = collectBareMapMaterials(object);

  if (materials.length === 0) {
    return;
  }

  const texture = new TextureLoader().load(MAP_TEXTURE_PATH);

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

export default class Room extends Group {
  constructor({wall, floor, staticScene}) {
    super();

    this.name = `room`;
    this.addFloor(floor.color);
    this.ready = Promise.all([
      this.loadWall(wall.reflection, wall.color),
      this.loadStatic(staticScene),
    ]);
  }

  whenReady() {
    return this.ready;
  }

  addObject(object) {
    setMeshShadows(object);
    this.add(object);
  }

  addFloor(color) {
    const floor = new Mesh(
        new CircleGeometry(FLOOR_RADIUS, FLOOR_SEGMENTS, -QUARTER_TURN, QUARTER_TURN),
        createMaterial(`soft`, color)
    );

    floor.name = `floor`;
    // Четверть в +X/+Z совпадает с углом WallCornerUnit.
    floor.rotation.x = -QUARTER_TURN;
    this.addObject(floor);
  }

  loadWall(reflection, color) {
    const material = createMaterial(reflection, color, {side: DoubleSide});

    return loadWallTemplate().then((template) => {
      const wall = template.clone(true);

      wall.name = `wall`;
      wall.traverse((child) => {
        if (child.isMesh) {
          child.material = material;
        }
      });
      this.addObject(wall);
    });
  }

  placeStatic() {
    // Наследник сдвигает узлы статики, если сцена этого требует.
  }

  loadStatic(fileName) {
    return loadModel(`gltf`, `${STATIC_ROOT}/${fileName}`).then((object) => {
      object.name = `static`;
      assignMissingMapTexture(object);
      this.placeStatic(object);
      this.addObject(object);
    });
  }
}
