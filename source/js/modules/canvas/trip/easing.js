// Упругий выход: от 0 разгон и затухающие колебания около 1
export const easeOutElastic = (progress) => {
  // Период синуса упругости
  const period = (2 * Math.PI) / 3;

  // В нуле кривая остаётся нулём
  if (progress === 0) {
    return 0;
  }

  // В единице кривая остаётся единицей
  if (progress === 1) {
    return 1;
  }

  // Экспонента гасит синус, сумма сходится к 1
  return Math.pow(2, -10 * progress) * Math.sin((progress * 10 - 0.75) * period) + 1;
};

// Квадратичное замедление: прогресс 0..1 приходит в 1 мягче к концу
export const easeOutQuad = (progress) => 1 - (1 - progress) * (1 - progress);

// Кубическое замедление: прогресс 0..1 ещё дольше держится у начала
export const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

// Синус туда-обратно: медленно у 0 и у 1, быстрее в середине
export const easeInOutSine = (progress) => -(Math.cos(Math.PI * progress) - 1) / 2;

// Обрезаем число в диапазон 0..1
const clamp01 = (value) => Math.min(Math.max(value, 0), 1);

// До задержки прогресс 0, после конца отрезка 1
export const segment = (elapsed, delay, duration) => clamp01((elapsed - delay) / duration);
