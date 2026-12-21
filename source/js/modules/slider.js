import Swiper from "swiper";
import {isStoryCameraMoving, shouldDelayStoryUi, showStoryRoom} from "./three/scene-3d";

const TEXT_TRANSITION_PROPS = [`opacity`, `transform`];

let storySlider;
let storySliderLocked = false;
let storyLockGeneration = 0;
let storyUnlockCleanup = null;
let storyControlButtons = [];
let storyPagination = null;

const prefersReducedMotion = () => window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;
const STORY_APPROACH_CLASS = `story--approach`;

const getStoryScreen = () => document.getElementById(`story`);

const syncStoryApproachClass = () => {
  const storyScreen = getStoryScreen();

  if (!storyScreen) {
    return;
  }

  if (shouldDelayStoryUi()) {
    storyScreen.classList.add(STORY_APPROACH_CLASS);
    return;
  }

  storyScreen.classList.remove(STORY_APPROACH_CLASS);
};

const clearStoryApproachClass = () => {
  const storyScreen = getStoryScreen();

  if (storyScreen) {
    storyScreen.classList.remove(STORY_APPROACH_CLASS);
  }
};

export const isStorySliderActive = () => Boolean(storySlider);

export const isStorySliderBeginning = () => Boolean(storySlider && storySlider.isBeginning);

export const isStorySliderEnd = () => Boolean(storySlider && storySlider.isEnd);

export const isStorySliderLocked = () => storySliderLocked;

export const slideStoryNext = () => {
  if (storySlider && !storySliderLocked) {
    storySlider.slideNext();
  }
};

export const slideStoryPrev = () => {
  if (storySlider && !storySliderLocked) {
    storySlider.slidePrev();
  }
};

const applyStorySliderLock = () => {
  if (!storySlider) {
    return;
  }

  storySlider.allowSlideNext = !storySliderLocked;
  storySlider.allowSlidePrev = !storySliderLocked;
  storySlider.allowTouchMove = !storySliderLocked;
};

const clearStoryUnlockWait = () => {
  if (storyUnlockCleanup) {
    storyUnlockCleanup();
    storyUnlockCleanup = null;
  }
};

const unlockStorySlider = (generation) => {
  if (generation !== storyLockGeneration) {
    return;
  }

  clearStoryUnlockWait();
  storySliderLocked = false;
  applyStorySliderLock();
};

const getStorySlideTexts = () => {
  if (!storySlider || !storySlider.slides) {
    return [];
  }

  const slides = [storySlider.slides[storySlider.activeIndex]];

  if (storySlider.params.slidesPerView === 2) {
    slides.push(storySlider.slides[storySlider.activeIndex + 1]);
  }

  return slides
      .filter(Boolean)
      .map((slide) => slide.querySelector(`.slider__item-text`))
      .filter(Boolean);
};

const hasCssTransition = (element) => {
  const style = window.getComputedStyle(element);
  const durations = style.transitionDuration.split(`,`).map((value) => Number.parseFloat(value) || 0);
  const delays = style.transitionDelay.split(`,`).map((value) => Number.parseFloat(value) || 0);

  return durations.some((duration, index) => duration + (delays[index] || delays[0] || 0) > 0);
};

const isStoryTextSettled = (element) => Number.parseFloat(window.getComputedStyle(element).opacity) >= 0.99;

const waitForStorySlideText = (generation) => {
  if (prefersReducedMotion()) {
    unlockStorySlider(generation);
    return;
  }

  const storyScreen = document.getElementById(`story`);

  const startTextWait = () => {
    if (generation !== storyLockGeneration) {
      return;
    }

    const texts = getStorySlideTexts().filter(hasCssTransition);

    if (!texts.length || texts.every(isStoryTextSettled)) {
      unlockStorySlider(generation);
      return;
    }

    const pending = new Set();

    texts.forEach((text, index) => {
      TEXT_TRANSITION_PROPS.forEach((property) => {
        pending.add(`${index}:${property}`);
      });
    });

    const onTransitionEnd = (evt) => {
      const textIndex = texts.indexOf(evt.target);

      if (textIndex < 0 || TEXT_TRANSITION_PROPS.indexOf(evt.propertyName) < 0) {
        return;
      }

      pending.delete(`${textIndex}:${evt.propertyName}`);

      if (!pending.size) {
        unlockStorySlider(generation);
      }
    };

    texts.forEach((text) => {
      text.addEventListener(`transitionend`, onTransitionEnd);
    });

    storyUnlockCleanup = () => {
      texts.forEach((text) => {
        text.removeEventListener(`transitionend`, onTransitionEnd);
      });
    };
  };

  if (storyScreen && !storyScreen.classList.contains(`active`)) {
    const observer = new MutationObserver(() => {
      if (!storyScreen.classList.contains(`active`)) {
        return;
      }

      observer.disconnect();
      storyUnlockCleanup = null;
      startTextWait();
    });

    observer.observe(storyScreen, {
      attributes: true,
      attributeFilter: [`class`],
    });
    storyUnlockCleanup = () => {
      observer.disconnect();
    };
    return;
  }

  startTextWait();
};

const waitForStorySliderUnlock = (generation) => {
  if (generation !== storyLockGeneration) {
    return;
  }

  if (isStoryCameraMoving()) {
    const onStoryCameraIdle = () => {
      document.body.removeEventListener(`storyCameraIdle`, onStoryCameraIdle);
      storyUnlockCleanup = null;
      unlockStorySlider(generation);
    };

    document.body.addEventListener(`storyCameraIdle`, onStoryCameraIdle);
    storyUnlockCleanup = () => {
      document.body.removeEventListener(`storyCameraIdle`, onStoryCameraIdle);
    };

    if (!isStoryCameraMoving()) {
      onStoryCameraIdle();
    }

    return;
  }

  waitForStorySlideText(generation);
};

const lockStorySlider = () => {
  storyLockGeneration += 1;
  const generation = storyLockGeneration;

  storySliderLocked = true;
  applyStorySliderLock();
  clearStoryUnlockWait();

  Promise.resolve().then(() => {
    waitForStorySliderUnlock(generation);
  });
};

const onStoryControlClick = (evt) => {
  if (!storySliderLocked) {
    return;
  }

  evt.preventDefault();
  evt.stopPropagation();
  evt.stopImmediatePropagation();
};

const bindStorySliderGuards = () => {
  storyControlButtons = Array.from(document.querySelectorAll(`.js-control-prev, .js-control-next`));
  storyPagination = document.querySelector(`.js-slider .swiper-pagination`);

  storyControlButtons.forEach((button) => {
    button.addEventListener(`click`, onStoryControlClick, true);
  });

  if (storyPagination) {
    storyPagination.addEventListener(`click`, onStoryControlClick, true);
  }
};

const unbindStorySliderGuards = () => {
  storyControlButtons.forEach((button) => {
    button.removeEventListener(`click`, onStoryControlClick, true);
  });
  storyControlButtons = [];

  if (storyPagination) {
    storyPagination.removeEventListener(`click`, onStoryControlClick, true);
    storyPagination = null;
  }
};

const releaseStorySliderLock = () => {
  storyLockGeneration += 1;
  clearStoryUnlockWait();
  storySliderLocked = false;
  unbindStorySliderGuards();
};

export default () => {
  const pageContainer = document.body;

  const setSlider = function () {
    const keepLock = storySliderLocked;

    unbindStorySliderGuards();

    if (storySlider) {
      storySlider.destroy();
    }

    setStoryScene();
    setColorThemeAttr();

    const sliderOptions = {
      pagination: {
        el: `.swiper-pagination`,
        type: `bullets`
      },
      keyboard: {
        enabled: true
      },
      on: {
        slideChange: () => {
          setStoryScene(storySlider.activeIndex);
          setColorThemeAttr(storySlider.activeIndex);
          lockStorySlider();
        },
        resize: () => {
          storySlider.update();
          applyStorySliderLock();
        }
      },
      observer: true,
      observeParents: true
    };

    if (((window.innerWidth / window.innerHeight) < 1) || window.innerWidth < 769) {
      storySlider = new Swiper(`.js-slider`, sliderOptions);
    } else {
      storySlider = new Swiper(`.js-slider`, Object.assign({}, sliderOptions, {
        slidesPerView: 2,
        slidesPerGroup: 2,
        pagination: {
          el: `.swiper-pagination`,
          type: `fraction`
        },
        navigation: {
          nextEl: `.js-control-next`,
          prevEl: `.js-control-prev`,
        }
      }));
    }

    bindStorySliderGuards();
    applyStorySliderLock();

    if (keepLock || isStoryCameraMoving()) {
      lockStorySlider();
    }
  };

  const setStoryScene = (index = 0) => {
    const chapter = Math.floor(index / 2);
    const storyScreen = getStoryScreen();

    if (storyScreen) {
      storyScreen.dataset.storyChapter = String(chapter);
    }

    showStoryRoom(chapter);
  };

  const setColorThemeAttr = (index = 0) => {
    switch (index) {
      case 0:
      case 1:
        pageContainer.dataset.colorTheme = `dark-purple`;
        break;
      case 2:
      case 3:
        pageContainer.dataset.colorTheme = `soft-blue`;
        break;
      case 4:
      case 5:
        pageContainer.dataset.colorTheme = `bright-blue`;
        break;
      case 6:
      case 7:
        pageContainer.dataset.colorTheme = `purple`;
        break;
    }
  };

  let storyActive = false;

  const onResize = () => {
    if (storyActive) {
      setSlider();
    }
  };

  const onScreenChanged = (evt) => {
    if (evt.detail.screenName === `story`) {
      storyActive = true;
      syncStoryApproachClass();
      setSlider();
      lockStorySlider();
      return;
    }

    if (!storyActive) {
      return;
    }

    storyActive = false;
    pageContainer.dataset.colorTheme = ``;
    clearStoryApproachClass();
    releaseStorySliderLock();

    if (storySlider) {
      storySlider.destroy();
      storySlider = null;
    }
  };

  window.addEventListener(`resize`, onResize);
  document.body.addEventListener(`screenChanged`, onScreenChanged);
};
