// Картинки сцены и отрисовка слоёв
import {drawCrocodile} from './crocodile.js';
import {loadSceneImages} from './images.js';
import {drawKeyhole} from './keyhole.js';
import {drawObjects} from './objects.js';
import {drawTear} from './tear.js';

// Холст итогового экрана проигрыша
const CANVAS_ID = `result-lose-canvas`;
// Кадр покоя: крокодил впереди скважины, предметы погасли, слеза ещё не началась
const STILL_AT = 1500;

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
// Момент старта отсчёта сюжета
let startedAt = 0;
// Картинки уже собраны
let imagesReady = false;
// Старт запрошен раньше загрузки картинок
let startPending = false;
// На экране застывший кадр покоя
let showingStillFrame = false;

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

const render = (elapsed) => {
  // Буфер ещё нулевой — кадр пропускаем
  if (!sceneSize) {
    return;
  }

  // Стираем предыдущий кадр
  ctx.clearRect(0, 0, sceneSize, sceneSize);
  // Скважина снизу
  drawKeyhole(ctx, sceneSize, images.key, elapsed);
  // Крокодил из своей маски тем же спрайтом скважины
  drawCrocodile(ctx, sceneSize, images, elapsed);
  // Предметы поверх крокодила
  drawObjects(ctx, sceneSize, images, elapsed);
  // Слеза из глаза после приезда
  drawTear(ctx, sceneSize, images.drop, elapsed);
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
  // Кадр с прошедшим временем сюжета
  render(now - startedAt);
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

  // Покой без петли перерисовываем здесь
  if (showingStillFrame) {
    render(STILL_AT);
  }
};

export const initLoseScene = () => {
  // Ищем холст проигрыша
  canvas = document.querySelector(`#${CANVAS_ID}`);

  // Холста на странице нет
  if (!canvas) {
    return;
  }

  // Контекст 2d
  ctx = canvas.getContext(`2d`);
  // При изменении окна подогнать буфер: покой рисуем здесь, живую петлю перерисует она сама
  window.addEventListener(`resize`, onResize);

  loadSceneImages().then((loaded) => {
    // Сохраняем набор спрайтов
    images = loaded;
    // Сцена может стартовать
    imagesReady = true;

    // Старт уже просили, пока картинки грузились
    if (startPending) {
      startLoseScene();
    }
  }).catch(() => {
    // Загрузка оборвалась — старт не подтверждаем
    imagesReady = false;
  });
};

export const startLoseScene = () => {
  // Просьба старта: сразу или после загрузки
  startPending = true;

  // Холст или картинки ещё не готовы
  if (!canvas || !imagesReady) {
    return;
  }

  // Гасим прошлую петлю
  stopLoop();
  // Этот запуск ещё не застывший покой
  showingStillFrame = false;
  // Буфер перед первым кадром
  applySize();

  // Меньше движения: сразу кадр покоя, без петли
  if (prefersReducedMotion()) {
    showingStillFrame = true;
    render(STILL_AT);
    return;
  }

  // Точка отсчёта сюжета, повторное открытие начинает сначала
  startedAt = window.performance.now();
  // Первая петля кадров
  frameId = window.requestAnimationFrame(tick);
};

export const stopLoseScene = () => {
  // Старт больше не ждёт загрузку
  startPending = false;
  // Застывший покой сбрасываем
  showingStillFrame = false;
  // Останавливаем петлю
  stopLoop();
};
