// Отрезок прогресса и рисование спрайта
import {easeInOutSine, segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Пауза перед вылетом, мс
const FLIGHT_DELAY = 300;
// Длительность полёта, мс
const FLIGHT_DURATION = 1000;
// Доля волны синуса на всём пути
const WAVE = (Math.PI * 3) / 4;
// Ширина самолёта в процентах сцены
const SIZE = 15;
// Центр круга следа по X, проценты
const CIRCLE_X = 40;
// Верхняя точка круга следа, проценты
const CIRCLE_TOP = 40;
// Радиус круга следа в конце полёта, проценты
const CIRCLE_RADIUS = 15;
// Точка носа в конце пути, проценты
const END_X = 91.2;
const END_Y = 47.4;
// Горизонталь, от которой считается сдвиг
const FROM_X = 44;
// Горизонтальный сдвиг носа за весь полёт
const SHIFT_X = END_X - FROM_X;
// Рукоятка Безье у верхней точки круга
const FLAT_HANDLE = 8;
// Рукоятка Безье у нижней точки круга
const BELLY_HANDLE = 22;
// Рукоятка Безье у хвоста
const TAIL_HANDLE = 10;
// Цвет заливки следа
const TRAIL_COLOR = `#acc3ff`;

// Центр кадра самолёта 1500×1500
const IMAGE_CENTER = 750;
// Нос в кадре 1500 относительно центра, пиксели кадра
const NOSE = {x: 1032 - IMAGE_CENTER, y: 394 - IMAGE_CENTER};
// Хвост в кадре 1500, доли ширины картинки
const TAIL = {x: (232 - IMAGE_CENTER) / 1500, y: (1108 - IMAGE_CENTER) / 1500};
// Угол носа в картинке: его вычитаем из касательной пути
const NOSE_ANGLE = Math.atan2(NOSE.y, NOSE.x);
// Амплитуда синуса: касательная в конце пути совпадает с углом носа
const AMPLITUDE = Math.tan(NOSE_ANGLE) * SHIFT_X / (WAVE * Math.cos(WAVE));
// Старт по Y: в конце синус выходит в END_Y
const FROM_Y = END_Y - AMPLITUDE * Math.sin(WAVE);

// Момент, когда полёт уже закончен
export const FLIGHT_END = FLIGHT_DELAY + FLIGHT_DURATION;

const pointAt = (progress) => ({
  // Горизонталь линейно от старта к концу
  x: FROM_X + SHIFT_X * progress,
  // Вертикаль — синус той же доли пути
  y: FROM_Y + AMPLITUDE * Math.sin(progress * WAVE),
});

const angleAt = (progress) => {
  // Вертикальная скорость синуса, наклон касательной
  const dy = AMPLITUDE * WAVE * Math.cos(progress * WAVE);

  // Угол касательной: dy по вертикали, SHIFT_X по горизонтали
  return Math.atan2(dy, SHIFT_X);
};

const tailVector = (rotation) => {
  // Хвост в процентах сцены до поворота
  const localX = TAIL.x * SIZE;
  const localY = TAIL.y * SIZE;

  return {
    // Повёрнутый хвост по X
    x: localX * Math.cos(rotation) - localY * Math.sin(rotation),
    // Повёрнутый хвост по Y
    y: localX * Math.sin(rotation) + localY * Math.cos(rotation),
  };
};

const flightAt = (elapsed) => {
  // Прогресс 0 до паузы и 1 после конца полёта
  const progress = segment(elapsed, FLIGHT_DELAY, FLIGHT_DURATION);
  // Точка носа на пути
  const point = pointAt(progress);
  // Вычитаем угол носа картинки, чтобы нос шёл по касательной
  const rotation = angleAt(progress) - NOSE_ANGLE;
  // Хвост после этого поворота
  const vector = tailVector(rotation);

  return {
    progress,
    point,
    rotation,
    vector,
    // Хвост в координатах сцены: нос плюс повёрнутый вектор
    tailX: point.x + vector.x,
    tailY: point.y + vector.y,
    // Проявление обгоняет прогресс полёта и обрезается единицей
    opacity: easeInOutSine(Math.min(progress * 1.4, 1)),
  };
};

const drawTrailShape = (ctx, unit, flight) => {
  // Радиус растёт от нуля до полного круга
  const radius = CIRCLE_RADIUS * flight.progress * unit;
  // Центр круга по X
  const centerX = CIRCLE_X * unit;
  // Верхняя точка окружности, она остаётся на месте
  const topY = CIRCLE_TOP * unit;
  // Центр опускается на радиус, круг растёт вниз
  const centerY = topY + radius;
  // Нижняя точка на два радиуса ниже верха
  const bottomY = topY + radius * 2;
  // Хвост самолёта в пикселях
  const tailX = flight.tailX * unit;
  const tailY = flight.tailY * unit;
  // Длина от верха круга до хвоста — потолок рукояток
  const span = Math.hypot(tailX - centerX, tailY - topY);
  // Верхняя рукоятка вправо от верха круга
  const flat = Math.min(FLAT_HANDLE * unit, span * 0.35);
  // Нижняя рукоятка, выгиб следа к низу круга
  const belly = Math.min(BELLY_HANDLE * unit, span * 0.6);
  // Длина вектора хвоста, чтобы взять его направление
  const length = Math.hypot(flight.vector.x, flight.vector.y) || 1;
  // Длина рукоятки у хвоста
  const handle = Math.min(TAIL_HANDLE * unit, span * 0.45);
  // Рукоятка лежит дальше хвоста по его вектору
  const handleX = tailX + flight.vector.x / length * handle;
  const handleY = tailY + flight.vector.y / length * handle;

  // Новый контур следа
  ctx.beginPath();
  // Левая полуокружность снизу вверх
  ctx.arc(centerX, centerY, radius, Math.PI / 2, (Math.PI * 3) / 2, false);
  // Верхняя Безье: от верха круга к хвосту
  ctx.bezierCurveTo(centerX + flat, topY, handleX, handleY, tailX, tailY);
  // Нижняя Безье: от хвоста к низу круга
  ctx.bezierCurveTo(handleX, handleY, centerX + belly, bottomY, centerX, bottomY);
};

export const drawPlaneTrail = (ctx, sceneSize, elapsed) => {
  // Положение хвоста и прозрачность на этот момент
  const flight = flightAt(elapsed);

  // До вылета следа нет
  if (flight.progress <= 0) {
    return;
  }

  // Запоминаем контекст
  ctx.save();
  // Прозрачность следа как у самолёта
  ctx.globalAlpha = flight.opacity;
  // Контур в пикселях: один процент сцены
  drawTrailShape(ctx, sceneSize / 100, flight);
  // Цвет заливки
  ctx.fillStyle = TRAIL_COLOR;
  // Заливаем замкнутый след
  ctx.fill();
  // Возвращаем контекст
  ctx.restore();
};

export const drawPlane = (ctx, sceneSize, image, elapsed) => {
  // Точка носа, наклон и прозрачность
  const flight = flightAt(elapsed);

  // Спрайт в точке носа, градусы из радиан касательной
  drawSprite(ctx, sceneSize, image, flight.point.x, flight.point.y, SIZE, {
    opacity: flight.opacity,
    rotate: flight.rotation * 180 / Math.PI,
  });
};
