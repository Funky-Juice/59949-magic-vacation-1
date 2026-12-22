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
    this.chatWheelFallback = null;
    this.onScrollHandler = this.onScroll.bind(this);
    this.onWheelHandler = this.onWheel.bind(this);
    this.onUrlHashChengedHandler = this.onUrlHashChanged.bind(this);
  }

  init() {
    this.onScrollThrottledHandler = throttle(this.onScrollHandler, this.THROTTLE_TIMEOUT, {trailing: false});
    document.addEventListener(`wheel`, this.onWheelHandler);
    window.addEventListener(`popstate`, this.onUrlHashChengedHandler);
    window.addEventListener(`hashchange`, this.onUrlHashChengedHandler);

    this.onUrlHashChanged();
  }

  onWheel(evt) {
    if (this.scrollChatIfNeeded(evt)) {
      return;
    }

    this.onScrollThrottledHandler(evt);
  }

  onScroll(evt) {
    if (this.scrollChatIfNeeded(evt)) {
      return;
    }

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

  getChatBodyFromWheelEvent(evt) {
    const eventTarget = evt.target instanceof Element ? evt.target : evt.target.parentElement;

    if (!eventTarget) {
      return null;
    }

    return eventTarget.closest(`.js-chat, .chat__body`);
  }

  getWheelDeltaY(evt, chatBody) {
    if (evt.deltaMode === 1) {
      return evt.deltaY * 16;
    }

    if (evt.deltaMode === 2) {
      return evt.deltaY * chatBody.clientHeight;
    }

    return evt.deltaY;
  }

  scrollChatIfNeeded(evt) {
    const chatBody = this.getChatBodyFromWheelEvent(evt);

    if (!chatBody) {
      return false;
    }

    this.scrollChatBody(chatBody, evt);
    return true;
  }

  scrollChatBody(chatBody, evt) {
    const delta = this.getWheelDeltaY(evt, chatBody);

    if (!delta) {
      return;
    }

    if (!this.chatWheelFallback) {
      this.chatWheelFallback = {
        chatBody,
        startScrollTop: chatBody.scrollTop,
        pendingDelta: 0,
      };

      requestAnimationFrame(() => {
        const fallback = this.chatWheelFallback;
        this.chatWheelFallback = null;

        if (!fallback) {
          return;
        }

        if (fallback.chatBody.scrollTop === fallback.startScrollTop) {
          fallback.chatBody.scrollTop = fallback.startScrollTop + fallback.pendingDelta;
        }
      });
    }

    this.chatWheelFallback.pendingDelta += delta;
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
