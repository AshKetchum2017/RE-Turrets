const ammo = require("re-turrets/libs/re-turret-ammo");

const blockType = extend(ItemTurret, "vise", {});
const powerConsumer = blockType.consumePower(ammo.powerPerTick);
powerConsumer.optional = true;
const oilConsumer = blockType.consumeLiquid(Liquids.oil, ammo.oilPerShot);
oilConsumer.optional = true;
oilConsumer.update = false;

ammo.registerAmmo(blockType, "plastanium", 3);

blockType.buildType = () => extend(ItemTurret.ItemTurretBuild, blockType, {
    targetPosition(target) {
        if (!ammo.aimOilPlastanium(this, target)) this.super$targetPosition(target);
    }
});

module.exports = blockType;
