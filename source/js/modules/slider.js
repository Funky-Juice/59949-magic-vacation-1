import Swiper from "swiper";
import {showScene} from "./three/scene-planes";
import {showStoryRoom} from "./three/scene-3d";

let storySlider;

export const isStorySliderActive = () => Boolean(storySlider);

export const isStorySliderBeginning = () => Boolean(storySlider && storySlider.isBeginning);

export const isStorySliderEnd = () => Boolean(storySlider && storySlider.isEnd);

export const slideStoryNext = () => {
  if (storySlider) {
    storySlider.slideNext();
  }
};

export const slideStoryPrev = () => {
  if (storySlider) {
    storySlider.slidePrev();
  }
};

export default () => {
  const pageContainer = document.body;

  const setSlider = function () {
    if (storySlider) {
      storySlider.destroy();
    }

    setStoryScene();
    setColorThemeAttr();

    if (((window.innerWidth / window.innerHeight) < 1) || window.innerWidth < 769) {
      storySlider = new Swiper(`.js-slider`, {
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
          },
          resize: () => {
            storySlider.update();
          }
        },
        observer: true,
        observeParents: true
      });
    } else {
      storySlider = new Swiper(`.js-slider`, {
        slidesPerView: 2,
        slidesPerGroup: 2,
        pagination: {
          el: `.swiper-pagination`,
          type: `fraction`
        },
        navigation: {
          nextEl: `.js-control-next`,
          prevEl: `.js-control-prev`,
        },
        keyboard: {
          enabled: true
        },
        on: {
          slideChange: () => {
            setStoryScene(storySlider.activeIndex);
            setColorThemeAttr(storySlider.activeIndex);
          },
          resize: () => {
            storySlider.update();
          }
        },
        observer: true,
        observeParents: true
      });
    }
  };

  const setStoryScene = (index = 0) => {
    const chapter = Math.floor(index / 2);

    showScene(chapter + 1);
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
      setSlider();
      return;
    }

    if (!storyActive) {
      return;
    }

    storyActive = false;
    pageContainer.dataset.colorTheme = ``;

    if (storySlider) {
      storySlider.destroy();
      storySlider = null;
    }
  };

  window.addEventListener(`resize`, onResize);
  document.body.addEventListener(`screenChanged`, onScreenChanged);
};
