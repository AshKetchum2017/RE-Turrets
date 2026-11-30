const configure = require("re-turrets/libs/re-inductor");

// Pertahankan ID konten agar save, map, dan skematik lama tetap memuat blok ini.
const blockType = extend(ItemTurret, "inductor", {});
configure(blockType, 1.5, "d692ff", 1.8);

module.exports = blockType;
