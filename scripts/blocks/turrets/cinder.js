const ammo = require("re-turrets/libs/re-turret-ammo");

const blockType = extend(ItemTurret, "cinder", {});
const oilConsumer = blockType.consumeLiquid(Liquids.oil, ammo.oilPerShot);
oilConsumer.optional = true;
oilConsumer.update = false;

ammo.registerAmmo(blockType, "blastCompound", 3);

const oilGlowColor = Color.valueOf("ff9b43");
let parts;

function drawBase(x, y, oiled){
    Draw.rect(parts.base, x, y);
    Draw.rect(oiled ? parts.oilOn : parts.oilOff, x, y - 9.25);
}

function drawPart(region, x, y, angle, lateral, forward){
    Draw.rect(region, x + Angles.trnsx(angle, lateral, forward),
        y + Angles.trnsy(angle, lateral, forward), angle);
}

function drawHead(x, y, angle, recoil, glow){
    drawPart(parts.headBase, x, y, angle, 0, 2.5);
    drawPart(parts.frontArmor, x, y, angle, 0, 5.75);
    drawPart(parts.rearLeft, x, y, angle, -3, -3);
    drawPart(parts.rearRight, x, y, angle, 3, -3);

    if (glow != null){
        Draw.blend(Blending.additive);
        Draw.color(oilGlowColor, 0.85);
        Draw.rect(glow, x, y, angle);
        Draw.blend();
        Draw.color();
    }

    drawPart(parts.barrel, x, y, angle, 0, 9.25 - recoil);
    drawPart(parts.barrelCover, x, y, angle, 0, 3);
}

blockType.drawer = extend(DrawBlock, {
    load(block){
        const part = suffix => Core.atlas.find(block.name + suffix);
        parts = {
            base: part("-base"), headBase: part(""), frontArmor: part("-front-armor"),
            rearLeft: part("-rear-armor-l"), rearRight: part("-rear-armor-r"),
            barrel: part("-barrel"), barrelCover: part("-barrel-cover"),
            oilOff: part("-oil-off"), oilOn: part("-oil-on"), icon: part("-icon"),
            glow: part("-oil-glow").split(96, 96)
        };
    },

    icons(block){
        return [parts.icon];
    },

    drawPlan(block, plan, list){
        const x = plan.drawx(), y = plan.drawy();
        drawBase(x, y, false);
        drawHead(x, y, block.rotate ? plan.rotation * 90 - 90 : 0, 0, null);
    }
});

blockType.buildType = () => extend(ItemTurret.ItemTurretBuild, blockType, {
    range(){
        return ammo.blastRange(this, this.super$range());
    },

    handleBullet(bullet, offsetX, offsetY, angleOffset){
        if (bullet == null) return;
        // Kompensasi posisi mulut laras V2 setelah bonus oli dihitung oleh amunisi.
        bullet.lifetime -= (blockType.shootY - 10.25) / bullet.type.speed;
    },

    draw(){
        const previous = Draw.z();
        const oiled = this.cheating() || this.liquids.get(Liquids.oil) >= ammo.oilPerShot;
        const recoil = Mathf.pow(this.curRecoil, blockType.recoilPow) * blockType.recoil;
        let glow = null;
        if (oiled){
            // Atlas menyimpan gelombang 12 bingkai agar glow cukup digambar sekali per turret.
            const columns = parts.glow[0].length;
            const frame = Math.floor((Time.time + this.id % 60) / 5) % (parts.glow.length * columns);
            glow = parts.glow[Math.floor(frame / columns)][frame % columns];
        }
        Draw.z(Layer.block);
        drawBase(this.x, this.y, oiled);
        Draw.z(Layer.turret);
        drawHead(this.x, this.y, this.drawrot(), recoil, glow);
        Draw.reset();
        Draw.z(previous);
    }
});

module.exports = blockType;
