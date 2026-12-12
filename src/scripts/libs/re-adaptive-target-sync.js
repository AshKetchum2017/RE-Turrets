const packet = "re-turrets-adaptive-target";
const baseline = -1;

module.exports = blockType => {
    let active = Object.create(null);
    let pending = null;

    function reset(){
        active = Object.create(null);
        pending = null;
    }

    function send(entries, connection){
        const batch = [];
        function flush(){
            const payload = batch.join(";");
            if (connection == null) Call.clientPacketReliable(packet, payload);
            else Call.clientPacketReliable(connection, packet, payload);
            batch.length = 0;
        }
        Object.keys(entries).forEach(pos => {
            const entry = entries[pos];
            batch.push(pos + ":" + entry.teamId + ":" + entry.targetId + ":" + (entry.enabled ? 1 : 0));
            if (batch.length === 128) flush();
        });
        if (batch.length > 0) flush();
    }

    function current(build){
        const entry = active[build.pos()];
        return entry && entry.build.equals(build) && entry.teamId === build.team.id ? entry : null;
    }

    function publish(build, enabled, targetId){
        const pos = build.pos();
        const previous = active[pos];
        const sameBuild = previous && previous.build.equals(build);
        if (!enabled && !sameBuild) return;
        if (enabled && sameBuild && previous.teamId === build.team.id && previous.targetId === targetId) return;

        const entry = { build: build, teamId: build.team.id, targetId: targetId, enabled: enabled };
        if (enabled) active[pos] = entry;
        else delete active[pos];
        if (Vars.net.server()){
            if (!pending) pending = Object.create(null);
            pending[pos] = entry;
        }
    }

    Events.on(WorldLoadBeginEvent, cons(reset));
    Events.on(ResetEvent, cons(reset));
    Events.on(PlayerJoin, cons(event => {
        if (Vars.net.server()) send(active, event.player.con);
    }));
    Events.run(Trigger.update, run(() => {
        if (!Vars.net.server() || !pending) return;
        send(pending, null);
        pending = null;
    }));

    Events.on(ClientLoadEvent, cons(() => {
        Vars.netClient.addPacketHandler(packet, cons(payload => {
            String(payload).split(";").forEach(update => {
                const fields = update.split(":");
                if (fields.length !== 4) return;
                const pos = Number(fields[0]);
                const teamId = Number(fields[1]);
                const targetId = Number(fields[2]);
                const enabled = fields[3] === "1";
                const build = Vars.world.build(pos);
                if (build == null || build.block.id !== blockType.id || build.team.id !== teamId) return;

                if (enabled) active[pos] = { build: build, teamId: teamId, targetId: targetId, enabled: true };
                else delete active[pos];
                if (build.hasAmmo() && !build.controlled() && !build.logicControlled()) build.findTarget();
            });
        }));
    }));

    return {
        baseline: baseline,
        publish: publish,
        enabled: build => current(build) !== null,
        target: build => {
            const entry = current(build);
            return entry && entry.targetId !== baseline ? Groups.unit.getByID(entry.targetId) : null;
        }
    };
};
