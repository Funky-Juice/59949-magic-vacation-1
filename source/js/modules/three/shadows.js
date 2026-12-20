// Поставить true, чтобы на «Истории» снова строить теневые карты точечных источников.
const STORY_SHADOWS_ENABLED = false;

let shadowsActive = false;

const MOBILE_MAX_WIDTH = 769;

const isNarrowScreen = () => window.innerWidth < MOBILE_MAX_WIDTH;

const areLightsEnabled = () => !isNarrowScreen();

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

export {
  areLightsEnabled,
  areStoryShadowsEnabled,
  isNarrowScreen,
  setMeshShadows,
  setShadowsActive,
};
