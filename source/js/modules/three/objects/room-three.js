import {CylinderGeometry, Mesh} from 'three';
import {createMaterial} from '../materials';
import Compass from './compass';
import {createRoad} from './lathe-sector';
import Room from './room';
import Snowman from './snowman';

const POST_RADIUS = 12;
const POST_HEIGHT = 80;
const POST_COUNT = 5;
const POST_ARC_RADIUS = 700;
const POST_STEP = (15 * Math.PI) / 180;
const POST_SEGMENTS = 20;

export default class RoomThree extends Room {
  constructor() {
    super({
      wall: {reflection: `soft`, color: `SkyLightBlue`},
      floor: {color: `MountainBlue`},
      staticScene: `scene3-static-output-1.gltf`,
    });

    this.name = `roomThree`;
    this.addSnowman();
    this.addRoad();
    this.addPosts();
    this.addCompass();
  }

  whenReady() {
    return Promise.all([
      super.whenReady(),
      this.compass.whenReady(),
    ]);
  }

  addCompass() {
    this.compass = new Compass();
    this.addObject(this.compass);
  }

  updateIdle(time) {
    if (!this.compass) {
      return;
    }

    this.compass.updateIdle(time);
  }

  addSnowman() {
    const snowman = new Snowman();

    // Подошвы на нуле группы. Верх льдины — пластина Extrude.1 на y = 50.
    snowman.position.set(210, 50, 400);
    snowman.rotation.y = Math.PI / 16;
    this.addObject(snowman);
  }

  addRoad() {
    this.addObject(createRoad());
  }

  addPosts() {
    const geometry = new CylinderGeometry(POST_RADIUS, POST_RADIUS, POST_HEIGHT, POST_SEGMENTS);
    const material = createMaterial(`soft`, `Grey`);
    const start = Math.PI / 2 - POST_STEP * POST_COUNT;

    for (let index = 0; index < POST_COUNT; index += 1) {
      const angle = start + index * POST_STEP;
      const post = new Mesh(geometry, material);

      post.name = `post`;
      post.position.set(
          POST_ARC_RADIUS * Math.cos(angle),
          POST_HEIGHT / 2,
          POST_ARC_RADIUS * Math.sin(angle)
      );
      this.addObject(post);
    }
  }
}
