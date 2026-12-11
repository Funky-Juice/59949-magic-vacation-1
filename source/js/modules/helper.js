export const animateDigits = (elem, initVal, lastVal, duration) => {
  const fps = 12;
  let startTime = null;
  let lastTime = null;
  let requestId = null;
  let cancelled = false;
  const fpsInterval = 1000 / fps;

  const step = (currentTime) => {
    if (cancelled) {
      return;
    }

    if (!startTime) {
      startTime = currentTime;
      lastTime = currentTime;
    }

    const timePassed = currentTime - lastTime;

    if (timePassed > fpsInterval) {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      elem.innerHTML = Math.floor(progress * (lastVal - initVal) + initVal);

      lastTime = currentTime;

      if (progress >= 1) {
        window.cancelAnimationFrame(requestId);
        requestId = null;
        return;
      }
    }

    requestId = window.requestAnimationFrame(step);
  };

  requestId = window.requestAnimationFrame(step);

  return () => {
    cancelled = true;

    if (requestId !== null) {
      window.cancelAnimationFrame(requestId);
      requestId = null;
    }
  };
};
