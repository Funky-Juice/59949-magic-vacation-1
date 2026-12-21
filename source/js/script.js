// modules
import mobileHeight from './modules/mobile-height-adjust.js';
import menu from './modules/menu.js';
import footer from './modules/footer.js';
import chat from './modules/chat.js';
import result from './modules/result.js';
import form from './modules/form.js';
import social from './modules/social.js';
import screenChangeHandler from './modules/screen-change-handler';
import FullPageScroll from './modules/full-page-scroll';
import resultsScreenSetSVGAttr from './modules/results-svg';
import {initTripScene} from './modules/canvas/trip/index.js';
import {initLoseScene} from './modules/canvas/lose/index.js';
import {preloadAssets} from './modules/three/assets';
import Scene3D from './modules/three/scene-3d';
import {initStaticScenes, isStaticScenes} from './modules/static-scenes';

// init modules
mobileHeight();
menu();
footer();
chat();
result();
form();
social();
screenChangeHandler();
resultsScreenSetSVGAttr();
initTripScene();
initLoseScene();

const preloader = document.querySelector(`.js-preloader`);
const preloaderPercent = document.querySelector(`.js-preloader-percent`);

const setPreloaderProgress = (percent) => {
  if (!preloaderPercent) {
    return;
  }

  preloaderPercent.textContent = `${percent}%`;
};

const startPage = () => {
  const fullPageScroll = new FullPageScroll();
  fullPageScroll.init();

  document.body.classList.add(`page-is-loaded`);

  if (preloader) {
    preloader.classList.add(`preloader--hidden`);
  }
};

if (isStaticScenes()) {
  initStaticScenes();
  startPage();
} else {
  preloadAssets(setPreloaderProgress).then(() => {
    const scene3d = new Scene3D();
    scene3d.init();
    startPage();
  });
}
