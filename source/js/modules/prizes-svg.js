import {animateDigits} from './helper.js';

const SECONDARY_PRIZE_DELAY = 6300;
const ADDITIONAL_PRIZE_DELAY = 8000;
const SECONDARY_PRIZE_DURATION = 500;
const FRAME_MS = 1000 / 12;
// 12 кадров в секунду и смена одного числа короче секунды: 11 кадров — верхняя граница.
const ADDITIONAL_PRIZE_FRAMES = 11;
const ADDITIONAL_PRIZE_DURATION = Math.round(ADDITIONAL_PRIZE_FRAMES * FRAME_MS);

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

  const secondaryPrizeCountElem = document.querySelector(`.prizes__item--cases .prizes__count`);
  const additionalPrizeCountElem = document.querySelector(`.prizes__item--codes .prizes__count`);

  if (secondaryPrizeCountElem) {
    const initVal = 1;
    secondaryPrizeCountElem.innerHTML = initVal;

    setTimeout(() => {
      animateDigits(secondaryPrizeCountElem, initVal, 7, SECONDARY_PRIZE_DURATION);
    }, secondaryPrizeDelay);
  }

  if (additionalPrizeCountElem) {
    const initVal = 11;
    additionalPrizeCountElem.innerHTML = initVal;

    setTimeout(() => {
      animateDigits(additionalPrizeCountElem, initVal, 900, ADDITIONAL_PRIZE_DURATION);
    }, additionalPrizeDelay);
  }
};
