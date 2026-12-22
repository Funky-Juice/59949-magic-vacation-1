const APPEAR_DURATION = 650;
const APPEAR_DELAY = 300;
const APPEAR_EASING = `cubic-bezier(0.17, 0.17, 0.37, 1)`;
const IDLE_DURATION = 1400;
const IDLE_EASING = `ease-in-out`;

const APPEAR_KEYFRAMES = [
  {transform: `translate(400px, 300px) rotate(-22deg) scale(0.3)`},
  {transform: `translate(0, 0) rotate(0) scale(1)`},
];

const IDLE_KEYFRAMES = [
  {transform: `translateY(0)`},
  {transform: `translateY(-30px)`},
];

const prefersReducedMotion = () => window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;

let appearAnimation = null;
let idleAnimation = null;

const getSonyaElement = () => document.querySelector(`.screen__sonya`);

const stopIdleAnimation = () => {
  if (!idleAnimation) {
    return;
  }

  idleAnimation.cancel();
  idleAnimation = null;
};

const stopAppearAnimation = () => {
  if (!appearAnimation) {
    return;
  }

  appearAnimation.onfinish = null;
  appearAnimation.cancel();
  appearAnimation = null;
};

const startIdleAnimation = (sonyaElement) => {
  stopIdleAnimation();

  idleAnimation = sonyaElement.animate(IDLE_KEYFRAMES, {
    duration: IDLE_DURATION,
    easing: IDLE_EASING,
    direction: `alternate`,
    iterations: Infinity,
  });
};

export const startSonyaAnimation = () => {
  const sonyaElement = getSonyaElement();

  if (!sonyaElement) {
    return;
  }

  stopIdleAnimation();
  stopAppearAnimation();

  appearAnimation = sonyaElement.animate(APPEAR_KEYFRAMES, {
    duration: APPEAR_DURATION,
    delay: APPEAR_DELAY,
    easing: APPEAR_EASING,
    fill: `forwards`,
  });

  if (prefersReducedMotion()) {
    appearAnimation.finish();
    return;
  }

  appearAnimation.onfinish = () => {
    startIdleAnimation(sonyaElement);
  };
};

export const endSonyaAnimation = () => {
  const sonyaElement = getSonyaElement();

  if (!sonyaElement) {
    return;
  }

  stopIdleAnimation();

  if (prefersReducedMotion()) {
    stopAppearAnimation();
    return;
  }

  if (!appearAnimation || appearAnimation.playbackRate < 0) {
    return;
  }

  appearAnimation.onfinish = () => {
    stopAppearAnimation();
  };
  appearAnimation.reverse();
};
