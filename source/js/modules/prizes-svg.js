import {animateDigits} from './helper.js';

const SECONDARY_PRIZE_DELAY = 6300;
const ADDITIONAL_PRIZE_DELAY = 8000;
const SECONDARY_PRIZE_DURATION = 500;
const FRAME_MS = 1000 / 12;
// 12 кадров в секунду и смена одного числа короче секунды: 11 кадров — верхняя граница.
const ADDITIONAL_PRIZE_FRAMES = 11;
const ADDITIONAL_PRIZE_DURATION = Math.round(ADDITIONAL_PRIZE_FRAMES * FRAME_MS);
// Запас, чтобы CSS-появление 0.3 с закончилось после смены числа.
const APPEARANCE_MARGIN = 300;
const SECONDARY_PRIZE_START = 1;
const ADDITIONAL_PRIZE_START = 11;

let secondaryTimerId = null;
let additionalTimerId = null;
let completionTimerId = null;
let cancelSecondaryDigits = null;
let cancelAdditionalDigits = null;
let prizesAnimationStarted = false;
let prizesAnimationComplete = false;

const clearPrizeTimers = () => {
  if (secondaryTimerId !== null) {
    clearTimeout(secondaryTimerId);
    secondaryTimerId = null;
  }

  if (additionalTimerId !== null) {
    clearTimeout(additionalTimerId);
    additionalTimerId = null;
  }

  if (completionTimerId !== null) {
    clearTimeout(completionTimerId);
    completionTimerId = null;
  }

  if (cancelSecondaryDigits) {
    cancelSecondaryDigits();
    cancelSecondaryDigits = null;
  }

  if (cancelAdditionalDigits) {
    cancelAdditionalDigits();
    cancelAdditionalDigits = null;
  }
};

const resetPrizeIllustrations = () => {
  const svgObjectsList = document.querySelectorAll(`.prizes__list object`);

  svgObjectsList.forEach((object) => {
    const source = object.getAttribute(`data`);

    if (!source) {
      return;
    }

    object.setAttribute(`data-img-src`, source);
    object.removeAttribute(`data`);
  });
};

const resetPrizeCounts = () => {
  const secondaryPrizeCountElem = document.querySelector(`.prizes__item--cases .prizes__count`);
  const additionalPrizeCountElem = document.querySelector(`.prizes__item--codes .prizes__count`);

  if (secondaryPrizeCountElem) {
    secondaryPrizeCountElem.innerHTML = SECONDARY_PRIZE_START;
  }

  if (additionalPrizeCountElem) {
    additionalPrizeCountElem.innerHTML = ADDITIONAL_PRIZE_START;
  }
};

export const isPrizesAnimationComplete = () => prizesAnimationComplete;

export const stopPrizesAnimation = () => {
  if (prizesAnimationComplete || !prizesAnimationStarted) {
    return;
  }

  clearPrizeTimers();
  prizesAnimationStarted = false;
  resetPrizeCounts();
  resetPrizeIllustrations();
};

export const initSVGAnimation = function () {
  const svgObjectsList = document.querySelectorAll(`.prizes__list object`);

  svgObjectsList.forEach((object) => {
    const imgSrc = object.getAttribute(`data-img-src`);

    if (imgSrc) {
      object.setAttribute(`data`, imgSrc);
      object.removeAttribute(`data-img-src`);
    }
  });
};

export const animatePrizesCount = () => {
  const portrait = window.matchMedia(`(orientation: portrait)`).matches;
  const secondaryPrizeDelay = portrait ? 0 : SECONDARY_PRIZE_DELAY;
  const additionalPrizeDelay = portrait ? 0 : ADDITIONAL_PRIZE_DELAY;

  clearPrizeTimers();
  prizesAnimationStarted = true;
  prizesAnimationComplete = false;

  const secondaryPrizeCountElem = document.querySelector(`.prizes__item--cases .prizes__count`);
  const additionalPrizeCountElem = document.querySelector(`.prizes__item--codes .prizes__count`);

  if (secondaryPrizeCountElem) {
    secondaryPrizeCountElem.innerHTML = SECONDARY_PRIZE_START;

    secondaryTimerId = setTimeout(() => {
      secondaryTimerId = null;
      cancelSecondaryDigits = animateDigits(secondaryPrizeCountElem, SECONDARY_PRIZE_START, 7, SECONDARY_PRIZE_DURATION);
    }, secondaryPrizeDelay);
  }

  if (additionalPrizeCountElem) {
    additionalPrizeCountElem.innerHTML = ADDITIONAL_PRIZE_START;

    additionalTimerId = setTimeout(() => {
      additionalTimerId = null;
      cancelAdditionalDigits = animateDigits(additionalPrizeCountElem, ADDITIONAL_PRIZE_START, 900, ADDITIONAL_PRIZE_DURATION);
    }, additionalPrizeDelay);
  }

  completionTimerId = setTimeout(() => {
    completionTimerId = null;
    cancelSecondaryDigits = null;
    cancelAdditionalDigits = null;
    prizesAnimationComplete = true;
  }, additionalPrizeDelay + ADDITIONAL_PRIZE_DURATION + APPEARANCE_MARGIN);
};
