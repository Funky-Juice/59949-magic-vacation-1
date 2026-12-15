# module6-task9. Загрузка стен и групп объектов для сцен комнат «Истории», сборка сцен комнат

- Номер в программе: 6.41
- Название: Загрузка стен и групп объектов для сцен комнат «Истории», сборка сцен комнат
- Кабинет: https://up.htmlacademy.ru/animation/1/tasks/31
- Ветка: module6-task9
- Тип: задание

## Текст задания

Задание выполняется в ветке `module6-task9`.

Необходимо загрузить модели объектов и групп объектов и собрать сцены комнат «Истории».

Загрузите архив с моделями статичных объектов и объектов для анимации [rooms-scenes](https://up.htmlacademy.ru/assets/intensives/animation/1/tasks/archives/rooms-scenes.zip).

На сценах личного проекта размеры элементов нужно подобрать примерно согласно [видео-референсу](https://up.htmlacademy.ru/assets/intensives/animation/1/tasks/archives/AnimationRef_1280x720.mp4.zip) и [скриншотам сцен](https://up.htmlacademy.ru/assets/intensives/animation/1/tasks/archives/scene_scrs.zip). В реальных проектах для сокращения времени разработки и времени коммуникации между разработчиков и дизайнером такое допускается. Если в каком-то задании крайне важно соблюсти четкие размеры, они будут даны в схемах, как в первом задании с объектами, состоящими из параметрических.

![Комната 1](../raw/images/6.41-scene1.png)

![Комната 2](../raw/images/6.41-scene2.png)

![Комната 3](../raw/images/6.41-scene3.png)

![Комната 4](../raw/images/6.41-scene4.png)

Для каждой комнаты создайте класс, который наследуется от или создаёт `Group` и инкапсулирует сборку всех статичных объектов в сцены комнат. Предусмотрите метод, который добавляет дополнительные объекты на сцены комнат, например, `addObject`.

Следующие объекты нужно выполнить в отдельных классах и добавлять в комнаты методом addObject, чтобы далее добавить в классы их анимацию: «Собака», «Компас», «ИИ Соня» и др.

### 1. Стены и пол

Загрузите модель стен из архива `common/WallCornerUnit.obj`.

Высота — 1000,
Ширина — 1350,
Толщина одной стены — 57.

Поместите в каждую комнату угол стены и добавьте в качестве пола сектор круга.

#### Материалы

Все материалы стен и поля типа Soft, если не указано иное. Цвета ниже.

Комната 1 с собакой

- стена — Purple
- пол — DarkPurple

Комната 2 с пирамидой и кактусом

- стена — Blue, тип Basic
- пол — BrightBlue

Комната 3 с компасом

- стена — SkyLightBlue
- пол — MountainBlue

Комната 4 с ИИ Соня

- стена — ShadowedPurple, тип Basic
- пол — ShadowedDarkPurple

#### Положение комнаты и камеры

Group комнаты для работы над содержимым разверните на `45deg`. А камеру поместите на расстоянии 2550 от положения Group комнаты и на высоте 800. Наклоните камеру на `15deg` вниз.

#### Словарь цветов:

| Название | RGB |
| --- | --- |
| Blue | `rgb(51, 113, 235)` |
| BrightBlue | `rgb(47, 58, 201)` |
| LightBlue | `rgb(150, 176, 243)` |
| DarkBlue | `rgb(12, 49, 112)` |
| SkyLightBlue | `rgb(161, 200, 240)` |
| MountainBlue | `rgb(101, 152, 219)` |
| DominantRed | `rgb(255, 32, 66)` |
| LightDominantRed | `rgb(255, 105, 120)` |
| ShadowedDominantRed | `rgb(124, 26, 48)` |
| Purple | `rgb(163, 118, 235)` |
| BrightPurple | `rgb(118, 76, 225)` |
| LightPurple | `rgb(194, 153, 225)` |
| AdditionalPurple | `rgb(119, 85, 189)` |
| DarkPurple | `rgb(76, 49, 121)` |
| ShadowedPurple | `rgb(75, 50, 116)` |
| ShadowedBrightPurple | `rgb(56, 37, 108)` |
| ShadowedLightPurple | `rgb(77, 53, 106)` |
| ShadowedAdditionalPurple | `rgb(55, 38, 89)` |
| ShadowedDarkPurple | `rgb(49, 42, 71)` |
| Grey | `rgb(118, 125, 143)` |
| MetalGrey | `rgb(126, 141, 164)` |
| Orange | `rgb(230, 80, 0)` |
| Green | `rgb(0, 210, 134)` |
| White | `rgb(255, 255, 255)` |
| SnowColor | `rgb(182, 206, 240)` |

### 2. Группы статичных объектов

Загрузите группы статичных объектов в формате gLTF:

- `scenesStatic/scene1-static-output-1.gltf`

![Группа статичных объектов комнаты 1](../raw/images/6.41-scene1-static-output-1.png)

- `scenesStatic/scene2-static-output-1.gltf`

![Группа статичных объектов комнаты 2](../raw/images/6.41-scene2-static-output-1.png)

- `scenesStatic/scene3-static-output-1.gltf`

![Группа статичных объектов комнаты 3](../raw/images/6.41-scene3-static-output-1.png)

- `scenesStatic/scene4-static-output-1.gltf`

![Группа статичных объектов комнаты 4](../raw/images/6.41-scene4-static-output-1.png)

В случае если возникли сложности с отображением текстуры карты, поставьте её «вручную»:

- название объекта `"Map"`.
- текстуру скачайте из архива с текстурами [textures](https://up.htmlacademy.ru/assets/intensives/animation/1/tasks/archives/textures.zip)

![Текстура карты](../raw/images/6.41-map-texture-1024x512.jpg)

### 3. Группы статичных объектов

Дополните сцены комнат объектами, выполненными в предыдущих заданиях в соотвествии с макетами выше.

## Ссылки со страницы задания

- [Проект «Таинственный отпуск»](https://up.htmlacademy.ru/animation/1/project/magic-vacation)
- [Мастер-репозиторий](https://github.com/htmlacademy-animation/59949-magic-vacation-1)
- [Техническое задание](https://up.htmlacademy.ru/animation/1/project/magic-vacation#specification)
