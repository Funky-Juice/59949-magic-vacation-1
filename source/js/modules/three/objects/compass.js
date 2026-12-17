import {Group} from 'three';
import {loadModel} from '../load-model';

const MODEL_PATH = `3d/module-6/rooms-scenes/objects/compass.gltf`;

export default class Compass extends Group {
  constructor() {
    super();

    this.name = `compass`;

    // Узел Compas в glTF уже стоит на льдине справа от снеговика.
    loadModel(`gltf`, MODEL_PATH).then((model) => {
      model.name = `compassModel`;
      this.add(model);
    });
  }
}
