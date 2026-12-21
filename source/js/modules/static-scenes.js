const STATIC_SCENES_CLASS = `static-scenes`;
const STATIC_SCENES_PARAM = `static-scenes`;
const WEAK_GPU = `Mali-G57`;
const HIDDEN_CLASS = `animation-screen--hidden`;
const SCENE_SCREENS = [`top`, `story`];

let staticScenes = null;

const hasStaticScenesParam = () => {
  const params = new URLSearchParams(window.location.search);

  return params.get(STATIC_SCENES_PARAM) === `1`;
};

const getRendererName = () => {
  const canvas = document.createElement(`canvas`);
  const gl = canvas.getContext(`webgl`) || canvas.getContext(`experimental-webgl`);

  if (!gl) {
    return ``;
  }

  const debugInfo = gl.getExtension(`WEBGL_debug_renderer_info`);
  const renderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || ``) : ``;
  const loseContext = gl.getExtension(`WEBGL_lose_context`);

  if (loseContext) {
    loseContext.loseContext();
  }

  return renderer;
};

const detectStaticScenes = () => {
  if (hasStaticScenesParam()) {
    return true;
  }

  return getRendererName().indexOf(WEAK_GPU) !== -1;
};

export const isStaticScenes = () => {
  if (staticScenes === null) {
    staticScenes = detectStaticScenes();
  }

  return staticScenes;
};

export const initStaticScenes = () => {
  const container = document.querySelector(`.animation-screen`);

  document.body.classList.add(STATIC_SCENES_CLASS);

  const syncVisibility = (screenName) => {
    if (!container) {
      return;
    }

    if (SCENE_SCREENS.indexOf(screenName) !== -1) {
      container.classList.remove(HIDDEN_CLASS);
      return;
    }

    container.classList.add(HIDDEN_CLASS);
  };

  document.body.addEventListener(`screenChanged`, (evt) => {
    syncVisibility(evt.detail.screenName);
  });
};
