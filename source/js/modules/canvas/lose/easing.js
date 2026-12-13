// Кубическое замедление: прогресс 0..1 быстрый в начале и дольше держится у конца
export const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

// Кубический разгон: прогресс 0..1 медленный в начале и быстрый к концу
export const easeInCubic = (progress) => progress * progress * progress;

// Обрезаем число в диапазон 0..1
const clamp01 = (value) => Math.min(Math.max(value, 0), 1);

// До задержки прогресс 0, после конца отрезка 1, между краями ход линейный
export const segment = (elapsed, delay, duration) => clamp01((elapsed - delay) / duration);
