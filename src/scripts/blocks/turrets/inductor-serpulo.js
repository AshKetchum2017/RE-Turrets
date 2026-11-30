const configure = require("re-turrets/libs/re-inductor");

const blockType = extend(ItemTurret, "inductor-serpulo", {});
configure(blockType, 1, "ffad6a", 1.25);

module.exports = blockType;
