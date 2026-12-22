import {initSVGAnimation, animatePrizesCount, stopPrizesAnimation, isPrizesAnimationComplete} from './prizes-svg';
import textTransform from './text-transform';
import slider from './slider';
import gameTimer from './game-timer';
import {startSonyaAnimation, endSonyaAnimation} from './sonya-animation';
import {hideGameResults} from './result';
import {resetChat, stopChatSession} from './chat';

slider();

export default () => {
  let prizesRevealId = 0;

  const revealPrizesVisited = (screen) => {
    const revealId = prizesRevealId + 1;
    prizesRevealId = revealId;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (revealId !== prizesRevealId) {
          return;
        }

        screen.classList.add(`is-visited`);
      });
    });
  };

  document.body.addEventListener(`screenChanged`, (evt) => {
    if (gameTimer.requestId) {
      gameTimer.destroy();
    }

    if (evt.detail.screenName !== `game`) {
      endSonyaAnimation();
      stopChatSession();
      hideGameResults();
      gameTimer.reset();
    }

    if (evt.detail.screenName !== `prizes`) {
      const prizesScreen = document.getElementById(`prizes`);

      if (prizesScreen && !isPrizesAnimationComplete()) {
        prizesRevealId += 1;
        prizesScreen.classList.remove(`is-visited`);
        stopPrizesAnimation();
      }
    }

    switch (evt.detail.screenName) {
      case `top`:
        textTransform(evt.detail.screenElement, `.intro__title`);
        textTransform(evt.detail.screenElement, `.intro__date`, 1200);
        break;
      case `story`:
        textTransform(evt.detail.screenElement, `.slider__item-title`);
        break;
      case `prizes`:
        textTransform(evt.detail.screenElement, `.prizes__title`);

        if (!evt.detail.screenElement.classList.contains(`is-visited`)) {
          initSVGAnimation();
          animatePrizesCount();
          revealPrizesVisited(evt.detail.screenElement);
        }
        break;
      case `rules`:
        textTransform(evt.detail.screenElement, `.rules__title`);
        break;
      case `game`:
        hideGameResults();
        resetChat();
        gameTimer.init();
        textTransform(evt.detail.screenElement, `.game__title`);
        startSonyaAnimation();
        break;
      default:
        break;
    }
  });
};
