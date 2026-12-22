const SESSION_DURATION_MS = 5 * 60 * 1000;
const SECOND_MS = 1000;
const MINUTE_SECONDS = 60;
const TIME_PAD_LENGTH = 2;
const TIME_PAD_FILL = `0`;

const padTimeUnit = (value) => `${TIME_PAD_FILL}${value}`.slice(-TIME_PAD_LENGTH);

class Timer {
  constructor() {
    this._timerContainer = document.querySelector(`.game__counter`);
    this._minutesElement = null;
    this._secondsElement = null;
    this._sessionStartedAt = 0;
    this._requestId = null;
    this._isRunning = false;
    this._drawHandler = this._draw.bind(this);
    this.onComplete = null;

    this._resolveDisplayElements();
    this._render(SESSION_DURATION_MS);
  }

  get requestId() {
    return this._requestId;
  }

  init() {
    this.destroy();
    this._resolveDisplayElements();
    this._sessionStartedAt = Date.now();
    this._isRunning = true;
    this._render(SESSION_DURATION_MS);
    this._requestId = window.requestAnimationFrame(this._drawHandler);
  }

  destroy() {
    this._isRunning = false;

    if (this._requestId !== null) {
      window.cancelAnimationFrame(this._requestId);
      this._requestId = null;
    }
  }

  reset() {
    this.destroy();
    this._resolveDisplayElements();
    this._render(SESSION_DURATION_MS);
  }

  _draw() {
    if (!this._isRunning) {
      return;
    }

    const remainingMs = SESSION_DURATION_MS - (Date.now() - this._sessionStartedAt);

    this._render(remainingMs);

    if (remainingMs <= 0) {
      this.destroy();
      this._render(0);

      if (typeof this.onComplete === `function`) {
        this.onComplete();
      }

      return;
    }

    this._requestId = window.requestAnimationFrame(this._drawHandler);
  }

  _resolveDisplayElements() {
    if (!this._timerContainer) {
      this._timerContainer = document.querySelector(`.game__counter`);
    }

    if (!this._timerContainer) {
      this._minutesElement = null;
      this._secondsElement = null;
      return;
    }

    this._minutesElement = this._timerContainer.querySelector(`.game__counter-minutes`);
    this._secondsElement = this._timerContainer.querySelector(`.game__counter-seconds`);

    if (this._minutesElement && this._secondsElement) {
      return;
    }

    const fallbackSpans = this._timerContainer.querySelectorAll(`span`);

    if (fallbackSpans.length >= 2) {
      this._minutesElement = fallbackSpans[0];
      this._secondsElement = fallbackSpans[1];
    }
  }

  _render(remainingMs) {
    const safeRemainingMs = Math.max(0, remainingMs);
    const totalSeconds = Math.floor(safeRemainingMs / SECOND_MS);
    const minutes = Math.floor(totalSeconds / MINUTE_SECONDS);
    const seconds = totalSeconds - minutes * MINUTE_SECONDS;
    const minutesText = padTimeUnit(minutes);
    const secondsText = padTimeUnit(seconds);

    if (this._minutesElement && this._secondsElement) {
      this._minutesElement.textContent = minutesText;
      this._secondsElement.textContent = secondsText;
      return;
    }

    if (this._timerContainer) {
      this._timerContainer.textContent = `${minutesText}:${secondsText}`;
    }
  }
}

const gameTimer = new Timer();

export default gameTimer;
