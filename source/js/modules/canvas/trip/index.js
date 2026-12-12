// Картинки сцены и отрисовка слоёв
import {loadSceneImages} from './images.js';
import {FLIGHT_END, drawPlane, drawPlaneTrail} from './plane.js';
import {drawSnowflakes} from './snowflakes.js';
import {drawTrees} from './trees.js';
import {drawWalrus} from './walrus.js';

// Холст итогового экрана поездки
const CANVAS_ID = `result-trip-canvas`;

// Элемент холста
let canvas = null;
// Контекст рисования
let ctx = null;
// Сторона квадратного буфера в пикселях
let sceneSize = 0;
// Загруженные спрайты
let images = null;
// Идентификатор кадра в очереди анимации
let frameId = null;
// Момент старта отсчёта полёта
let startedAt = 0;
// Картинки уже собраны
let imagesReady = false;
// Старт запрошен раньше загрузки картинок
let startPending = false;
// На экране застывший финальный кадр
let showingFinalFrame = false;

// Система просит меньше движения
const prefersReducedMotion = () => window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;

const applySize = () => {
  // Ширина холста в CSS-пикселях
  const cssSize = canvas.clientWidth;

  // Ширина ещё нулевая — размер не трогаем
  if (!cssSize) {
    return false;
  }

  // Сцена квадратная: высота равна ширине
  const height = `${cssSize}px`;

  // Подгоняем CSS-высоту, если она другая
  if (canvas.style.height !== height) {
    canvas.style.height = height;
  }

  // Сторона буфера с плотностью экрана, минимум один пиксель
  const bufferSize = Math.max(1, Math.round(cssSize * (window.devicePixelRatio || 1)));

  // Буфер пересоздаём только при смене стороны
  if (canvas.width !== bufferSize || canvas.height !== bufferSize) {
    canvas.width = bufferSize;
    canvas.height = bufferSize;
  }

  // Сторона для координат слоёв
  sceneSize = bufferSize;

  // Размер применён
  return true;
};

const render = (elapsed, reduced) => {
  // Буфер ещё нулевой — кадр пропускаем
  if (!sceneSize) {
    return;
  }

  // Стираем предыдущий кадр
  ctx.clearRect(0, 0, sceneSize, sceneSize);
  // Слой снизу: след самолёта
  drawPlaneTrail(ctx, sceneSize, elapsed);
  // Ёлки поверх следа
  drawTrees(ctx, sceneSize, images, elapsed);
  // Самолёт над ёлками
  drawPlane(ctx, sceneSize, images.plane, elapsed);
  // Морж и льдина
  drawWalrus(ctx, sceneSize, images, elapsed);
  // Снежинки сверху
  drawSnowflakes(ctx, sceneSize, images.snowflake, elapsed, reduced);
};

const stopLoop = () => {
  // Кадр стоит в очереди — снимаем его
  if (frameId !== null) {
    window.cancelAnimationFrame(frameId);
    frameId = null;
  }
};

const tick = (now) => {
  // Заказываем следующий кадр той же петли
  frameId = window.requestAnimationFrame(tick);
  // Подгоняем буфер под текущую ширину
  applySize();
  // Кадр с прошедшим временем, покачивание включено
  render(now - startedAt, false);
};

const onResize = () => {
  // Холста, картинок или ширины ещё нет
  if (!canvas || !imagesReady || !canvas.clientWidth) {
    return;
  }

  // Новая сторона буфера
  applySize();

  // Петля сама перерисует следующий кадр
  if (frameId !== null) {
    return;
  }

  // Финал без петли перерисовываем здесь
  if (showingFinalFrame) {
    render(FLIGHT_END, true);
  }
};

export const initTripScene = () => {
  // Ищем холст поездки
  canvas = document.querySelector(`#${CANVAS_ID}`);

  // Холста на странице нет
  if (!canvas) {
    return;
  }

  // Контекст 2d
  ctx = canvas.getContext(`2d`);
  // При изменении окна пересчитать финальный кадр
  window.addEventListener(`resize`, onResize);

  loadSceneImages().then((loaded) => {
    // Сохраняем набор спрайтов
    images = loaded;
    // Сцена может стартовать
    imagesReady = true;

    // Старт уже просили, пока картинки грузились
    if (startPending) {
      startTripScene();
    }
  }).catch(() => {
    // Загрузка оборвалась — старт не подтверждаем
    imagesReady = false;
  });
};

export const startTripScene = () => {
  // Просьба старта: сразу или после загрузки
  startPending = true;

  // Холст или картинки ещё не готовы
  if (!canvas || !imagesReady) {
    return;
  }

  // Гасим прошлую петлю
  stopLoop();
  // Этот запуск ещё не застывший финал
  showingFinalFrame = false;
  // Буфер перед первым кадром
  applySize();

  // Меньше движения: сразу конец полёта, без петли
  if (prefersReducedMotion()) {
    showingFinalFrame = true;
    render(FLIGHT_END, true);
    return;
  }

  // Точка отсчёта полёта
  startedAt = window.performance.now();
  // Первая петля кадров
  frameId = window.requestAnimationFrame(tick);
};

export const stopTripScene = () => {
  // Старт больше не ждёт загрузку
  startPending = false;
  // Застывший финал сбрасываем
  showingFinalFrame = false;
  // Останавливаем петлю
  stopLoop();
};
