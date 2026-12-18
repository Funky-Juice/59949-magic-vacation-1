// Кубическое замедление: быстрый старт и длинный хвост у единицы.
export const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

// Кубический разгон: медленный старт и ускорение к концу.
export const easeInCubic = (progress) => progress * progress * progress;

// Кубический проход: полого у краёв и круче синуса в середине.
export const easeInOutCubic = (progress) => {
  if (progress < 0.5) {
    return 4 * progress * progress * progress;
  }

  return 1 - Math.pow(-2 * progress + 2, 3) / 2;
};

// Синус туда-обратно: мягкий вход и такой же мягкий выход.
export const easeInOutSine = (progress) => -(Math.cos(Math.PI * progress) - 1) / 2;
