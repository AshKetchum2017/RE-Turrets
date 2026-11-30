const ammo = require("re-turrets/libs/re-turret-ammo");
Log.info("[re-turret] loading script");

const ItemTurretClass = ItemTurret;
const INFINITE_HEALTH = Number.MAX_VALUE;

const blockType = extend(ItemTurretClass, "re-turret", {
    update(){
        this.health = INFINITE_HEALTH;
    }
});

// Rhino mengekspos optional dan update sebagai field boolean pada consumer Java.
const powerConsumer = blockType.consumePower(ammo.powerPerTick);
powerConsumer.optional = true;
const oilConsumer = blockType.consumeLiquid(Liquids.oil, ammo.oilPerShot);
oilConsumer.optional = true;
oilConsumer.update = false;

ammo.registerAllAmmo(blockType);

blockType.buildType = () => {
    return extend(ItemTurretClass.ItemTurretBuild, blockType, {
        targetPosition(target) {
            if (!ammo.aimOilPlastanium(this, target)) this.super$targetPosition(target);
        },
        ammoReloadMultiplier() {
            return ammo.siliconReloadMultiplier(this, this.super$ammoReloadMultiplier());
        },
        range() {
            return ammo.blastRange(this, this.super$range());
        },
        updateTile() {
            this.super$updateTile();
            // Pulihkan kesehatan blok agar tahan rusak seperti blok RE lainnya.
            this.health = INFINITE_HEALTH;
        }
    });
};

module.exports = blockType;
