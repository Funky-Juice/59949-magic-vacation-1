const NARROW_SCREEN_WIDTH = 769;
const WEAK_DEVICE_MEMORY = 2;
const WEAK_DEVICE_CORES = 2;
// Поставить true, чтобы на «Истории» снова строить теневые карты точечных источников.
const STORY_SHADOWS_ENABLED = false;

let shadowsActive = false;

const isNarrowScreen = () => window.innerWidth < NARROW_SCREEN_WIDTH;

const isWeakDevice = () => {
  const {deviceMemory, hardwareConcurrency} = navigator;

  return (typeof deviceMemory === `number` && deviceMemory <= WEAK_DEVICE_MEMORY)
    || (typeof hardwareConcurrency === `number` && hardwareConcurrency <= WEAK_DEVICE_CORES);
};

const areLightsEnabled = () => !isNarrowScreen() && !isWeakDevice();

const areStoryShadowsEnabled = () => STORY_SHADOWS_ENABLED && areLightsEnabled();

const setShadowsActive = (enabled) => {
  shadowsActive = enabled;
};

const setMeshShadows = (object) => {
  if (!object || typeof object.traverse !== `function`) {
    return;
  }

  object.traverse((child) => {
    if (!child.isMesh) {
      return;
    }

    child.castShadow = shadowsActive;
    child.receiveShadow = shadowsActive;
  });
};

export {areLightsEnabled, areStoryShadowsEnabled, setMeshShadows, setShadowsActive};
