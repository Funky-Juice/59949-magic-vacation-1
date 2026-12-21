import throttle from 'lodash/throttle';
import {
  isStorySliderActive,
  isStorySliderBeginning,
  isStorySliderEnd,
  isStorySliderLocked,
  slideStoryNext,
  slideStoryPrev,
} from './slider';

export default class FullPageScroll {
  constructor() {
    this.THROTTLE_TIMEOUT = 1000;
    this.scrollFlag = true;
    this.timeout = null;

    this.screenElements = document.querySelectorAll(`.screen:not(.screen--result)`);
    this.menuElements = document.querySelectorAll(`.page-header__menu .js-menu-link`);

    this.activeScreen = 0;
    this.visibilityReady = false;
    this.onScrollHandler = this.onScroll.bind(this);
    this.onUrlHashChengedHandler = this.onUrlHashChanged.bind(this);
  }

  init() {
    document.addEventListener(`wheel`, throttle(this.onScrollHandler, this.THROTTLE_TIMEOUT, {trailing: false}));
    window.addEventListener(`popstate`, this.onUrlHashChengedHandler);
    window.addEventListener(`hashchange`, this.onUrlHashChengedHandler);

    this.onUrlHashChanged();
  }

  onScroll(evt) {
    if (this.scrollFlag) {
      const storyChapterChanged = this.scrollStoryChapter(evt.deltaY);

      if (!storyChapterChanged) {
        const previousScreen = this.activeScreen;
        this.reCalculateActiveScreenPosition(evt.deltaY);
        if (previousScreen !== this.activeScreen) {
          this.changePageDisplay();
        }
      }
    }
    this.scrollFlag = false;
    if (this.timeout !== null) {
      clearTimeout(this.timeout);
    }
    this.timeout = setTimeout(() => {
      this.timeout = null;
      this.scrollFlag = true;
    }, this.THROTTLE_TIMEOUT);
  }

  onUrlHashChanged() {
    const newIndex = Array.from(this.screenElements).findIndex((screen) => location.hash.slice(1) === screen.id);
    const nextScreen = (newIndex < 0) ? 0 : newIndex;

    if (this.visibilityReady && nextScreen === this.activeScreen) {
      return;
    }

    this.activeScreen = nextScreen;
    this.changePageDisplay();
  }

  changePageDisplay() {
    this.changeVisibilityDisplay();
    this.changeActiveMenuItem();
    this.emitChangeDisplayEvent();
  }

  changeVisibilityDisplay() {
    this.screenElements.forEach((screen) => {
      screen.classList.add(`screen--hidden`);
      screen.classList.remove(`active`);
    });
    const activeScreen = this.screenElements[this.activeScreen];
    activeScreen.classList.remove(`screen--hidden`);
    this.syncScreenHash(activeScreen.id);
    this.visibilityReady = true;
    setTimeout(() => {
      if (this.screenElements[this.activeScreen] === activeScreen) {
        activeScreen.classList.add(`active`);
      }
    }, 100);
  }

  syncScreenHash(screenId) {
    const hash = `#${screenId}`;

    if (location.hash === hash) {
      return;
    }

    if (location.hash) {
      history.pushState(null, ``, hash);
    } else {
      history.replaceState(null, ``, hash);
    }
  }

  changeActiveMenuItem() {
    const activeItem = Array.from(this.menuElements).find((item) => item.dataset.href === this.screenElements[this.activeScreen].id);
    if (activeItem) {
      this.menuElements.forEach((item) => item.classList.remove(`active`));
      activeItem.classList.add(`active`);
    }
  }

  emitChangeDisplayEvent() {
    const event = new CustomEvent(`screenChanged`, {
      detail: {
        'screenId': this.activeScreen,
        'screenName': this.screenElements[this.activeScreen].id,
        'screenElement': this.screenElements[this.activeScreen]
      }
    });

    document.body.dispatchEvent(event);
  }

  scrollStoryChapter(delta) {
    const screen = this.screenElements[this.activeScreen];

    if (!screen || screen.id !== `story` || !isStorySliderActive()) {
      return false;
    }

    if (isStorySliderLocked()) {
      return true;
    }

    if (delta > 0) {
      if (isStorySliderEnd()) {
        return false;
      }

      slideStoryNext();
      return true;
    }

    if (isStorySliderBeginning()) {
      return false;
    }

    slideStoryPrev();
    return true;
  }

  reCalculateActiveScreenPosition(delta) {
    if (delta > 0) {
      this.activeScreen = Math.min(this.screenElements.length - 1, ++this.activeScreen);
    } else {
      this.activeScreen = Math.max(0, --this.activeScreen);
    }
  }
}
