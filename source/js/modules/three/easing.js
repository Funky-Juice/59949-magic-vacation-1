// Кубическое замедление: быстрый старт и длинный хвост у единицы.
export const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);
