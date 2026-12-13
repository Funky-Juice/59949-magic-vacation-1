// Отрезок прогресса и рисование спрайта
import {segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Точка глаза в покое, проценты
const X = 47;
const Y = 65;
// Размер выросшей капли, проценты
const SIZE = 2.5;
// Сдвиг капли вниз, проценты
const DROP = 8;
// Длина одного цикла, мс
const CYCLE = 2000;
// Сколько раз капля проходит цикл
const TEAR_COUNT = 3;
// Слеза начинается, когда крокодил уже на месте
const START = 1500;
// Рост и проявление
const GROW = 700;
// Падение после роста
const FALL_DELAY = 700;
const FALL = 500;
// Сжатие и гашение поверх конца падения
const FADE_DELAY = 1100;
const FADE = 200;

export const drawTear = (ctx, sceneSize, image, elapsed) => {
  // До приезда крокодила капли нет
  if (elapsed < START) {
    return;
  }

  // Время с приезда крокодила
  const since = elapsed - START;

  // После трёх циклов капля больше не рисуется
  if (since >= CYCLE * TEAR_COUNT) {
    return;
  }

  // Фаза текущего цикла, без отдельного таймера
  const phase = since % CYCLE;
  // 0–700 мс: капля растёт и проявляется
  const grow = segment(phase, 0, GROW);
  // 700–1200 мс: капля едет вниз
  const fall = segment(phase, FALL_DELAY, FALL);
  // 1100–1300 мс: капля сжимается и гаснет
  const fade = segment(phase, FADE_DELAY, FADE);
  // Между циклами капли нет: рост уже прошёл, гашение закончилось
  const opacity = grow * (1 - fade);

  // Точка глаза, рост, падение и гашение берутся из фазы; после третьего цикла сюда не доходим
  drawSprite(ctx, sceneSize, image, X, Y + DROP * fall, SIZE * grow * (1 - fade), {opacity});
};
