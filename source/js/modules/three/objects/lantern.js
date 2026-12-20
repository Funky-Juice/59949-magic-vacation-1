import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
} from 'three';
import {createMaterial} from '../materials';
import {setMeshShadows} from '../shadows';

const ROUND_SEGMENTS = 32;
const FACE_TO_CAMERA = -Math.PI / 4;

const BASE_RADIUS = 16;
const BASE_HEIGHT = 120;
const POLE_RADIUS = 7;
const POLE_HEIGHT = 230;
const SHELF_SIDE = 37;
const SHELF_HEIGHT = 4;
const GLASS_TOP = 42;
const GLASS_BOTTOM = 34;
const GLASS_HEIGHT = 60;
const CAP_TOP = 45;
const CAP_BOTTOM = 57;
const CAP_HEIGHT = 6;

const squareRadius = (side) => Math.hypot(side, side) / 2;

const withFlatFaces = (geometry) => {
  const faces = geometry.toNonIndexed();

  geometry.dispose();
  faces.computeVertexNormals();

  return faces;
};

export default class Lantern extends Group {
  constructor() {
    super();

    this.name = `lantern`;

    const blue = createMaterial(`soft`, `Blue`);
    const glass = createMaterial(`soft`, `LightBlue`);

    const base = new Group();
    const baseCylinder = new Mesh(
        new CylinderGeometry(BASE_RADIUS, BASE_RADIUS, BASE_HEIGHT, ROUND_SEGMENTS),
        blue
    );
    const baseSphere = new Mesh(
        new SphereGeometry(BASE_RADIUS, ROUND_SEGMENTS, ROUND_SEGMENTS),
        blue
    );

    baseCylinder.position.y = BASE_HEIGHT / 2;
    baseSphere.position.y = BASE_HEIGHT;
    base.add(baseCylinder, baseSphere);

    const crown = BASE_HEIGHT + BASE_RADIUS;
    const pole = new Group();
    const poleMesh = new Mesh(
        new CylinderGeometry(POLE_RADIUS, POLE_RADIUS, POLE_HEIGHT, ROUND_SEGMENTS),
        blue
    );

    pole.position.y = crown;
    poleMesh.position.y = POLE_HEIGHT / 2;
    pole.add(poleMesh);

    const lamp = new Group();
    const shelf = new Mesh(
        new BoxGeometry(SHELF_SIDE, SHELF_HEIGHT, SHELF_SIDE),
        blue
    );
    const glassMesh = new Mesh(
        withFlatFaces(new CylinderGeometry(squareRadius(GLASS_TOP), squareRadius(GLASS_BOTTOM), GLASS_HEIGHT, 4)),
        glass
    );
    const cap = new Mesh(
        withFlatFaces(new CylinderGeometry(squareRadius(CAP_TOP), squareRadius(CAP_BOTTOM), CAP_HEIGHT, 4)),
        blue
    );

    lamp.position.y = crown + POLE_HEIGHT;
    shelf.position.y = SHELF_HEIGHT / 2;
    glassMesh.position.y = SHELF_HEIGHT + GLASS_HEIGHT / 2;
    glassMesh.rotation.y = FACE_TO_CAMERA;
    cap.position.y = SHELF_HEIGHT + GLASS_HEIGHT + CAP_HEIGHT / 2;
    cap.rotation.y = FACE_TO_CAMERA;
    lamp.add(shelf, glassMesh, cap);

    this.add(base, pole, lamp);
    setMeshShadows(this);
  }
}
