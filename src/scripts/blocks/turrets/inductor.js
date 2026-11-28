const ammo = require("re-turrets/libs/re-turret-ammo");

const blockType = extend(ItemTurret, "inductor", {});

// Tiap laras memakai offset x, y, dan sudut dari pusat head.
const shoot = new ShootBarrel();
const muzzleOffsets = [-2.875, 10.625, 0, 2.875, 10.625, 0];
shoot.barrels = newFloats(muzzleOffsets.length);
muzzleOffsets.forEach((offset, index) => { shoot.barrels[index] = offset; });
shoot.shots = 1;
blockType.shoot = shoot;

const powerConsumer = blockType.consumePower(ammo.powerPerTick);
powerConsumer.optional = true;
ammo.registerAmmo(blockType, "silicon", 2);

blockType.buildType = () => extend(ItemTurret.ItemTurretBuild, blockType, {
    ammoReloadMultiplier() {
        return ammo.siliconReloadMultiplier(this, this.super$ammoReloadMultiplier());
    }
});

module.exports = blockType;
