const batteryChargePacket = "re-turrets-battery-charge";
const pendingPowerGraphs = new ObjectSet();

Events.on(ClientLoadEvent, cons(() => {
    Vars.netClient.addPacketHandler(batteryChargePacket, cons(payload => {
        String(payload).split(";").forEach(entry => {
            const fields = entry.split(":");
            if (fields.length !== 4) return;
            const build = Vars.world.build(Number(fields[0]));
            const status = Number(fields[3]);
            if (build == null || build.power == null || build.block.id !== Number(fields[1])
                || build.team.id !== Number(fields[2]) || !isFinite(status) || status < 0 || status > 1) return;
            build.power.status = status;
        });
    }));
}));
Events.on(WorldLoadBeginEvent, cons(() => pendingPowerGraphs.clear()));
Events.on(ResetEvent, cons(() => pendingPowerGraphs.clear()));

Events.run(Trigger.update, run(() => {
    if (pendingPowerGraphs.isEmpty()) return;

    // Gabungkan beberapa tembakan ke jaringan yang sama dalam satu pembaruan.
    const batch = [];
    pendingPowerGraphs.each(cons(graph => graph.batteries.each(cons(battery => {
        if (!battery.isValid() || !battery.enabled || !battery.power.graph.equals(graph)) return;
        batch.push(battery.pos() + ":" + battery.block.id + ":" + battery.team.id + ":" + battery.power.status);
        if (batch.length >= 128) {
            Call.clientPacketReliable(batteryChargePacket, batch.join(";"));
            batch.length = 0;
        }
    }))));
    if (batch.length > 0) Call.clientPacketReliable(batteryChargePacket, batch.join(";"));
    pendingPowerGraphs.clear();
}));

exports.chargeBatteries = (graph, amount) => {
    if (graph.chargeBatteries(amount) > 0 && Vars.net.server()) pendingPowerGraphs.add(graph);
};

function nearestEnemy(team, x, y, range, visited){
    let next = null;
    let best = 9999999;

    Units.nearbyEnemies(team, x, y, range, cons(u => {
        if (visited.contains(u) || u.dead) return;

        let d = Mathf.dst(x, y, u.x, u.y);
        if (d < best){
            best = d;
            next = u;
        }
    }));

    return next;
}

function nextBoundedValue(current, maxDrop, minValue){
    let lower = Math.max(minValue, current - maxDrop);
    if (lower >= current) return lower;

    return Mathf.random(lower, current);
}

const siliconChain = new Effect(26, 140, cons(e => {
    const target = e.data;
    if (target == null) return;
    const dx = target.getX() - e.x, dy = target.getY() - e.y;
    const distance = Mathf.dst(dx, dy);
    if (distance < 0.01) return;
    const segments = Mathf.clamp(Math.ceil(distance / 7), 2, 12);
    const fade = e.fout();
    Draw.color(e.color, Color.white, 0.5);
    Draw.alpha(fade);
    Lines.stroke(1.15 + 2.15 * fade);
    Lines.beginLine();
    Lines.linePoint(e.x, e.y);
    for (let i = 1; i < segments; i++){
        const fraction = i / segments;
        const offset = Mathf.randomSeedRange(e.id + i * 13, 3.8);
        Lines.linePoint(e.x + dx * fraction - dy / distance * offset,
            e.y + dy * fraction + dx / distance * offset);
    }
    Lines.linePoint(e.x + dx, e.y + dy);
    Lines.endLine();
    Draw.color(Color.white, fade);
    Fill.circle(e.x + dx, e.y + dy, 3.6 * fade);
    Draw.reset();
}));

const plastaniumBounceEffect = new Effect(22, 72, cons(e => {
    const fade = e.fout();
    Draw.color(e.color, Color.white, 0.28);
    Draw.alpha(Math.min(1, fade * 1.35));
    Lines.stroke(1.1 + 1.7 * fade);
    Lines.circle(e.x, e.y, 5 + e.fin() * 13);
    Drawf.tri(e.x, e.y, 7 * fade, 20 * fade, e.rotation);
    Drawf.tri(e.x, e.y, 4.5 * fade, 11 * fade, e.rotation + 180);
    Draw.reset();
}));

const plastaniumCone = new Effect(28, 88, cons(e => {
    const fade = e.fout();
    const reach = 22 + 10 * e.fin();
    const left = e.rotation - 30, right = e.rotation + 30;
    Draw.color(e.color, Color.white, 0.24);
    Draw.alpha(Math.min(0.9, 1.2 * fade));
    Fill.tri(e.x, e.y, e.x + Angles.trnsx(left, reach), e.y + Angles.trnsy(left, reach),
        e.x + Angles.trnsx(right, reach), e.y + Angles.trnsy(right, reach));

    Draw.color(e.color, Color.white, 0.67);
    Draw.alpha(Math.min(1, fade * 1.4));
    for (let offset = -30; offset <= 30; offset += 15){
        const angle = e.rotation + offset;
        const distance = 7 + e.fin() * 11;
        Drawf.tri(e.x + Angles.trnsx(angle, distance), e.y + Angles.trnsy(angle, distance),
            5 + 4 * fade, 16 * fade, angle);
    }
    Fill.circle(e.x, e.y, 6 * fade);
    Draw.reset();
}));

const blastImpact = new Effect(30, 100, cons(e => {
    const fade = e.fout();
    const hot = Number(e.data) === 1;
    const range = hot ? 29 : 23;
    Draw.color(e.color, hot ? Pal.lightFlame : Color.white, 0.5);
    Draw.alpha(fade);
    Lines.stroke(1.1 + 2.2 * fade);
    Lines.circle(e.x, e.y, 5 + e.fin() * range);
    for (let i = 0; i < 7; i++){
        const angle = i * 360 / 7 + Mathf.randomSeedRange(e.id + i * 11, 18);
        const distance = e.fin() * (range + Mathf.randomSeedRange(e.id + i * 17, 5));
        Fill.square(e.x + Angles.trnsx(angle, distance), e.y + Angles.trnsy(angle, distance),
            1.2 + 1.4 * fade, angle);
    }
    Draw.color(Color.white, fade);
    Fill.circle(e.x, e.y, 6 * fade * fade);
    Draw.reset();
}));

function stopBulletAfterHit(bullet){
    if (bullet == null) return;
    try {
        bullet.hit = true;
    } catch (e) {}
    bullet.remove();
}

function bounceState(bullet){
    let data = bullet.data;
    if (data == null) {
        data = {};
        bullet.data = data;
    }

    // Simpan status pantulan bersama data amunisi yang sudah dipasang turret.
    if (data.rePlastaniumBounce == null) {
        data.rePlastaniumBounce = {
            bounces: 0,
            chance: 1,
            damageMultiplier: 1,
            firstTarget: null,
            visited: new java.util.HashSet()
        };
    }
    return data.rePlastaniumBounce;
}

function setBulletAngle(bullet, angle){
    if (bullet.vel != null) {
        bullet.vel.setAngle(angle);
    } else if (typeof bullet.velocity === "function") {
        bullet.velocity().setAngle(angle);
    }
}

function isValidReturnTarget(unit, team, x, y, range){
    if (unit == null || unit.dead || unit.team == team) return false;
    return Mathf.dst(x, y, unit.x, unit.y) <= range;
}

function allowRepeatCollision(bullet, target){
    if (bullet == null || target == null || bullet.collided == null) return;
    try {
        let id = target.id;
        if (typeof id === "function") id = target.id();
        if (id != null) bullet.collided.removeValue(id);
    } catch (e) {}
}

// Pantulan versi lama meneruskan kerusakan sebagai petir berantai.
exports.ricochet = config => {
    let bullet = config.bullet;
    let firstTarget = config.firstTarget;
    let maxBounces = config.maxBounces || 0;
    if (bullet == null || firstTarget == null || maxBounces <= 0) return;

    let range = config.range || 6 * Vars.tilesize;
    let chance = 1;
    let chanceDecay = config.chanceDecay == null ? 1 : config.chanceDecay;
    let minDamageMultiplier = config.minDamageMultiplier == null ? 0.5 : config.minDamageMultiplier;
    let damageMultiplier = 1;
    let chanceDrop = 1 - chanceDecay;
    let damageDrop = maxBounces <= 0 ? 0 : (1 - minDamageMultiplier) / maxBounces;
    let baseDamage = config.baseDamage || 0;
    let color = config.color || Color.white;
    let visited = new java.util.HashSet();
    visited.add(firstTarget);

    let currentX = firstTarget.x;
    let currentY = firstTarget.y;

    for (let bounce = 1; bounce <= maxBounces; bounce++){
        if (!Mathf.chance(chance)) break;

        let next = nearestEnemy(bullet.team, currentX, currentY, range, visited);
        if (next == null) break;

        visited.add(next);
        next.damage(baseDamage * damageMultiplier);
        siliconChain.at(currentX, currentY, 0, color, next);

        currentX = next.x;
        currentY = next.y;
        chance = nextBoundedValue(chance, chanceDrop, 0);
        damageMultiplier = nextBoundedValue(damageMultiplier, damageDrop, minDamageMultiplier);
    }
};

// Proyektil plastanium yang sama mengubah arah setelah tiap benturan.
exports.bounceBullet = config => {
    let bullet = config.bullet;
    let firstTarget = config.firstTarget;
    let maxBounces = config.maxBounces || 0;
    if (bullet == null || firstTarget == null || maxBounces <= 0) return;

    let state = bounceState(bullet);
    if (state.firstTarget == null) state.firstTarget = firstTarget;
    state.visited.add(firstTarget);

    if (state.bounces >= maxBounces) {
        stopBulletAfterHit(bullet);
        return;
    }

    if (!Mathf.chance(state.chance)) {
        stopBulletAfterHit(bullet);
        return;
    }

    let range = config.range || 6 * Vars.tilesize;
    let next = nearestEnemy(bullet.team, bullet.x, bullet.y, range, state.visited);
    let returnTarget = state.firstTarget;
    let canReturn = state.bounces > 0
        && returnTarget != firstTarget
        && isValidReturnTarget(returnTarget, bullet.team, bullet.x, bullet.y, range);
    if (canReturn) {
        let returnChance = next == null
            ? (config.returnChanceWhenNoNext == null ? 0.7 : config.returnChanceWhenNoNext)
            : (config.returnChance == null ? 0.3 : config.returnChance);
        if (Mathf.chance(returnChance)) {
            next = returnTarget;
            allowRepeatCollision(bullet, returnTarget);
        }
    }

    if (next == null) {
        stopBulletAfterHit(bullet);
        return;
    }

    let chanceDecay = config.chanceDecay == null ? 1 : config.chanceDecay;
    let minDamageMultiplier = config.minDamageMultiplier == null ? 0.5 : config.minDamageMultiplier;
    let damageDrop = maxBounces <= 0 ? 0 : (1 - minDamageMultiplier) / maxBounces;
    let baseDamage = config.baseDamage || bullet.damage;
    let color = config.color || Color.white;
    let angle = Angles.angle(bullet.x, bullet.y, next.x, next.y);

    state.bounces++;
    state.visited.add(next);
    state.chance *= chanceDecay;
    state.damageMultiplier = Math.max(minDamageMultiplier, 1 - damageDrop * state.bounces);

    bullet.damage = baseDamage * state.damageMultiplier;
    setBulletAngle(bullet, angle);
    bullet.aimX = next.x;
    bullet.aimY = next.y;
    bullet.lifetime = Math.max(bullet.lifetime, bullet.time + range / Math.max(0.001, bullet.type.speed) + 3);

    plastaniumBounceEffect.at(bullet.x, bullet.y, angle, color);
};

// Sebarkan pecahan proyektil di sekitar titik benturan.
exports.scatter = config => {
    let fragmentType = config.fragmentType;
    let x = config.x || 0;
    let y = config.y || 0;
    let owner = config.owner;
    let shooter = config.shooter;
    let team = config.team;
    let baseDamage = config.baseDamage || 0;
    let color = config.color || Color.white;
    let mainTarget = config.mainTarget;  // Pecahan menghindari unit yang terkena tembakan pertama.
    let minFrags = config.minFrags || 5;
    let maxFrags = config.maxFrags || 10;
    let minDamageMultiplier = config.minDamageMultiplier || 0.1;  // 10%
    let maxDamageMultiplier = config.maxDamageMultiplier || 0.3;  // 30%
    let minVelocity = config.minVelocity == null ? 0.85 : config.minVelocity;
    let maxVelocity = config.maxVelocity == null ? 1.25 : config.maxVelocity;
    let minLifetime = config.minLifetime == null ? 0.55 : config.minLifetime;
    let maxLifetime = config.maxLifetime == null ? 0.95 : config.maxLifetime;
    let angleJitter = config.angleJitter == null ? 12 : config.angleJitter;
    let fragOffset = config.fragOffset == null ? 6 : config.fragOffset;
    
    if (fragmentType == null) return;
    
    // Bedakan pecahan kerucut dan ledakan radial tanpa menambah jumlah proyektil.
    if (config.coneAngle == null) {
        blastImpact.at(x, y, 0, color, config.fragmentData == null ? 0 : 1);
    } else {
        plastaniumCone.at(x, y, config.direction, color);
    }

    let fragCount = minFrags + Mathf.rand.nextInt(maxFrags - minFrags + 1);
    if (fragCount <= 0) return;

    let coneAngle = config.coneAngle;
    let startAngle = coneAngle == null ? Mathf.random(360) : config.direction - coneAngle / 2;
    let stepAngle = coneAngle == null ? 360 / fragCount : coneAngle / Math.max(fragCount - 1, 1);
    let spawnOffset = fragOffset;
    if (mainTarget != null && mainTarget.hitSize != null) {
        let hitSize = typeof mainTarget.hitSize === "function" ? mainTarget.hitSize() : mainTarget.hitSize;
        spawnOffset = Math.max(spawnOffset, hitSize / 2 + 2);
    }
    
    for (let i = 0; i < fragCount; i++) {
        let angle = startAngle + i * stepAngle + Mathf.range(angleJitter);
        let spawnX = x + Angles.trnsx(angle, spawnOffset);
        let spawnY = y + Angles.trnsy(angle, spawnOffset);
        
        let damageMultiplier = Mathf.random(minDamageMultiplier, maxDamageMultiplier);
        let fragDamage = baseDamage * damageMultiplier;
        let velocityScale = Mathf.random(minVelocity, maxVelocity);
        let lifetimeScale = Mathf.random(minLifetime, maxLifetime);
        
        fragmentType.create(
            owner,
            shooter,
            team,
            spawnX,
            spawnY,
            angle,
            fragDamage,
            velocityScale,
            lifetimeScale,
            config.fragmentData == null ? null : config.fragmentData(spawnX, spawnY),
            null,
            -1,
            -1
        );
    }
};
