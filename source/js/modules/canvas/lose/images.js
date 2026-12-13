const IMAGE_SOURCES = {
  // Скважина
  key: `img/module-4/lose-images/key.png`,
  // Крокодил
  crocodile: `img/module-4/lose-images/crocodile.png`,
  // Фламинго
  flamingo: `img/module-4/lose-images/flamingo.png`,
  // Арбуз
  watermelon: `img/module-4/lose-images/watermelon.png`,
  // Лист
  leaf: `img/module-4/lose-images/leaf.png`,
  // Снежинка
  snowflake: `img/module-4/lose-images/snowflake.png`,
  // Сатурн
  saturn: `img/module-4/lose-images/saturn.png`,
  // Слеза
  drop: `img/module-4/lose-images/drop.png`,
};

const loadImage = (src) => new Promise((resolve, reject) => {
  // Пустой элемент картинки
  const image = new Image();

  image.addEventListener(`load`, () => {
    // Файл дочитан — отдаём элемент
    resolve(image);
  });

  image.addEventListener(`error`, () => {
    // Обрыв загрузки — отклоняем промис с адресом файла
    reject(new Error(src));
  });

  // Запускаем загрузку по адресу
  image.src = src;
});

export const loadSceneImages = () => {
  // Сюда складываются спрайты по ключам сцены
  const images = {};

  // Ждём все файлы; обрыв любого отклоняет весь набор
  return Promise.all(Object.keys(IMAGE_SOURCES).map((key) => loadImage(IMAGE_SOURCES[key]).then((image) => {
    // Успех: картинка ложится под свой ключ
    images[key] = image;
  })))
    // Все ключи на месте — отдаём собранный объект
    .then(() => images);
};
