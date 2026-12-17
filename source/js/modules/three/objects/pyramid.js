import {ConeGeometry, Group, Mesh} from 'three';
import {createMaterial} from '../materials';
import {setMeshShadows} from '../shadows';

const BASE_SIDE = 250;
const HEIGHT = 280;
const FACE_TO_CAMERA = -Math.PI / 4;

const withFlatFaces = (geometry) => {
  const faces = geometry.toNonIndexed();

  geometry.dispose();
  faces.computeVertexNormals();

  return faces;
};

export default class Pyramid extends Group {
  constructor() {
    super();

    const radius = Math.hypot(BASE_SIDE, BASE_SIDE) / 2;
    const mesh = new Mesh(
        withFlatFaces(new ConeGeometry(radius, HEIGHT, 4)),
        createMaterial(`soft`, `Blue`)
    );

    mesh.position.y = HEIGHT / 2;
    mesh.rotation.y = FACE_TO_CAMERA;
    this.add(mesh);
    setMeshShadows(this);
  }
}
