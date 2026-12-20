// Поставить true, чтобы на «Истории» снова строить теневые карты точечных источников.
const STORY_SHADOWS_ENABLED = false;

let shadowsActive = false;

// MatCap для узких экранов — задание 7. Пока свет нужен, иначе Lambert/Phong гаснут.
const areLightsEnabled = () => true;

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
