// Кубическое замедление: быстрый старт и длинный хвост у единицы.
export const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

// Кубический разгон: медленный старт и ускорение к концу.
export const easeInCubic = (progress) => progress * progress * progress;

// Синус туда-обратно: мягкий вход и такой же мягкий выход.
export const easeInOutSine = (progress) => -(Math.cos(Math.PI * progress) - 1) / 2;
