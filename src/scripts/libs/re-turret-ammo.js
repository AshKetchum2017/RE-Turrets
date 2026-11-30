const projectileEffects = require("re-turrets/libs/re-projectile-effects");
const blastFire = require("re-turrets/libs/re-blast-fire");

const AMMO_EFFECT_POWER_PER_TICK = 0.5;
const AMMO_OIL_PER_SHOT = 1;
const PLASTANIUM_BUILDING_DAMAGE_MULTIPLIER = 0.2;
const BLAST_BUILDING_DAMAGE_MULTIPLIER = 0.4;

const defaultBulletConfig = {
    speed: 4.5,
    damage: 20,
    buildingDamageMultiplier: 1,
    width: 6,
    height: 9,
    shrinkY: 0.5,
    ammoMultiplier: 1,
    reloadMultiplier: 1,
    homingPower: 0,
    homingRange: 0,
    trailWidth: 1.2,
    trailLength: 5,
    trailChance: 0.12,
    pierce: false,
    pierceCap: -1,
    pierceDamageFactor: 0,
    drawStyle: "default"
};

// Gunakan nama item sebagai kunci agar konten yang tidak tersedia di versi tertentu dapat dilewati.
// Simpan statistik dan efek proyektil bersama dalam konfigurasi amunisi.
const ammoConfigs = {
    copper: { behaviours: [] },
    lead: { behaviours: [] },
    metaglass: { behaviours: [] },
    graphite: { behaviours: [] },
    sand: { behaviours: [] },
    coal: { behaviours: [] },
    titanium: { behaviours: [] },
    thorium: { behaviours: [] },
    scrap: { behaviours: [] },
    plastanium: {
        bullet: {
            speed: 5.2,
            damage: 42,
            buildingDamageMultiplier: PLASTANIUM_BUILDING_DAMAGE_MULTIPLIER,
            width: 8,
            height: 11,
            shrinkY: 0,
            trailWidth: 2.6,
            trailLength: 10,
            trailChance: 0.35,
            pierce: true,
            pierceCap: 3,
            drawStyle: "orb"
        },
        behaviours: [{
            type: "bounce",
            requiresSupply: "power-and-oil",
            range: 6 * Vars.tilesize,
            maxBounces: 2,
            chanceDecay: 1,
            returnChance: 0.3,
            returnChanceWhenNoNext: 0.7,
            minDamageMultiplier: 0.5
        }, {
            type: "cone",
            requiresSupply: "power",
            coneAngle: 60,
            minFrags: 5,
            maxFrags: 8,
            minDamageMultiplier: 0.1,
            maxDamageMultiplier: 0.25,
            minVelocity: 1,
            maxVelocity: 1,
            minLifetime: 1,
            maxLifetime: 1,
            angleJitter: 0,
            fragment: {
                speed: 4.4,
                damageMultiplier: 0.1,
                buildingDamageMultiplier: PLASTANIUM_BUILDING_DAMAGE_MULTIPLIER,
                lifetime: 12,
                width: 5.5,
                height: 8,
                hitSize: 4,
                shrinkY: 0.35,
                trailWidth: 1.35,
                trailLength: 4,
                trailChance: 0.28
            }
        }],
        supply: {
            power: true,
            liquid: Liquids.oil,
            liquidAmount: AMMO_OIL_PER_SHOT,
            oilOnlySpeedMultiplier: 1.2
        }
    },
    phaseFabric: { behaviours: [] },
    sporePod: { behaviours: [] },
    surgeAlloy: { behaviours: [] },
    pyratite: { behaviours: [] },
    blastCompound: {
        bullet: {
            speed: 4.8,
            damage: 35,
            buildingDamageMultiplier: BLAST_BUILDING_DAMAGE_MULTIPLIER,
            width: 8,
            height: 12,
            trailWidth: 2.2,
            trailLength: 8
        },
        behaviours: [{
            type: "scatter",
            minFrags: 7,
            maxFrags: 11,
            minDamageMultiplier: 0.1,
            maxDamageMultiplier: 0.3,
            minVelocity: 0.85,
            maxVelocity: 1.25,
            minLifetime: 0.55,
            maxLifetime: 0.95,
            fragOffset: 7,
            angleJitter: 14,
            fireTrail: true,
            fragment: {
                speed: 5.2,
                damageMultiplier: 0.2,
                buildingDamageMultiplier: BLAST_BUILDING_DAMAGE_MULTIPLIER,
                lifetime: 18,
                width: 5.5,
                height: 8,
                hitSize: 4,
                shrinkY: 0.35,
                trailWidth: 1.35,
                trailLength: 4,
                trailChance: 0.28
            }
        }],
        supply: {
            liquid: Liquids.oil,
            liquidAmount: AMMO_OIL_PER_SHOT,
            rangeMultiplier: 1.3,
            fire: { minDps: 6, maxDps: 12 }
        }
    },
    beryllium: { behaviours: [] },
    silicon: {
        bullet: {
            speed: 5.2,
            damage: 18,
            buildingDamageMultiplier: 0.1,
            width: 8,
            height: 11,
            reloadMultiplier: 1.2,
            homingPower: 0.045,
            homingRange: 80,
            trailWidth: 2.3,
            trailLength: 9,
            trailChance: 0.35
        },
        behaviours: [{
            type: "ricochet",
            requiresSupply: "power",
            range: 6 * Vars.tilesize,
            maxBounces: 5,
            chanceDecay: 0.8,
            minDamageMultiplier: 0.5,
            buildingPowerEffect: {
                minCharge: 0.5,
                maxCharge: 3,
                overchargeDamageMultiplier: 1.2
            }
        }],
        supply: {
            power: true,
            poweredReloadMultiplier: 1.4
        }
    },
    tungsten: { behaviours: [] },
    oxide: { behaviours: [] },
    carbide: { behaviours: [] }
};

function configValue(config, key){
    const bullet = config.bullet;
    if (bullet != null && bullet[key] != null) return bullet[key];
    return defaultBulletConfig[key];
}

const drawStyleHandlers = {
    default(bulletType, bullet){
        bulletType.super$draw(bullet);
    },
    orb(bulletType, bullet, item){
        bulletType.drawTrail(bullet);
        Draw.color(item.color);
        Fill.circle(bullet.x, bullet.y, 5.2);
        Draw.color(Color.white);
        Fill.circle(
            bullet.x + Angles.trnsx(bullet.rotation() + 135, 1.6),
            bullet.y + Angles.trnsy(bullet.rotation() + 135, 1.6),
            1.8
        );
        Draw.reset();
    }
};

function createFragment(item, damage, behaviour){
    const fragment = behaviour.fragment;
    const stats = {
        speed: fragment.speed,
        damage: damage * fragment.damageMultiplier,
        buildingDamageMultiplier: fragment.buildingDamageMultiplier == null ? 1 : fragment.buildingDamageMultiplier,
        lifetime: fragment.lifetime,
        width: fragment.width,
        height: fragment.height,
        hitSize: fragment.hitSize,
        shrinkY: fragment.shrinkY,
        hitColor: item.color,
        backColor: item.color,
        frontColor: Color.white,
        trailColor: item.color,
        trailWidth: fragment.trailWidth,
        trailLength: fragment.trailLength,
        trailChance: fragment.trailChance,
        despawnEffect: Fx.none
    };
    if (behaviour.fireTrail) {
        stats.update = function(b){
            this.super$update(b);
            blastFire.trace(b);
        };
        stats.hitEntity = function(b, entity, health){
            // Klien tetap menampilkan benturan. Server menentukan damage fragmen dan DoT.
            if (Vars.net.client()) return;
            this.super$hitEntity(b, entity, health);
            if (b.data != null && entity instanceof Unit && !b.absorbed) blastFire.burnUnit(entity, b.data.dps);
        };
    }
    return extend(BasicBulletType, stats);
}

function hasPower(build){
    return build != null && (build.cheating() || (build.power != null && build.power.status >= 0.99));
}

function hasShotLiquid(build, supply){
    return build != null && supply.liquid != null && (build.cheating()
        || (build.liquids != null && build.liquids.get(supply.liquid) >= supply.liquidAmount));
}

function consumeShotLiquid(build, supply){
    if (!hasShotLiquid(build, supply)) return false;
    if (!build.cheating()) build.liquids.remove(supply.liquid, supply.liquidAmount);
    return true;
}

function prepareShot(bullet, supply){
    const powered = supply.power && hasPower(bullet.owner);
    const oiled = consumeShotLiquid(bullet.owner, supply);
    const mode = powered ? (oiled ? "power-and-oil" : "power") : (oiled ? "oil" : "none");
    bullet.data = { reTurret: { mode: mode, fragmented: false } };

    if (mode === "oil" && supply.oilOnlySpeedMultiplier != null) {
        bullet.vel.scl(supply.oilOnlySpeedMultiplier);
        bullet.lifetime /= supply.oilOnlySpeedMultiplier;
    }
    if (oiled && supply.rangeMultiplier != null) bullet.lifetime *= supply.rangeMultiplier;
    if (oiled && supply.fire != null && !Vars.net.client()) {
        bullet.data.reTurret.fireDps = Mathf.random(supply.fire.minDps, supply.fire.maxDps);
    }
}

function scatter(context, state, mainTarget){
    const bullet = context.bullet;
    if (bullet.absorbed) return;

    const behaviour = state.config;
    const x = context.x == null ? bullet.x : context.x;
    const y = context.y == null ? bullet.y : context.y;
    const shot = bullet.data == null ? null : bullet.data.reTurret;
    const fireDps = shot == null ? null : shot.fireDps;
    if (fireDps != null) {
        blastFire.ignite(bullet.team, x, y, fireDps);
        if (mainTarget instanceof Unit) blastFire.burnUnit(mainTarget, fireDps);
    }

    projectileEffects.scatter({
        fragmentType: state.fragmentType,
        x: x,
        y: y,
        owner: bullet.owner,
        shooter: bullet.shooter,
        team: bullet.team,
        baseDamage: context.damage,
        color: context.item.color,
        mainTarget: mainTarget,
        coneAngle: behaviour.coneAngle,
        direction: bullet.rotation(),
        minFrags: behaviour.minFrags,
        maxFrags: behaviour.maxFrags,
        minDamageMultiplier: behaviour.minDamageMultiplier,
        maxDamageMultiplier: behaviour.maxDamageMultiplier,
        minVelocity: behaviour.minVelocity,
        maxVelocity: behaviour.maxVelocity,
        minLifetime: behaviour.minLifetime,
        maxLifetime: behaviour.maxLifetime,
        fragOffset: behaviour.fragOffset,
        angleJitter: behaviour.angleJitter,
        fragmentData: fireDps == null ? null : (fx, fy) => blastFire.startTrail(bullet.team, fx, fy, fireDps)
    });
}

function splitCone(context, state, target, onImpact){
    const bullet = context.bullet;
    const shot = bullet.data.reTurret;
    if (bullet.absorbed || shot.fragmented) return;

    // Peluru yang pecah berhenti di benturan pertama, termasuk saat peluru dapat menembus unit.
    shot.fragmented = true;
    scatter(context, state, target);
    if (onImpact) {
        bullet.hit = true;
        bullet.remove();
    }
}

const behaviourHandlers = {
    ricochet: {
        hitEntity(context, state){
            if (!(context.entity instanceof Unit)) return;
            const behaviour = state.config;
            projectileEffects.ricochet({
                bullet: context.bullet,
                firstTarget: context.entity,
                baseDamage: context.damage,
                color: context.bullet.type.hitColor,
                range: behaviour.range,
                maxBounces: behaviour.maxBounces,
                chanceDecay: behaviour.chanceDecay,
                minDamageMultiplier: behaviour.minDamageMultiplier
            });
        },
        hitTile(context, state){
            const effect = state.config.buildingPowerEffect;
            const target = context.entity;
            if (effect == null || Vars.net.client() || !target.isValid()
                || target.power == null || target.block.consPower == null) return;

            if (target.power.status > 0) {
                target.damage(context.bullet, context.bullet.team, context.damage * effect.overchargeDamageMultiplier);
                Call.effect(Fx.hitBulletBig, target.x, target.y, 0, context.bullet.type.hitColor);
            } else {
                // Simpan energi di baterai jaringan target; status suplai diperbarui oleh graf daya.
                projectileEffects.chargeBatteries(target.power.graph, Mathf.random(effect.minCharge, effect.maxCharge));
            }
        }
    },
    bounce: {
        hitEntity(context, state){
            if (!(context.entity instanceof Unit)) return;
            const behaviour = state.config;
            projectileEffects.bounceBullet({
                bullet: context.bullet,
                firstTarget: context.entity,
                baseDamage: context.damage,
                color: context.item.color,
                range: behaviour.range,
                maxBounces: behaviour.maxBounces,
                chanceDecay: behaviour.chanceDecay,
                returnChance: behaviour.returnChance,
                returnChanceWhenNoNext: behaviour.returnChanceWhenNoNext,
                minDamageMultiplier: behaviour.minDamageMultiplier,
                owner: context.bullet.owner,
                shooter: context.bullet.shooter,
                team: context.bullet.team
            });
        }
    },
    scatter: {
        create(item, damage, behaviour){
            return { fragmentType: createFragment(item, damage, behaviour) };
        },
        despawned(context, state){
            if (!context.bullet.absorbed) scatter(context, state, null);
        },
        hitEntity(context, state){
            if (context.entity instanceof Unit) scatter(context, state, context.entity);
        },
        hitTile(context, state){
            scatter(context, state, context.entity);
        }
    },
    cone: {
        create(item, damage, behaviour){
            return { fragmentType: createFragment(item, damage, behaviour) };
        },
        despawned(context, state){
            splitCone(context, state, null, false);
        },
        hitEntity(context, state){
            if (context.entity instanceof Unit) splitCone(context, state, context.entity, true);
        },
        hitTile(context, state){
            splitCone(context, state, context.entity, true);
        }
    }
};

function prepareBehaviours(config, item, damage){
    const behaviours = config.behaviours || [];
    const states = [];

    for (let i = 0; i < behaviours.length; i++){
        let behaviour = behaviours[i];
        let handler = behaviourHandlers[behaviour.type];
        if (handler == null) {
            throw new Error("[re-turret] unknown projectile behaviour: " + behaviour.type);
        }

        let state = handler.create == null ? {} : handler.create(item, damage, behaviour);
        state.config = behaviour;
        state.handler = handler;
        states.push(state);
    }

    return states;
}

function runBehaviours(states, eventName, context){
    for (let i = 0; i < states.length; i++){
        let required = states[i].config.requiresSupply;
        if (required != null) {
            let shot = context.bullet.data == null ? null : context.bullet.data.reTurret;
            if (shot == null || shot.mode !== required) continue;
        }
        let callback = states[i].handler[eventName];
        if (callback != null) callback(context, states[i]);
    }
}

function makeBullet(blockType, item, config, barrelForward, projectileColor){
    const speed = configValue(config, "speed");
    const damage = configValue(config, "damage");
    const drawStyle = configValue(config, "drawStyle");
    const drawHandler = drawStyleHandlers[drawStyle];
    if (drawHandler == null) {
        throw new Error("[re-turret] unknown projectile draw style: " + drawStyle);
    }

    const behaviourStates = prepareBehaviours(config, item, damage);
    const supply = config.supply;
    const serverUnitDamage = Items.blastCompound.equals(item);
    const color = projectileColor == null ? item.color : projectileColor;

    return extend(BasicBulletType, {
        speed: speed,
        damage: damage,
        buildingDamageMultiplier: configValue(config, "buildingDamageMultiplier"),
        lifetime: blockType.range / speed,
        width: configValue(config, "width"),
        height: configValue(config, "height"),
        shrinkY: configValue(config, "shrinkY"),
        ammoMultiplier: configValue(config, "ammoMultiplier"),
        reloadMultiplier: configValue(config, "reloadMultiplier"),
        homingPower: configValue(config, "homingPower"),
        homingRange: configValue(config, "homingRange"),
        hitColor: color,
        backColor: color,
        frontColor: Color.white,
        trailColor: color,
        trailWidth: configValue(config, "trailWidth"),
        trailLength: configValue(config, "trailLength"),
        trailChance: configValue(config, "trailChance"),
        pierce: configValue(config, "pierce"),
        pierceCap: configValue(config, "pierceCap"),
        pierceDamageFactor: configValue(config, "pierceDamageFactor"),

        init(b){
            // Callback ini menerima init konten dan init proyektil dari Java.
            if (b == null) {
                if (barrelForward != null) {
                    // Pakai range dari HJSON dan hitung jarak dari mulut laras dengan sedikit margin untuk tick awal.
                    this.lifetime = (blockType.range + 10 - blockType.shootY - barrelForward) / speed;
                } else if (supply != null && supply.rangeMultiplier != null) {
                    this.lifetime = blockType.range / speed;
                }
                this.super$init();
                return;
            }
            this.super$init(b);
            if (supply != null) prepareShot(b, supply);
        },

        draw(b) {
            drawHandler(this, b, item);
        },

        despawned(b){
            this.super$despawned(b);
            runBehaviours(behaviourStates, "despawned", {
                bullet: b,
                item: item,
                damage: damage
            });
        },

        hitEntity(b, entity, health){
            if (!serverUnitDamage || !Vars.net.client()) this.super$hitEntity(b, entity, health);
            runBehaviours(behaviourStates, "hitEntity", {
                bullet: b,
                entity: entity,
                health: health,
                item: item,
                damage: damage
            });
        },

        hitTile(b, build, x, y, initialHealth, direct){
            this.super$hitTile(b, build, x, y, initialHealth, direct);
            if (direct && build.team != b.team && !b.absorbed) {
                runBehaviours(behaviourStates, "hitTile", {
                    bullet: b,
                    entity: build,
                    x: x,
                    y: y,
                    item: item,
                    damage: damage
                });
            }
        }
    });
}

function registerAmmo(blockType, itemName, shotsPerItem, barrelForward, projectileColor){
    const item = Items[itemName];
    if (item == null) return;
    const bullet = makeBullet(blockType, item, ammoConfigs[itemName], barrelForward, projectileColor);
    if (shotsPerItem != null) bullet.ammoMultiplier = shotsPerItem;
    blockType.ammoTypes.put(item, bullet);
}

function registerAllAmmo(blockType){
    for (let itemName in ammoConfigs){
        if (!ammoConfigs.hasOwnProperty(itemName)) continue;
        try {
            registerAmmo(blockType, itemName);
        } catch (e) {
            Log.err("[re-turret] failed to register ammo '" + itemName + "': " + e);
        }
    }
}

function blastRange(build, baseRange){
    const supply = ammoConfigs.blastCompound.supply;
    return Items.blastCompound.equals(build.getAmmoContent()) && hasShotLiquid(build, supply)
        ? baseRange * supply.rangeMultiplier : baseRange;
}

function siliconReloadMultiplier(build, baseMultiplier){
    return Items.silicon.equals(build.getAmmoContent()) && hasPower(build) && build.hasAmmo()
        ? baseMultiplier * ammoConfigs.silicon.supply.poweredReloadMultiplier : baseMultiplier;
}

function aimOilPlastanium(build, target){
    const block = build.block;
    if (target == null || !block.predictTarget || !Items.plastanium.equals(build.getAmmoContent())) return false;

    const supply = ammoConfigs.plastanium.supply;
    if (hasPower(build) || !hasShotLiquid(build, supply) || !build.hasAmmo()) return false;

    const delay = block.accurateDelay && !block.moveWhileCharging && target instanceof Hitboxc
        ? block.shoot.firstShotDelay / Time.delta : 0;
    const offsetX = delay === 0 ? 0 : target.deltaX() * delay;
    const offsetY = delay === 0 ? 0 : target.deltaY() * delay;
    const speed = build.peekAmmo().speed * supply.oilOnlySpeedMultiplier;
    // Gunakan kecepatan saat tembakan dilepas, tanpa mengonsumsi oli saat membidik.
    const predicted = Packages.mindustry.entities.Predict.intercept(build, target, offsetX, offsetY, speed);
    build.targetPos.set(predicted.isZero() ? target : predicted);
    return true;
}

module.exports = {
    hasPower: hasPower,
    aimOilPlastanium: aimOilPlastanium,
    registerAmmo: registerAmmo,
    registerAllAmmo: registerAllAmmo,
    blastRange: blastRange,
    siliconReloadMultiplier: siliconReloadMultiplier,
    powerPerTick: AMMO_EFFECT_POWER_PER_TICK,
    oilPerShot: AMMO_OIL_PER_SHOT
};
