import {isNarrowScreen} from './shadows';

// GLTFLoader чистит имена: точка пропадает, пробел становится подчёркиванием.
const MOBILE_HIDDEN_NAMES = [
  `surf.obj`,
  `surfobj`,
  `Skis`,
  `lantern`,
  `Table`,
  `Starfish Null`,
  `Starfish_Null`,
];

const syncMobileObjects = (root) => {
  if (!root || typeof root.traverse !== `function`) {
    return;
  }

  const hidden = isNarrowScreen();

  root.traverse((child) => {
    if (MOBILE_HIDDEN_NAMES.indexOf(child.name) !== -1) {
      child.visible = !hidden;
    }
  });
};

export {syncMobileObjects};
