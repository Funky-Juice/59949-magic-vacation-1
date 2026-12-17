import {
  ConeGeometry,
  Group,
  Mesh,
  SphereGeometry,
} from 'three';
import {createMaterial} from '../materials';
import {setMeshShadows} from '../shadows';

const ROUND_SEGMENTS = 32;

const BODY_RADIUS = 75;
const HEAD_RADIUS = 44;
const HEAD_LIFT = 173 - 65;
const NOSE_RADIUS = 18;
const NOSE_LENGTH = 75;
const NOSE_STICK_OUT = 32;

export default class Snowman extends Group {
  constructor() {
    super();

    const snow = createMaterial(`strong`, `SnowColor`);
    const carrot = createMaterial(`soft`, `Orange`);

    const body = new Group();
    const bodyMesh = new Mesh(
        new SphereGeometry(BODY_RADIUS, ROUND_SEGMENTS, ROUND_SEGMENTS),
        snow
    );

    body.position.y = BODY_RADIUS;
    body.add(bodyMesh);

    const head = new Group();
    const headMesh = new Mesh(
        new SphereGeometry(HEAD_RADIUS, ROUND_SEGMENTS, ROUND_SEGMENTS),
        snow
    );
    const nose = new Mesh(
        new ConeGeometry(NOSE_RADIUS, NOSE_LENGTH, ROUND_SEGMENTS),
        carrot
    );

    head.position.y = BODY_RADIUS + HEAD_LIFT;
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = HEAD_RADIUS + NOSE_STICK_OUT - NOSE_LENGTH / 2;
    head.add(headMesh, nose);

    this.add(body, head);
    setMeshShadows(this);
  }
}
