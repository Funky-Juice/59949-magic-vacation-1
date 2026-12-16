const sizeFromTable = (relativeHeight, relativeThickness, relativeCap, realHeight = relativeHeight) => {
  const ratio = realHeight / relativeHeight;

  return {
    height: realHeight,
    depth: relativeThickness * ratio,
    bevelThickness: relativeCap * ratio,
  };
};

const painted = (reflection, color, size, coverColor) => ({
  ...size,
  reflection,
  color,
  coverColor,
});

export const EXTRUDE_PRESETS = {
  flamingo: {name: `flamingo`, ...painted(`soft`, `LightDominantRed`, sizeFromTable(85, 8, 2))},
  snowflake: {name: `snowflake`, ...painted(`basic`, `Blue`, sizeFromTable(74, 8, 2))},
  question: {name: `question`, ...painted(`basic`, `Blue`, sizeFromTable(56, 8, 2))},
  leafKeyhole: {name: `leaf`, ...painted(`basic`, `Green`, sizeFromTable(117, 8, 2))},
  flower: {name: `flower`, ...sizeFromTable(413, 4, 2)},
  leafTall: {name: `leaf`, ...painted(`basic`, `Green`, sizeFromTable(335, 3, 3))},
  leafShort: {name: `leaf`, ...painted(`basic`, `Green`, sizeFromTable(108, 3, 3))},
  keyhole: {
    name: `keyhole`,
    ...painted(`soft`, `DarkPurple`, sizeFromTable(2000, 20, 2), `Purple`),
    // Центр артборда оказывается на передней грани, в нуле группы.
    anchor: `artboard`,
  },
};
