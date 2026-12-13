export const drawSprite = (ctx, sceneSize, image, x, y, sizePercent, options = {}) => {
  // Прозрачность по умолчанию полная
  const opacity = options.opacity === undefined ? 1 : options.opacity;

  // Картинки нет или спрайт полностью прозрачный
  if (!image || opacity <= 0) {
    return;
  }

  // Один процент сцены в пикселях буфера
  const unit = sceneSize / 100;
  // Ширина из процентов сцены
  const width = sizePercent * unit;
  // Высота сохраняет пропорцию картинки
  const height = width * (image.naturalHeight / image.naturalWidth);

  // Запоминаем контекст
  ctx.save();
  // Точка спрайта становится началом координат
  ctx.translate(x * unit, y * unit);

  // Поворот в градусах вокруг центра
  if (options.rotate) {
    ctx.rotate(options.rotate * Math.PI / 180);
  }

  // Отражение по горизонтали
  if (options.flipX) {
    ctx.scale(-1, 1);
  }

  // Заданная прозрачность
  ctx.globalAlpha = opacity;
  // Рисуем от центра точки
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  // Возвращаем контекст
  ctx.restore();
};
