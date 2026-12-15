# module6-task6. Использование кастомного материала ShaderMaterial для процедурных текстур «Коврика» и «Дороги»

- Номер в программе: 6.35
- Название: Использование кастомного материала ShaderMaterial для процедурных текстур «Коврика» и «Дороги»
- Кабинет: https://up.htmlacademy.ru/animation/1/tasks/28
- Ветка: module6-task6
- Тип: задание

## Текст задания

Задание выполняется в ветке `module6-task6`.

Создать кастомные материалы для окраса объектов «Коврик» и «Дорога» для следующих сцен:

![Комната 1](../raw/images/6.35-scene1.png)

![Комната 3](../raw/images/6.35-scene3.png)

Напишите классы, которые наследуются от `ShaderMaterial`.

Используйте готовый вершинный шейдер `Three.js` для материала, выбранного для варианта отражения Soft из предыдущего задания, без изменений. Возьмите его из исходников `Three.js` в `node_modules/three` (раздел renderers/shaders/ShaderLib) или скачайте из [https://github.com/mrdoob/three.js/tree/master/src/renderers/shaders/ShaderLib](https://github.com/mrdoob/three.js/tree/master/src/renderers/shaders/ShaderLib), если используете последнюю версию `three`.

Скопируйте код фрагментного шейдера того же материала (в том же источнике).

Внесите изменения в фрагментный шейдер, чтобы добиться нужного рисунка на поверхности дороги и ковровой дорожки:

Замените `#include <map_fragment>`, который отвечает за применение текстуры **map** расчетом процедурной текстуры. Для процедурной текстуры добавьте собственные uniform-параметры цветов и плотности рисунка.

На «Коврике» должно быть 4 светлые полосы и 3 тёмные.

В **комнате 1** цвета: **LightPurple** и **AdditionalPurple**.

В **комнате 2** цвета: **ShadowedLightPurple** и **ShadowedAdditionalPurple**.

**White** посередине толщиной 20 из 160 ширины дороги. Цвет покрытия Grey.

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

## Ссылки со страницы задания

- [Проект «Таинственный отпуск»](https://up.htmlacademy.ru/animation/1/project/magic-vacation)
- [Мастер-репозиторий](https://github.com/htmlacademy-animation/59949-magic-vacation-1)
- [Техническое задание](https://up.htmlacademy.ru/animation/1/project/magic-vacation#specification)
