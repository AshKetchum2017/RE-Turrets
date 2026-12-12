const ammo = require("re-turrets/libs/re-turret-ammo");
const adaptiveTargeting = require("re-turrets/libs/re-adaptive-targeting");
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
blockType.configurable = true;

const profile = adaptiveTargeting.profile;
const targetSync = require("re-turrets/libs/re-adaptive-target-sync")(blockType);

function isEligible(build, unit, range, bullet){
    return unit.isAdded() && !unit.dead && unit.team.id !== build.team.id && unit.team.id !== Team.derelict.id &&
        unit.within(build.x, build.y, range + unit.hitSize / 2) && unit.targetable(build.team) &&
        !unit.inFogTo(build.team) && unit.checkTarget(blockType.targetAir, blockType.targetGround) &&
        blockType.unitFilter.get(unit) && (!bullet || bullet.targetMissiles || !(unit instanceof TimedKillc));
}

function observeNearby(build){
    const range = build.range();
    const breachRadius = blockType.range * profile.breachRadiusFraction;
    const bullet = build.hasAmmo() ? build.peekAmmo() : null;
    const observations = [];
    let visits = 0;

    // Hentikan pencarian spasial saat jatah kunjungan habis, termasuk unit yang tersaring.
    Units.nearbyCheck(build.x - range, build.y - range, range * 2, range * 2, boolf(unit => {
        if (isEligible(build, unit, range, bullet)){
            const distance = unit.dst2(build.x, build.y);
            observations.push({
                id: unit.id,
                typeId: unit.type.id,
                target: unit,
                distance: distance,
                insideBreachRadius: distance <= breachRadius * breachRadius
            });
        }
        return ++visits >= profile.maxVisits;
    }));
    return observations;
}

blockType.buildType = () => {
    let controller = null;
    let observationTeamId;
    let nextObservation;

    return extend(ItemTurretClass.ItemTurretBuild, blockType, {
        configured(builder, value) {
            this.super$configured(builder, value);
            if (Vars.net.client() || typeof value !== "boolean" || value === (controller !== null)) return;
            controller = value ? adaptiveTargeting.create() : null;
            if (value){
                observationTeamId = this.team.id;
                nextObservation = Time.time + (this.pos() >>> 0) % profile.interval;
            }
            targetSync.publish(this, value, targetSync.baseline);
        },
        buildConfiguration(table) {
            table.label(prov(() => targetSync.enabled(this) ? "Targeting: adaptive" : "Targeting: default")).colspan(2);
            table.row();
            table.button("Default", run(() => this.configure(false)));
            table.button("Adaptive", run(() => this.configure(true)));
        },
        findTarget() {
            this.super$findTarget();
            if (Vars.net.client()){
                if (this.controlled() || this.logicControlled()) return;
                const remoteTarget = targetSync.target(this);
                if (remoteTarget != null && isEligible(this, remoteTarget, this.range(), this.peekAmmo())) this.target = remoteTarget;
                return;
            }
            if (!controller) return;
            if (observationTeamId !== this.team.id || this.controlled() || this.logicControlled()){
                targetSync.publish(this, true, targetSync.baseline);
                return;
            }
            const baseline = this.target;
            const typeId = baseline instanceof Unit ? baseline.type.id : null;
            const range = this.range();
            const bullet = this.peekAmmo();
            this.target = controller.chooseTarget(baseline, typeId, Time.time, unit => isEligible(this, unit, range, bullet));
            targetSync.publish(this, true, this.target === baseline ? targetSync.baseline : this.target.id);
        },
        onRemoved() {
            targetSync.publish(this, false, targetSync.baseline);
            this.super$onRemoved();
        },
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
            if (!controller || Vars.net.client() || Time.time < nextObservation ||
                this.controlled() || this.logicControlled()) return;

            if (observationTeamId !== this.team.id){
                controller = adaptiveTargeting.create();
                observationTeamId = this.team.id;
            }
            nextObservation = Time.time + profile.interval;
            controller.observe(observeNearby(this), Time.time);
        }
    });
};

module.exports = blockType;
