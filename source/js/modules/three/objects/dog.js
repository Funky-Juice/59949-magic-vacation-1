import {Box3, Group} from 'three';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/rooms-scenes/objects/dog.gltf`;
// Перед сундуком, мордой к левому проёму.
const POSITION = [480, 0, 420];
const YAW = 1.1;

const restOnFloor = (model) => {
  const box = new Box3().setFromObject(model);

  model.position.y = -box.min.y;
};

export default class Dog extends Group {
  constructor() {
    super();

    this.name = `dog`;
    this.position.set(POSITION[0], POSITION[1], POSITION[2]);
    this.rotation.y = YAW;

    loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `dogModel`;
      restOnFloor(model);
      this.add(model);
    });
  }
}
