const BehaviorProfile = {
    interval: 23,
    maxVisits: 48,
    breachRadiusFraction: 0.55,
    minimumBreaches: 2,
    memoryTicks: 600,
    maxTypes: 16,
    maxBreachesPerType: 4
};

function MemoryProvider(profile){
    let previous = Object.create(null);
    let lastObservation = -Infinity;
    const breachesByType = Object.create(null);

    function recordBreach(typeId, tick){
        if (!breachesByType[typeId]){
            const types = Object.keys(breachesByType);
            if (types.length >= profile.maxTypes){
                const oldest = types.reduce((a, b) =>
                    breachesByType[a][breachesByType[a].length - 1] <= breachesByType[b][breachesByType[b].length - 1] ? a : b);
                delete breachesByType[oldest];
            }
            breachesByType[typeId] = [];
        }
        const ticks = breachesByType[typeId];
        ticks.push(tick);
        if (ticks.length > profile.maxBreachesPerType) ticks.shift();
    }

    return {
        observe(candidates, tick){
            const current = Object.create(null);
            const continuous = tick - lastObservation <= profile.interval * 2;
            for (let i = 0; i < candidates.length; i++){
                let candidate = candidates[i];
                if (continuous && candidate.insideBreachRadius && previous[candidate.id] === candidate.typeId){
                    recordBreach(candidate.typeId, tick);
                }
                if (!candidate.insideBreachRadius) current[candidate.id] = candidate.typeId;
            }
            previous = current;
            lastObservation = tick;
        },
        score(typeId, tick){
            const ticks = breachesByType[typeId];
            if (!ticks) return 0;
            let firstCurrent = 0;
            while (firstCurrent < ticks.length && tick - ticks[firstCurrent] >= profile.memoryTicks) firstCurrent++;
            return ticks.length - firstCurrent;
        }
    };
}

const ActionRegistry = {
    preferTarget: (candidate, isEligible) => isEligible(candidate.target) ? candidate.target : null,
    keepBaseline: baseline => baseline
};

function AdaptiveController(profile, actions, memory){
    let candidates = [];

    return {
        observe(observations, tick){
            memory.observe(observations, tick);
            candidates = observations;
        },
        chooseTarget(baseline, baselineTypeId, tick, isEligible){
            let preferred = null;
            let target = null;
            let score = Math.max(profile.minimumBreaches - 1, memory.score(baselineTypeId, tick));
            for (let i = 0; i < candidates.length; i++){
                let candidate = candidates[i];
                let evidence = memory.score(candidate.typeId, tick);
                let better = evidence > score || (preferred && evidence === score && candidate.distance < preferred.distance);
                if (!better) continue;
                let available = actions.preferTarget(candidate, isEligible);
                if (available){
                    score = evidence;
                    preferred = candidate;
                    target = available;
                }
            }
            return target || actions.keepBaseline(baseline);
        }
    };
}

module.exports = {
    profile: BehaviorProfile,
    create: () => AdaptiveController(BehaviorProfile, ActionRegistry, MemoryProvider(BehaviorProfile))
};
