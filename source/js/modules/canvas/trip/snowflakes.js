// Кривые проявления и рисование спрайта
import {easeInOutSine, easeOutQuad, segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Длительность проявления левой, мс
const FADE_LEFT = 1600;
// Длительность проявления правой, мс
const FADE_RIGHT = 1000;
// Задержка левой, мс
const DELAY_LEFT = 600;
// Задержка правой, мс
const DELAY_RIGHT = 1100;
// Амплитуда покачивания, проценты
const BOB = 2;
// Скорость покачивания
const BOB_SPEED = 1.5;

// Левая снежинка: положение, размер и наклон
const LEFT = {x: 23, y: 55, size: 26, rotate: -30};
// Правая снежинка: положение, размер и наклон
const RIGHT = {x: 75, y: 65, size: 19, rotate: 20};

export const drawSnowflakes = (ctx, sceneSize, image, elapsed, reduced) => {
  // Секунды для фазы синуса
  const snowTime = elapsed / 1000;
  // При меньшем движении покачивание нулевое, иначе синус левой
  const leftBob = reduced ? 0 : Math.sin(snowTime * BOB_SPEED) * BOB;
  // Правая отстаёт по фазе на 0.7 с, при reduced тоже замирает
  const rightBob = reduced ? 0 : Math.sin((snowTime - 0.7) * BOB_SPEED) * BOB;

  // Левая со сдвигом по Y
  drawSprite(ctx, sceneSize, image, LEFT.x, LEFT.y + leftBob, LEFT.size, {
    // Прозрачность левой от её задержки
    opacity: easeInOutSine(segment(elapsed, DELAY_LEFT, FADE_LEFT)),
    rotate: LEFT.rotate,
  });
  // Правая со своим сдвигом по Y
  drawSprite(ctx, sceneSize, image, RIGHT.x, RIGHT.y + rightBob, RIGHT.size, {
    // Прозрачность правой от её задержки
    opacity: easeOutQuad(segment(elapsed, DELAY_RIGHT, FADE_RIGHT)),
    rotate: RIGHT.rotate,
    // Правая снежинка отражена по горизонтали
    flipX: true,
  });
};
