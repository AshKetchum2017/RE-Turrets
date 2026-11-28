const ammo = require("re-turrets/libs/re-turret-ammo");

const blockType = extend(ItemTurret, "cinder", {});
const oilConsumer = blockType.consumeLiquid(Liquids.oil, ammo.oilPerShot);
oilConsumer.optional = true;
oilConsumer.update = false;

ammo.registerAmmo(blockType, "blastCompound", 3);

blockType.buildType = () => extend(ItemTurret.ItemTurretBuild, blockType, {
    range() {
        return ammo.blastRange(this, this.super$range());
    }
});

module.exports = blockType;
