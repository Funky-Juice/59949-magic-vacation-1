// Кривые вылета и падения, рисование спрайта
import {easeInCubic, easeOutCubic, segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Проявление в начале, мс
const APPEAR = 100;
// Вылет к точке покоя
const FLIGHT_DELAY = 100;
const FLIGHT_DURATION = 800;
// Падение начинается, когда вылет уже закончился
const FALL_DELAY = 900;
// Гашение в конце падения, мс
const FADE = 100;

// Пять предметов: точка покоя, стартовый сдвиг и поворот, падение
const OBJECTS = [
  // Фламинго
  {key: `flamingo`, x: 31, y: 50, size: 20, fromX: 15, fromY: 5, rotate: 20, fall: 40, fallDuration: 600, fadeAt: 1400},
  // Арбуз
  {key: `watermelon`, x: 20, y: 65, size: 16, fromX: 25, fromY: -8, rotate: 20, fall: 35, fallDuration: 600, fadeAt: 1400},
  // Лист
  {key: `leaf`, x: 75, y: 45, size: 19, fromX: -25, fromY: 10, rotate: -18, fall: 40, fallDuration: 400, fadeAt: 1200},
  // Снежинка
  {key: `snowflake`, x: 65, y: 55, size: 12, fromX: -15, fromY: 0, rotate: -20, fall: 40, fallDuration: 600, fadeAt: 1400},
  // Сатурн
  {key: `saturn`, x: 75, y: 65, size: 14, fromX: -20, fromY: -10, rotate: 15, fall: 35, fallDuration: 600, fadeAt: 1400},
];

const drawObject = (ctx, sceneSize, image, elapsed, item) => {
  // Проявление, затем гашение
  const opacity = segment(elapsed, 0, APPEAR) * (1 - segment(elapsed, item.fadeAt, FADE));

  // Уже погас или ещё не проявился
  if (opacity <= 0) {
    return;
  }

  // Вылет: размер, сдвиг и поворот сходятся к покою
  const flight = easeOutCubic(segment(elapsed, FLIGHT_DELAY, FLIGHT_DURATION));
  // Падение с ускорением вниз
  const fall = easeInCubic(segment(elapsed, FALL_DELAY, item.fallDuration));

  // Точка, размер и поворот сходятся к покою, затем предмет уходит вниз
  drawSprite(
      ctx,
      sceneSize,
      image,
      item.x + item.fromX * (1 - flight),
      item.y + item.fromY * (1 - flight) + item.fall * fall,
      item.size * flight,
      {
        opacity,
        rotate: item.rotate * (1 - flight),
      }
  );
};

export const drawObjects = (ctx, sceneSize, images, elapsed) => {
  OBJECTS.forEach((item) => {
    // Спрайт предмета по его ключу
    drawObject(ctx, sceneSize, images[item.key], elapsed, item);
  });
};
