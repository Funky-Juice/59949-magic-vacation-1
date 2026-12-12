const IMAGE_SOURCES = {
  // Дальняя ёлка
  treeBack: `img/module-4/win-primary-images/tree%202.png`,
  // Ближняя ёлка
  treeFront: `img/module-4/win-primary-images/tree.png`,
  // Льдина под моржом
  ice: `img/module-4/win-primary-images/ice.png`,
  // Морж
  walrus: `img/module-4/win-primary-images/sea-calf-2.png`,
  // Снежинка
  snowflake: `img/module-4/win-primary-images/snowflake.png`,
  // Самолёт
  plane: `img/module-4/win-primary-images/airplane.png`,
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
