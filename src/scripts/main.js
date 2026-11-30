// Paket developer menyertakan skrip Items Turret dan paket publik hanya memuat turret khusus.
const modRoot = Vars.mods.getMod("re-turrets").root;
if (modRoot.child("scripts").child("blocks").child("turrets").child("re-turret.js").exists()){
    require("re-turrets/blocks/turrets/re-turret");
}

// Pakai ID mod agar Rhino tidak memakai ulang modul dengan path yang sama dari Sandbox Lab.
require("re-turrets/blocks/turrets/inductor-erekir");
require("re-turrets/blocks/turrets/inductor-serpulo");
require("re-turrets/blocks/turrets/vise");
require("re-turrets/blocks/turrets/cinder");
