const FIRE_DURATION = 180;
const DAMAGE_INTERVAL = 15;
const firePacket = "re-turrets-blast-fire";
let burning = Object.create(null);
let unitBurns = Object.create(null);
let visible = Object.create(null);
let pending = Object.create(null);
let lastPulse = 0;

function reset(){
    burning = Object.create(null);
    unitBurns = Object.create(null);
    visible = Object.create(null);
    pending = Object.create(null);
    lastPulse = Time.time;
}

Events.on(WorldLoadBeginEvent, cons(reset));
Events.on(ResetEvent, cons(reset));

function sendFlames(changes, connection){
    const batch = [];
    function flush(){
        const payload = batch.join(";");
        if (connection == null) Call.clientPacketReliable(firePacket, payload);
        else Call.clientPacketReliable(connection, firePacket, payload);
        batch.length = 0;
    }
    Object.keys(changes).forEach(pos => {
        const remaining = changes[pos] - Time.time;
        if (remaining <= 0) return;
        batch.push(pos + ":" + remaining);
        if (batch.length === 128) flush();
    });
    if (batch.length > 0) flush();
}

Events.on(PlayerJoin, cons(event => {
    if (!Vars.net.server()) return;
    const active = Object.create(null);
    Object.keys(burning).forEach(pos => active[pos] = burning[pos].expires);
    sendFlames(active, event.player.con);
}));

Events.on(ClientLoadEvent, cons(() => {
    Vars.netClient.addPacketHandler(firePacket, cons(payload => {
        String(payload).split(";").forEach(entry => {
            const fields = entry.split(":");
            if (fields.length !== 2) return;
            const pos = Number(fields[0]);
            const remaining = Number(fields[1]);
            if (!isFinite(pos) || !isFinite(remaining) || remaining <= 0 || remaining > FIRE_DURATION) return;
            const tile = Vars.world.tile(pos);
            if (tile != null) visible[pos] = { tile: tile, expires: Time.time + remaining };
        });
    }));
}));

function igniteTile(team, tile, dps){
    if (tile == null) return;
    const pos = tile.pos();
    const now = Time.time;
    const expires = now + FIRE_DURATION;
    let fire = burning[pos];
    if (fire == null) {
        fire = { tile: tile, expires: 0, sources: Object.create(null) };
        burning[pos] = fire;
    }
    const source = fire.sources[team.id];
    if (source == null || source.expires <= now) {
        fire.sources[team.id] = { team: team, dps: dps, start: now, expires: expires };
    } else {
        source.dps = Math.max(source.dps, dps);
        source.expires = expires;
    }
    if (expires > fire.expires) {
        fire.expires = expires;
        if (!Vars.headless) visible[pos] = fire;
        if (Vars.net.server()) pending[pos] = expires;
    }
}

exports.ignite = (team, x, y, dps) => {
    if (!Vars.net.client()) igniteTile(team, Vars.world.tileWorld(x, y), dps);
};

exports.startTrail = (team, x, y, dps) => {
    exports.ignite(team, x, y, dps);
    return { x: World.toTile(x), y: World.toTile(y), dps: dps };
};

exports.burnUnit = (unit, dps) => {
    if (Vars.net.client() || !unit.isValid()) return;
    const now = Time.time;
    const burn = unitBurns[unit.id];
    if (burn == null || burn.expires <= now) {
        unitBurns[unit.id] = { unit: unit, dps: dps, start: now, expires: now + FIRE_DURATION };
    } else {
        burn.dps = Math.max(burn.dps, dps);
        burn.expires = now + FIRE_DURATION;
    }
};

exports.trace = (bullet) => {
    if (Vars.net.client() || bullet.data == null) return;
    const trail = bullet.data;
    const x = World.toTile(bullet.x);
    const y = World.toTile(bullet.y);
    if (trail.x === x && trail.y === y) return;

    World.raycastEach(trail.x, trail.y, x, y, (tx, ty) => {
        if (tx !== trail.x || ty !== trail.y) igniteTile(bullet.team, Vars.world.tile(tx, ty), trail.dps);
        return false;
    });
    trail.x = x;
    trail.y = y;
};

function applyDamage(now){
    const damage = Object.create(null);
    function record(target, amount, start, end){
        const id = target.id;
        if (damage[id] == null || damage[id].amount < amount) {
            damage[id] = { target: target, amount: amount, start: start, end: end };
        }
    }

    function recordGround(target, fire){
        for (let teamId in fire.sources){
            let source = fire.sources[teamId];
            if (target.team.equals(source.team)) continue;
            let start = Math.max(source.start, lastPulse);
            let end = Math.min(source.expires, now);
            if (end > start) record(target, source.dps * (end - start) / 60, start, end);
        }
    }

    const positions = Object.keys(burning);
    if (positions.length > 0) {
        // Periksa tile tiap unit sekali per pulsa, memakai daftar tim yang juga mengisi indeks unit.
        Vars.state.teams.present.each(cons(team => team.units.each(cons(unit => {
            if (unit.dead || unit.isFlying()) return;
            const tile = Vars.world.tileWorld(unit.x, unit.y);
            const fire = tile == null ? null : burning[tile.pos()];
            if (fire != null) recordGround(unit, fire);
        }))));
    }

    positions.forEach(pos => {
        const fire = burning[pos];
        const build = fire.tile.build;
        if (build != null && build.isValid()) recordGround(build, fire);
        for (let teamId in fire.sources){
            if (fire.sources[teamId].expires <= now) delete fire.sources[teamId];
        }
        if (fire.expires <= now) delete burning[pos];
    });
    Object.keys(unitBurns).forEach(id => {
        const burn = unitBurns[id];
        const unit = burn.unit;
        if (!unit.isValid()) {
            delete unitBurns[id];
            return;
        }
        const start = Math.max(burn.start, lastPulse);
        const end = Math.min(burn.expires, now);
        if (end > start) {
            const contact = damage[id];
            const overlap = contact == null ? 0 : Math.max(0, Math.min(end, contact.end) - Math.max(start, contact.start));
            const groundOnly = contact == null ? 0 : contact.amount * (1 - overlap / (contact.end - contact.start));
            damage[id] = { target: unit, amount: groundOnly + burn.dps * (end - start + 0.5 * overlap) / 60 };
        }
        if (burn.expires <= now) delete unitBurns[id];
    });
    // Pilih damage tertinggi per target agar api yang bertumpuk tidak menjumlahkan damage.
    Object.keys(damage).forEach(id => damage[id].target.damage(damage[id].amount));
    lastPulse = now;
}

Events.run(Trigger.update, run(() => {
    if (Vars.net.client() || !Vars.state.isPlaying()) return;
    const now = Time.time;
    if (now - lastPulse >= DAMAGE_INTERVAL) applyDamage(now);
    if (Vars.net.server() && Object.keys(pending).length > 0) {
        sendFlames(pending, null);
        pending = Object.create(null);
    }
}));

Events.run(Trigger.draw, run(() => {
    const positions = Object.keys(visible);
    if (positions.length === 0) return;
    const previousLayer = Draw.z();
    Draw.z(Layer.effect);
    const now = Time.time;
    positions.forEach(pos => {
        const fire = visible[pos];
        if (fire.expires <= now) {
            delete visible[pos];
            return;
        }
        const x = fire.tile.worldx();
        const y = fire.tile.worldy();
        const camera = Core.camera;
        if (Math.abs(x - camera.position.x) > camera.width / 2 + Vars.tilesize
            || Math.abs(y - camera.position.y) > camera.height / 2 + Vars.tilesize) return;
        const pulse = Mathf.absin(now + Number(pos), 6, 1);
        Draw.color(Pal.darkFlame, Pal.lightFlame, 0.35 + 0.5 * pulse);
        Fill.circle(x, y, 3.3 + 0.65 * pulse);
        Draw.color(Pal.lightFlame, Color.white, 0.32);
        Drawf.tri(x, y - 1, 3 + pulse, 4.2 + 2.5 * pulse, 90);
    });
    Draw.reset();
    Draw.z(previousLayer);
}));
