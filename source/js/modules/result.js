import {startTripScene, stopTripScene} from './canvas/trip/index.js';
import {startLoseScene, stopLoseScene} from './canvas/lose/index.js';
import {startSonyaAnimation, endSonyaAnimation} from './sonya-animation';

export default () => {
  const showResultEls = document.querySelectorAll(`.js-show-result`);
  const results = document.querySelectorAll(`.screen--result`);
  let showTimerId = null;

  if (!results.length) {
    return;
  }

  const hideResults = () => {
    if (showTimerId !== null) {
      clearTimeout(showTimerId);
      showTimerId = null;
    }

    [].slice.call(results).forEach(function (el) {
      el.classList.remove(`screen--show`);
      el.classList.add(`screen--hidden`);
    });
    stopTripScene();
    stopLoseScene();
  };

  for (let i = 0; i < showResultEls.length; i++) {
    showResultEls[i].addEventListener(`click`, function () {
      const target = showResultEls[i].getAttribute(`data-target`);

      hideResults();
      endSonyaAnimation();

      const targetEl = [].slice.call(results).filter(function (el) {
        return el.getAttribute(`id`) === target;
      })[0];

      if (!targetEl) {
        return;
      }

      targetEl.classList.remove(`screen--hidden`);
      showTimerId = setTimeout(function () {
        showTimerId = null;
        targetEl.classList.add(`screen--show`);

        if (target === `result`) {
          startTripScene();
        }

        if (target === `result3`) {
          startLoseScene();
        }
      }, 100);
    });
  }

  const playBtn = document.querySelector(`.js-play`);

  if (playBtn) {
    playBtn.addEventListener(`click`, function () {
      hideResults();
      startSonyaAnimation();
      document.getElementById(`messages`).innerHTML = ``;
      document.getElementById(`message-field`).focus();
    });
  }
};
