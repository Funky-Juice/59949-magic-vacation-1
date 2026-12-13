// Отрезок прогресса и рисование спрайта
import {segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Центр скважины, проценты
const X = 50;
const Y = 58;
// Конечный размер скважины, проценты
const SIZE = 15;
// Длительность проявления и роста, мс
const DURATION = 400;

export const keyholeState = (elapsed) => {
  // Линейный ход 0..1 за время появления
  const progress = segment(elapsed, 0, DURATION);

  return {
    x: X,
    y: Y,
    // Размер растёт от нуля до конечного
    size: SIZE * progress,
    // Прозрачность растёт вместе с размером
    opacity: progress,
  };
};

export const drawKeyhole = (ctx, sceneSize, image, elapsed, options = {}) => {
  // Текущие размер и прозрачность
  const state = keyholeState(elapsed);
  // Своя прозрачность, если снаружи её не подменили
  const opacity = options.opacity === undefined ? state.opacity : options.opacity;

  // Скважина от центра точки
  drawSprite(ctx, sceneSize, image, state.x, state.y, state.size, {opacity});
};
