import {startTripScene, stopTripScene} from './canvas/trip/index.js';
import {startLoseScene, stopLoseScene} from './canvas/lose/index.js';
import {startSonyaAnimation, endSonyaAnimation} from './sonya-animation';
import gameTimer from './game-timer';
import {resetChat, stopChatSession} from './chat';
import {hideResultPopup} from './form';

const RESULT_TRIP = `result`;
const RESULT_SUITCASE = `result2`;
const RESULT_LOSE = `result3`;
const RESULT_IDS = [RESULT_TRIP, RESULT_SUITCASE, RESULT_LOSE];
const SONYA_LEAVE_DURATION = 650;
const RESULT_SHOW_DELAY = 100;
const TRANSITIONING_OUT_CLASS = `game--transitioning-out`;
const GAME_RESULT_EVENT = `gameResult`;

const prefersReducedMotion = () => window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;

const showResultEls = document.querySelectorAll(`.js-show-result`);
const results = document.querySelectorAll(`.screen--result`);
const gameRoot = document.querySelector(`.game`);
const playBtn = document.querySelector(`.js-play`);

let showTimerId = null;
let leaveTimerId = null;

const clearShowTimer = () => {
  if (showTimerId !== null) {
    window.clearTimeout(showTimerId);
    showTimerId = null;
  }
};

const clearLeaveTimer = () => {
  if (leaveTimerId !== null) {
    window.clearTimeout(leaveTimerId);
    leaveTimerId = null;
  }
};

const getResultElement = (target) => Array.from(results).find((element) => element.id === target);

const hideResultScreens = () => {
  clearShowTimer();

  Array.from(results).forEach((element) => {
    element.classList.remove(`screen--show`);
    element.classList.add(`screen--hidden`);
  });

  stopTripScene();
  stopLoseScene();
};

const setGameTransitioningOut = (isTransitioning) => {
  if (!gameRoot) {
    return;
  }

  if (isTransitioning) {
    gameRoot.classList.add(TRANSITIONING_OUT_CLASS);
    return;
  }

  gameRoot.classList.remove(TRANSITIONING_OUT_CLASS);
};

const revealResultScreen = (target) => {
  const targetElement = getResultElement(target);

  if (!targetElement) {
    return;
  }

  targetElement.classList.remove(`screen--hidden`);
  showTimerId = window.setTimeout(() => {
    showTimerId = null;
    targetElement.classList.add(`screen--show`);

    if (target === RESULT_TRIP) {
      startTripScene();
    }

    if (target === RESULT_LOSE) {
      startLoseScene();
    }
  }, prefersReducedMotion() ? 0 : RESULT_SHOW_DELAY);
};

export const hideGameResults = () => {
  clearLeaveTimer();
  hideResultPopup();
  hideResultScreens();
  setGameTransitioningOut(false);
};

export const showGameResult = (target) => {
  if (RESULT_IDS.indexOf(target) === -1 || !getResultElement(target)) {
    return;
  }

  gameTimer.destroy();
  stopChatSession();
  hideResultScreens();
  setGameTransitioningOut(true);
  endSonyaAnimation();

  const leaveDuration = prefersReducedMotion() ? 0 : SONYA_LEAVE_DURATION;

  clearLeaveTimer();
  leaveTimerId = window.setTimeout(() => {
    leaveTimerId = null;
    revealResultScreen(target);
  }, leaveDuration);
};

const startGameSession = () => {
  hideGameResults();
  resetChat();
  gameTimer.init();
  startSonyaAnimation();
};

export default () => {
  if (!results.length) {
    return;
  }

  gameTimer.onComplete = () => {
    showGameResult(RESULT_LOSE);
  };

  document.body.addEventListener(GAME_RESULT_EVENT, (evt) => {
    if (evt.detail && evt.detail.target) {
      showGameResult(evt.detail.target);
    }
  });

  for (let i = 0; i < showResultEls.length; i++) {
    showResultEls[i].addEventListener(`click`, () => {
      const target = showResultEls[i].getAttribute(`data-target`);
      showGameResult(target);
    });
  }

  if (playBtn) {
    playBtn.addEventListener(`click`, () => {
      startGameSession();
    });
  }
};
