// Замедление отрезка и рисование спрайта
import {easeOutCubic, segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Длительность выезда одной ёлки, мс
const DURATION = 750;
// Задержка дальней ёлки, мс
const DELAY_BACK = 850;
// Задержка ближней ёлки, мс
const DELAY_FRONT = 1050;
// Сдвиг вниз в начале, проценты
const RISE = 20;

// Дальняя ёлка: положение и размер
const BACK = {x: 59, y: 56, size: 5};
// Ближняя ёлка: положение и размер
const FRONT = {x: 64, y: 58, size: 4};

export const drawTrees = (ctx, sceneSize, images, elapsed) => {
  // Дальняя: 0 до задержки, 1 после конца, с замедлением
  const back = easeOutCubic(segment(elapsed, DELAY_BACK, DURATION));
  // Ближняя стартует позже тем же ходом
  const front = easeOutCubic(segment(elapsed, DELAY_FRONT, DURATION));

  // Дальняя поднимается на RISE, прозрачность равна ходу
  drawSprite(ctx, sceneSize, images.treeBack, BACK.x, BACK.y + RISE * (1 - back), BACK.size, {opacity: back});
  // Ближняя тем же сдвигом по Y и той же прозрачностью
  drawSprite(ctx, sceneSize, images.treeFront, FRONT.x, FRONT.y + RISE * (1 - front), FRONT.size, {opacity: front});
};
