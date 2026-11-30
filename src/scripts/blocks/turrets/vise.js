const ammo = require("re-turrets/libs/re-turret-ammo");

const blockType = extend(ItemTurret, "vise", {
    init(){
        this.super$init();
        const plastanium = this.ammoTypes.get(Items.plastanium);
        // Mulut laras V2 lebih maju. Pertahankan jarak tempuh maksimum dari pusat turret.
        plastanium.lifetime -= (this.shootY - 10.5) / plastanium.speed;
    }
});
const powerConsumer = blockType.consumePower(ammo.powerPerTick);
powerConsumer.optional = true;
const oilConsumer = blockType.consumeLiquid(Liquids.oil, ammo.oilPerShot);
oilConsumer.optional = true;
oilConsumer.update = false;

ammo.registerAmmo(blockType, "plastanium", 3);

const portX = 5.5, portY = -2.375;
const dimAccent = Color.valueOf("676c49");
const oilHighlight = Color.valueOf("b1926c");
const oilSplash = new Effect(16, cons(e => {
    Draw.color(e.color, oilHighlight, e.fout() * 0.7);
    for (let i = 0; i < 4; i++){
        const angle = e.rotation + Mathf.randomSeedRange(e.id + i * 7, 29);
        const distance = (2.5 + Mathf.randomSeed(e.id + i * 13) * 4) * e.fin();
        Fill.square(e.x + Angles.trnsx(angle, distance), e.y + Angles.trnsy(angle, distance),
            0.62 * e.fout(), angle);
    }
    Draw.reset();
}));

let parts;

function drawBase(x, y, powered, oiled){
    Draw.rect(parts.base, x, y);
    Draw.rect(oiled ? parts.oilOn : parts.oilOff, x - 3.75, y - 9.5);
    Draw.rect(powered ? parts.powerOn : parts.powerOff, x + 3.75, y - 9.5);
}

function drawPart(region, x, y, angle, lateral, forward){
    Draw.rect(region, x + Angles.trnsx(angle, lateral, forward),
        y + Angles.trnsy(angle, lateral, forward), angle);
}

function drawHead(x, y, angle, powered, recoil){
    Draw.rect(parts.headBase, x, y, angle);
    drawPart(parts.headArmor, x, y, angle, 0, 3.5);
    Draw.color(powered ? Color.white : dimAccent);
    drawPart(parts.accentLeft, x, y, angle, -5.25, 4.5);
    drawPart(parts.accentRight, x, y, angle, 5.25, 4.5);
    Draw.color();
    drawPart(parts.barrel, x, y, angle, 0, 9.75 - recoil);
    drawPart(parts.barrelCover, x, y, angle, 0, 3.75);
}

blockType.drawer = extend(DrawBlock, {
    load(block){
        const part = suffix => Core.atlas.find(block.name + suffix);
        parts = {
            base: part("-base"), headBase: part(""), headArmor: part("-head-armor"),
            accentLeft: part("-accent-l"), accentRight: part("-accent-r"),
            barrel: part("-barrel"), barrelCover: part("-barrel-cover"),
            oilOff: part("-oil-off"), oilOn: part("-oil-on"),
            powerOff: part("-power-off"), powerOn: part("-power-on"), icon: part("-icon")
        };
    },

    icons(block){
        return [parts.icon];
    },

    drawPlan(block, plan, list){
        const x = plan.drawx(), y = plan.drawy();
        drawBase(x, y, false, false);
        drawHead(x, y, block.rotate ? plan.rotation * 90 - 90 : 0, false, 0);
    }
});

blockType.buildType = () => {
    let recoilMultiplier = 1;
    return extend(ItemTurret.ItemTurretBuild, blockType, {
        targetPosition(target){
            if (!ammo.aimOilPlastanium(this, target)) this.super$targetPosition(target);
        },

        handleBullet(bullet, offsetX, offsetY, angleOffset){
            if (Vars.headless || bullet == null) return;
            const oilOnly = bullet.data.reTurret.mode === "oil";
            recoilMultiplier = oilOnly ? 1 : 1.5;
            if (!oilOnly) return;

            // Mode diambil dari proyektil karena oli sudah dikurangi saat proyektil dibuat.
            const angle = this.drawrot();
            for (let side of [-1, 1]){
                oilSplash.at(this.x + Angles.trnsx(angle, side * portX, portY),
                    this.y + Angles.trnsy(angle, side * portX, portY),
                    this.rotation - side * 110, Liquids.oil.color);
            }
        },

        draw(){
            const previous = Draw.z();
            const powered = ammo.hasPower(this);
            const oiled = this.cheating() || this.liquids.get(Liquids.oil) >= ammo.oilPerShot;
            const recoil = Mathf.pow(this.curRecoil, blockType.recoilPow) * blockType.recoil * recoilMultiplier;
            Draw.z(Layer.block);
            drawBase(this.x, this.y, powered, oiled);
            Draw.z(Layer.turret);
            drawHead(this.x, this.y, this.drawrot(), powered, recoil);
            Draw.reset();
            Draw.z(previous);
        }
    });
};

module.exports = blockType;
