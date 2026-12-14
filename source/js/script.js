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
import ScenePlanes from './modules/three/scene-planes';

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

const scenePlanes = new ScenePlanes();
scenePlanes.init();

const fullPageScroll = new FullPageScroll();
fullPageScroll.init();
