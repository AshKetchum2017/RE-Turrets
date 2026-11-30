const ammo = require("re-turrets/libs/re-turret-ammo");

function configure(blockType, scale, coilHex, powerPerTick){
    const barrelX = 1.5 * scale;
    const barrelCenterY = 7.5 * scale;
    const muzzleY = 11.75 * scale;
    const armorX = 3.75 * scale;
    const armorY = 1.25 * scale;
    const rearY = -4.25 * scale;
    const coilColor = Color.valueOf(coilHex);
    const dimCoil = Color.valueOf("57515c");
    let parts;

    const shoot = new ShootBarrel();
    const muzzleOffsets = [-barrelX, muzzleY, 0, barrelX, muzzleY, 0];
    shoot.barrels = newFloats(muzzleOffsets.length);
    muzzleOffsets.forEach((offset, index) => { shoot.barrels[index] = offset; });
    shoot.shots = 1;
    blockType.shoot = shoot;

    const powerConsumer = blockType.consumePower(powerPerTick);
    powerConsumer.optional = true;
    ammo.registerAmmo(blockType, "silicon", 2, muzzleY, coilColor);

    const poweredMuzzle = new Effect(20, 64, cons(e => {
        const angle = e.rotation - 90;
        const side = Number(e.data);
        const fade = e.fout();
        const reach = (6 + 5 * e.fin()) * scale;
        Draw.color(coilColor, Color.white, 0.45);
        Draw.alpha(fade);
        Lines.stroke((1.0 + 1.7 * fade) * scale);
        Lines.beginLine();
        Lines.linePoint(e.x, e.y);
        for (let step = 1; step <= 4; step++){
            let lateral = (side * step * 0.4 + Mathf.randomSeedRange(e.id + step * 7, 1.25)) * scale;
            let behind = -reach * step / 4;
            Lines.linePoint(e.x + Angles.trnsx(angle, lateral, behind),
                e.y + Angles.trnsy(angle, lateral, behind));
        }
        Lines.endLine();

        // Cabang listrik melebar ke luar sisi laras yang sedang menembak.
        if (Mathf.randomSeed(e.id + 37) < 0.35) {
            Lines.line(e.x + Angles.trnsx(angle, 0, -reach * 0.38),
                e.y + Angles.trnsy(angle, 0, -reach * 0.38),
                e.x + Angles.trnsx(angle, side * 4.2 * scale, -reach * 0.65),
                e.y + Angles.trnsy(angle, side * 4.2 * scale, -reach * 0.65));
        }
        Draw.color(Color.white, fade);
        Fill.circle(e.x, e.y, 2.7 * scale * fade);
        Draw.reset();
    }));

    function drawPart(region, x, y, angle, lateral, forward){
        Draw.rect(region, x + Angles.trnsx(angle, lateral, forward),
            y + Angles.trnsy(angle, lateral, forward), angle);
    }

    function drawHead(x, y, angle, power, lift, leftRecoil, rightRecoil, leftPulse, rightPulse){
        const armorForward = armorY + lift * 0.4;
        Draw.rect(parts.head, x, y, angle);
        drawPart(parts.barrelLeft, x, y, angle, -barrelX, barrelCenterY - leftRecoil);
        drawPart(parts.barrelRight, x, y, angle, barrelX, barrelCenterY - rightRecoil);
        Draw.color(dimCoil, Color.white, power);
        drawPart(parts.coil, x, y, angle, 0, -0.75 * scale);
        Draw.color();

        if (power > 0.001) {
            Draw.blend(Blending.additive);
            Draw.color(coilColor, power * (0.72 + leftPulse * 0.28));
            drawPart(parts.leftGlow, x, y, angle, -armorX - lift, armorForward);
            Draw.color(coilColor, power * (0.72 + rightPulse * 0.28));
            drawPart(parts.rightGlow, x, y, angle, armorX + lift, armorForward);
            Draw.color(coilColor, power * 0.55);
            drawPart(parts.rearGlow, x, y, angle, 0, rearY);
            Draw.blend();
            Draw.color();
        }

        drawPart(parts.armorLeft, x, y, angle, -armorX - lift, armorForward);
        drawPart(parts.armorRight, x, y, angle, armorX + lift, armorForward);
        drawPart(parts.rear, x, y, angle, 0, rearY);
    }

    function drawBase(x, y, powered){
        Draw.rect(parts.base, x, y);
        Draw.rect(powered ? parts.powerOn : parts.powerOff, x, y - 6.25 * scale);
    }

    blockType.drawer = extend(DrawBlock, {
        load(block){
            const part = suffix => Core.atlas.find(block.name + suffix);
            parts = {
                base: part("-base"), head: part(""), coil: part("-coil"),
                barrelLeft: part("-barrel-l"), barrelRight: part("-barrel-r"),
                armorLeft: part("-armor-l"), armorRight: part("-armor-r"), rear: part("-rear"),
                leftGlow: part("-armor-l-glow"), rightGlow: part("-armor-r-glow"), rearGlow: part("-rear-glow"),
                powerOff: part("-power-off"), powerOn: part("-power-on"), icon: part("-icon")
            };
        },

        icons(block){
            return [parts.icon];
        },

        drawPlan(block, plan, list){
            const x = plan.drawx(), y = plan.drawy();
            drawBase(x, y, false);
            drawHead(x, y, plan.rotation * 90 - 90, 0, 0, 0, 0, 0, 0);
        }
    });

    blockType.buildType = () => {
        let power = 0;
        let leftPulse = 0, rightPulse = 0;
        return extend(ItemTurret.ItemTurretBuild, blockType, {
            ammoReloadMultiplier(){
                return ammo.siliconReloadMultiplier(this, this.super$ammoReloadMultiplier());
            },

            updateTile(){
                this.super$updateTile();
                if (Vars.headless) return;
                power = Mathf.approachDelta(power, ammo.hasPower(this) ? 1 : 0, 0.12);
            leftPulse = Mathf.approachDelta(leftPulse, 0, 0.075);
            rightPulse = Mathf.approachDelta(rightPulse, 0, 0.075);
            },

            handleBullet(bullet, offsetX, offsetY, angleOffset){
                if (Vars.headless || bullet == null) return;
                const angle = this.rotation + angleOffset;
                const x = bullet.originX, y = bullet.originY;
                if (bullet.data != null && bullet.data.reTurret.mode === "power") {
                    const side = offsetX < 0 ? -1 : 1;
                    if (side < 0) leftPulse = 1;
                    else rightPulse = 1;
                    poweredMuzzle.at(x, y, angle, coilColor, side);
                } else {
                    Fx.shootSmall.at(x, y, angle, bullet.type.hitColor);
                    Fx.shootSmallSmoke.at(x, y, angle, bullet.type.hitColor);
                }
            },

            draw(){
                const previous = Draw.z();
                const lift = power * scale * (1.85 + Math.sin((Time.time + this.id) / 12) * 0.85);
                const recoils = this.curRecoils;
                const leftRecoil = recoils == null ? 0 : Mathf.pow(recoils[0], blockType.recoilPow) * blockType.recoil;
                const rightRecoil = recoils == null ? 0 : Mathf.pow(recoils[1], blockType.recoilPow) * blockType.recoil;
                Draw.z(Layer.block);
                drawBase(this.x, this.y, ammo.hasPower(this));
                Draw.z(Layer.turret);
                drawHead(this.x, this.y, this.drawrot(), power, lift, leftRecoil, rightRecoil, leftPulse, rightPulse);
                Draw.reset();
                Draw.z(previous);
            }
        });
    };
}

module.exports = configure;
