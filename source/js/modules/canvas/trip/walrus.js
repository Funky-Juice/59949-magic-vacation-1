// Кривые появления и рисование спрайта
import {easeOutElastic, easeOutQuad, segment} from './easing.js';
import {drawSprite} from './sprite.js';

// Пауза перед появлением, мс
const DELAY = 150;
// Длительность подъёма и выравнивания
const DURATION = 2400;
// Длительность проявления
const FADE = 450;
// На сколько процентов группа стартует ниже
const RISE = 32;
// Стартовый наклон группы, градусы
const TILT = 22;

// Точка опоры поворота группы, проценты
const GROUP_PIVOT_X = 49;
const GROUP_PIVOT_Y = 64;

// Льдина: положение и размер в процентах
const ICE = {x: 50, y: 69, size: 49};
// Морж: положение и размер в процентах
const WALRUS = {x: 48, y: 60, size: 57};

export const drawWalrus = (ctx, sceneSize, images, elapsed) => {
  // Прогресс подъёма: 0 до паузы, 1 после конца
  const progress = segment(elapsed, DELAY, DURATION);
  // Упругий ход от 0 к 1
  const elastic = easeOutElastic(progress);
  // Сдвиг вниз тает по мере подъёма
  const offsetY = RISE * (1 - elastic);
  // Наклон выравнивается вместе с подъёмом, радианы
  const rotation = TILT * (1 - elastic) * Math.PI / 180;
  // Прозрачность за более короткий отрезок
  const opacity = easeOutQuad(segment(elapsed, DELAY, FADE));

  // Ещё не проявились
  if (opacity <= 0) {
    return;
  }

  // Процент сцены в пикселях
  const unit = sceneSize / 100;

  // Запоминаем контекст
  ctx.save();
  // Опора с учётом текущего сдвига вниз
  ctx.translate(GROUP_PIVOT_X * unit, (GROUP_PIVOT_Y + offsetY) * unit);
  // Наклон группы вокруг опоры
  ctx.rotate(rotation);
  // Возврат, спрайты считаются от исходной опоры
  ctx.translate(-GROUP_PIVOT_X * unit, -GROUP_PIVOT_Y * unit);
  // Льдина
  drawSprite(ctx, sceneSize, images.ice, ICE.x, ICE.y, ICE.size, {opacity});
  // Морж поверх льдины
  drawSprite(ctx, sceneSize, images.walrus, WALRUS.x, WALRUS.y, WALRUS.size, {opacity});
  // Возвращаем контекст
  ctx.restore();
};
