import {Group} from 'three';
import RoomFour from './room-four';
import RoomOne from './room-one';
import RoomThree from './room-three';
import RoomTwo from './room-two';
import Suitcase from './suitcase';

const QUARTER_TURN = Math.PI / 2;
// Угол комнаты занимает +X/+Z. В матрице Three.js поворот −45° выводит проём на камеру +Z.
const OPENING_YAW = -Math.PI / 4;

export default class RoomsScene extends Group {
  constructor() {
    super();

    this.name = `roomsScene`;
    this.rotation.y = OPENING_YAW;
    this.addRooms();
    this.addSuitcase();
  }

  addRooms() {
    this.rooms = [new RoomOne(), new RoomTwo(), new RoomThree(), new RoomFour()];
    this.rooms.forEach((room, index) => {
      room.rotation.y = index * QUARTER_TURN;
      this.add(room);
    });
  }

  updateIdle(time) {
    this.rooms.forEach((room) => {
      if (typeof room.updateIdle === `function`) {
        room.updateIdle(time);
      }
    });
  }

  addSuitcase() {
    this.suitcase = new Suitcase();
    this.add(this.suitcase);
  }

  showRoom(index) {
    const roomIndex = ((index % 4) + 4) % 4;

    this.rotation.y = OPENING_YAW - roomIndex * QUARTER_TURN;
    // Круг чемодана держится у левой стены той комнаты, что сейчас перед камерой.
    this.suitcase.rotation.y = roomIndex * QUARTER_TURN;

    if (roomIndex === 1) {
      this.rooms[1].markShown();
    }
  }
}
