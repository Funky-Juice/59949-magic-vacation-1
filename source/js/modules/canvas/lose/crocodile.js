// Отрезок прогресса, состояние скважины и рисование спрайта
import {segment} from './easing.js';
import {keyholeState} from './keyhole.js';
import {drawSprite} from './sprite.js';

// Точка покоя крокодила, проценты
const X = 49;
const Y = 62;
// Размер крокодила, проценты
const SIZE = 68;
// Сдвиг до начала заезда, проценты. По X левый край тела чуть правее скважины
const SHIFT_X = 32;
const SHIFT_Y = -15;
// Пауза перед заездом в скважину, мс
const MOVE_DELAY = 1000;
// Длительность линейного заезда, мс
const MOVE_DURATION = 500;

// Запасной холст для обрезки по скважине
let maskCanvas = null;
// Контекст запасного холста
let maskCtx = null;

const maskContext = (sceneSize) => {
  // Холст маски создаём один раз
  if (!maskCanvas) {
    maskCanvas = document.createElement(`canvas`);
    maskCtx = maskCanvas.getContext(`2d`);
  }

  // Буфер маски совпадает со сценой
  if (maskCanvas.width !== sceneSize || maskCanvas.height !== sceneSize) {
    maskCanvas.width = sceneSize;
    maskCanvas.height = sceneSize;
  }

  return maskCtx;
};

// Продолжение маски под спрайтом, проценты сцены
const MASK_EXTEND = 2;

const extendKeyholeMask = (mask, keyImage, hole, unit) => {
  // Без спрайта низ контура неизвестен
  if (!keyImage || keyImage.naturalWidth <= 0) {
    return;
  }

  // Та же ширина и тот же центр, что у текущего спрайта скважины
  const width = hole.size * unit;
  const height = width * (keyImage.naturalHeight / keyImage.naturalWidth);
  const left = hole.x * unit - width / 2;
  const bottom = hole.y * unit + height / 2;
  // Перекрытие на 1px, чтобы между спрайтом и продолжением не было шва
  const overlap = 1;

  mask.fillRect(left, bottom - overlap, width, MASK_EXTEND * unit + overlap);
};

export const drawCrocodile = (ctx, sceneSize, images, elapsed) => {
  // Скважина задаёт и размер маски, и прозрачность слоя
  const hole = keyholeState(elapsed);

  // Дырки ещё нет — крокодила не видно
  if (hole.opacity <= 0 || hole.size <= 0) {
    return;
  }

  // До паузы сдвиг полный, за время заезда линейно сходит к нулю
  const shift = 1 - segment(elapsed, MOVE_DELAY, MOVE_DURATION);
  const x = X + SHIFT_X * shift;
  const y = Y + SHIFT_Y * shift;

  // Контекст запасного холста текущего размера
  const mask = maskContext(sceneSize);
  // Один процент сцены в пикселях буфера
  const unit = sceneSize / 100;
  // Центр скважины: левее него тело остаётся целиком
  const center = hole.x * unit;

  // Стираем прошлый силуэт
  mask.clearRect(0, 0, sceneSize, sceneSize);
  // Область видимости: прямоугольник до центра и спрайт скважины
  mask.globalCompositeOperation = `source-over`;
  // Чёрная заливка — только непрозрачность
  mask.fillStyle = `#000`;
  mask.fillRect(0, 0, center, sceneSize);
  // Спрайт скважины в текущем размере: контур растёт первые 400 мс, прозрачные углы этого спрайта тело не держат
  drawSprite(mask, sceneSize, images.key, hole.x, hole.y, hole.size);
  // Лапа ниже низа спрайта: прямоугольник той же ширины, верх чуть перекрывает край
  extendKeyholeMask(mask, images.key, hole, unit);
  // source-in оставляет крокодила лишь в непрозрачных пикселях маски
  mask.globalCompositeOperation = `source-in`;
  drawSprite(mask, sceneSize, images.crocodile, x, y, SIZE);
  // Следующий кадр снова рисует обычным наложением
  mask.globalCompositeOperation = `source-over`;

  // На сцену кладём вырез с прозрачностью скважины
  ctx.save();
  ctx.globalAlpha = hole.opacity;
  ctx.drawImage(maskCanvas, 0, 0);
  ctx.restore();
};
