/* Fictional RePubS replay only. This is a display/audit model, not a railway controller. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HavareikiCorridorSignals = api;
})(globalThis, function () {
  "use strict";
  const DAY = 1440, LINE = "ハヴァレイキ線";
  const PASS = new Set(["22", "24", "27", "29", "2C", "2F"]);
  const ASPECTS = new Set(["red", "yellow", "green"]);
  const direction = (x) => x > 0 ? "down" : "up";
  const mod = (n) => ((n % DAY) + DAY) % DAY;
  const interval = (minute, start, end) => {
    const elapsed = mod(minute - start);
    return elapsed < end - start ? elapsed : -1;
  };
  const isRush = (m) => (m >= 360 && m < 540) || (m >= 1020 && m < 1200);
  const headway = (from, to, t) => (
    [from, to].includes("20") && [from, to].includes("05") && isRush(mod(t)) ? 3 : 5
  );
  const match = (a, b) => a.from === b.from && a.to === b.to;
  const forKey = (a, b) => a + ":" + b;
  const safeAspect = (info) => info && ASPECTS.has(info.aspect)
    ? info : { aspect: "red", reason: "連動状態不明" };
  const makeState = (aspect, reason) => ({ aspect, reason });
  const decorate = (block, state, trainIds, possessionIds) => ({
    ...block, ...state, trainIds, possessionIds
  });

  function create(network, { trains = [], possessions = [], east = null } = {}) {
    const line = network?.lines?.find(x => x.name === LINE);
    if (!line || line.stations.length !== 22 || line.segments.length !== 21) {
      throw new Error("ハヴァレイキ線の駅・区間を照合できません");
    }
    let km = 0;
    const stations = line.stations.map(([name, mark, code], index) => {
      if (index) {
        const distance = Number(line.segments[index - 1][0]);
        if (!Number.isFinite(distance) || distance <= 0) throw new Error("区間距離不明");
        km += distance;
      }
      return { name, mark, code, index, km, passing: PASS.has(code) };
    });
    if (stations[0].code !== "20" || stations.at(-1).code !== "34") {
      throw new Error("ハヴァレイキ線の起終点が不正です");
    }
    const byStation = new Map(stations.map(s => [s.code, s]));
    if (byStation.size !== stations.length || !byStation.has("30")) {
      throw new Error("ハヴァレイキ線の駅コードが不正です");
    }
    const eastStart = byStation.get("30").index;
    const segments = stations.slice(1).map((z, i) => ({
      id: stations[i].code + "-" + z.code, from: stations[i].code, to: z.code,
      km0: stations[i].km, km1: z.km, east: i >= eastStart,
    }));
    const native = new Map();
    if (east?.control && east?.corridor && Array.isArray(east.control.blocks)) {
      for (const x of east.control.blocks) {
        if (x.locked || x.branch) continue;
        const m = /^(\w+)-(\w+)-(D|U)-\d+$/.exec(x.id);
        if (!m) continue;
        const key = forKey(m[1], m[2]);
        if (!native.has(key)) native.set(key, []);
        native.get(key).push(x);
      }
    }
    const arms = new Map();
    for (const segment of segments) {
      for (const d of [-1, 1]) {
        const from = d > 0 ? segment.from : segment.to;
        const to = d > 0 ? segment.to : segment.from;
        const key = forKey(from, to);
        const external = segment.east ? native.get(key) ?? [] : [];
        // West and central use the replay's schematic axis. East retains its native model.
        const amount = segment.east ? Math.max(1, external.length)
          : Math.ceil((segment.km1 - segment.km0) / 2);
        const arm = { from, to, direction: direction(d), segmentId: segment.id,
          east: segment.east, native: external.length > 0, blocks: [] };
        for (let i = 0; i < amount; i++) {
          const physicalMin = d > 0 ? i / amount : 1 - (i + 1) / amount;
          const physicalMax = physicalMin + 1 / amount;
          arm.blocks.push({
            ...Object.fromEntries(Object.entries(arm).filter(([k]) => k !== "blocks")),
            id: external[i]?.id ?? "HV-" + from + "-" + to + "-" + (i + 1),
            index: i, startFraction: physicalMin, endFraction: physicalMax,
            entryKm: external[i] && Number.isFinite(external[i].entry)
              ? stations[eastStart].km + external[i].entry / 1000
              : segment.km0 + (d > 0 ? physicalMin : physicalMax) * (segment.km1 - segment.km0),
          });
        }
        arms.set(key, arm);
      }
    }
    const blocks = [...arms.values()].flatMap(x => x.blocks);
    const blockIndex = new Map(blocks.map((b, i) => [b.id, i]));
    const movement = [], departures = new Map(), throatJobs = [], issues = [];
    const addDeparture = (key, m) => {
      if (!departures.has(key)) departures.set(key, []);
      departures.get(key).push(m);
    };
    for (const train of trains) {
      if (!train?.id || !Array.isArray(train.events)) { issues.push("列車データ不明"); continue; }
      const e = train.events;
      for (let i = 0; i + 1 < e.length; i++) {
        const a = e[i], z = e[i + 1], arm = arms.get(forKey(a.code, z.code));
        if (!arm) {
          if (train.line === LINE && byStation.has(a.code) && byStation.has(z.code)) {
            issues.push(train.id + "：隣接駅でない進路");
          }
          continue;
        }
        if (!Number.isFinite(a.dep) || !Number.isFinite(z.arr) || z.arr <= a.dep
            || z.arr - a.dep >= DAY) { issues.push(train.id + "：時刻不明"); continue; }
        const passing = a.track === "passing";
        const valid = !passing || byStation.get(a.code).passing;
        const m = {
          id: String(train.id), type: train.type, arm, start: a.dep, end: z.arr,
          points: valid ? (passing ? "passing" : "main") : "unknown",
        };
        movement.push(m);
        addDeparture(forKey(arm.from, arm.to), m);
        throatJobs.push({ id: m.id, arm, station: arm.from, start: m.start, end: m.start + .4 });
        throatJobs.push({ id: m.id, arm, station: arm.to, start: m.end - .4, end: m.end + .2 });
      }
    }
    function normalizePossession(p) {
      const start = Number(p.start);
      let end = Number(p.end);
      if (end < start) end += DAY;
      const a = byStation.get(p.from), z = byStation.get(p.to);
      if (!a || !z || a === z || !p.id || !Number.isFinite(start) || !Number.isFinite(end)
          || end <= start || end - start > DAY || (p.direction != null && !["up", "down"].includes(p.direction))) {
        throw new Error("保線閉鎖設定不明");
      }
      return { id: String(p.id), start, end, lo: Math.min(a.index, z.index),
        hi: Math.max(a.index, z.index), direction: p.direction ?? null,
        allowed: new Set([...(p.workTrainIds ?? []), ...(p.trainIds ?? []), p.jobId].filter(Boolean).map(String)) };
    }
    const limits = possessions.map(normalizePossession);

    function frame(at, { possessions: extra = [], workStates = [], trainStates = [] } = {}) {
      const validTime = Number.isFinite(at), minute = validTime ? mod(at) : 0;
      const conflicts = [], activeTrains = [], occupancy = new Map(), locks = new Map(), throats = new Map();
      const push = (map, key, id) => {
        const ids = map.get(key) ?? new Set();
        ids.add(id); map.set(key, ids);
      };
      let activeLimits = [];
      let badPossession = false;
      try {
        if (validTime) activeLimits = limits.concat(extra.map(normalizePossession))
          .filter(p => interval(minute, p.start, p.end) >= 0);
      } catch { badPossession = true; }
      const limitById = new Map(activeLimits.map(p => [p.id, p]));
      for (const arm of arms.values()) for (const p of activeLimits) {
        const i = Math.min(byStation.get(arm.from).index, byStation.get(arm.to).index);
        if (i >= p.lo && i < p.hi && (!p.direction || p.direction === arm.direction)) {
          for (const b of arm.blocks) push(locks, b.id, p.id);
        }
      }
      let nativeStates = null, nativeOcc = null;
      if (validTime && native.size) try {
        if (typeof east.control.liveAspect !== "function" || typeof east.control.liveOccupancy !== "function") {
          throw new Error("missing eastern control data");
        }
        nativeStates = east.corridor.frame(minute * 60, Math.floor(at / DAY));
        nativeOcc = east.control.liveOccupancy(nativeStates);
        for (const [id, units] of nativeOcc) {
          if (blockIndex.has(id)) for (const unit of units) push(occupancy, id, unit);
        }
      } catch { nativeStates = null; nativeOcc = null; }
      const physicalIds=new Set(trainStates.map(s=>s.tripId));
      if (validTime) for (const m of movement) {
        const elapsed = interval(minute, m.start, m.end);
        if (elapsed < 0) continue;
        const progress = elapsed / (m.end - m.start);
        const n = m.arm.blocks.length;
        let block = m.arm.blocks[Math.min(n - 1, Math.floor(progress * n))];
        let mark = !m.arm.east;
        // Supplemental freight/maintenance is absent from the native passenger fleet.
        // Overlay a schematic occupied block only; native clear indications never override it.
        if (m.arm.east && m.arm.native && nativeStates
            && ["freight", "maintenance", "work"].includes(m.type)
            && !nativeStates.some(x => x.tripId === m.id)) {
          const a = byStation.get(m.arm.from).km, z = byStation.get(m.arm.to).km;
          const kmAt = a + (z - a) * progress;
          const d = m.arm.direction === "down" ? 1 : -1;
          block = m.arm.blocks.find((b, i) => d * (kmAt - b.entryKm) >= 0
            && d * (kmAt - (m.arm.blocks[i + 1]?.entryKm ?? z)) < 0) ?? block;
          mark = true;
        }
        activeTrains.push({ id: m.id, type: m.type, from: m.arm.from, to: m.arm.to,
          direction: m.arm.direction, progress, blockId: mark ? block.id : null });
        if (mark && !physicalIds.has(m.id)) push(occupancy, block.id, m.id);
      }
      // Body-aware occupation from the same observation replay as the scene.
      if(validTime)for(const train of trainStates){
        if(!train.tripId || !Array.isArray(train.cars))continue;
        const run=activeTrains.find(a=>a.id===train.tripId);
        if(!run)continue;
        const d=run.direction==="down"?1:-1;
        for(const car of train.cars){
          const x=car.p?.[0]/1000;if(!Number.isFinite(x))continue;
          const section=segments.find(s=>d===1?x>=s.km0&&x<s.km1:x>s.km0&&x<=s.km1);
          if(!section)continue;
          const arm=arms.get(d===1?forKey(section.from,section.to):forKey(section.to,section.from));
          const endKm=byStation.get(arm.to).km;
          const b=arm.blocks.find((b,i)=>d*(x-b.entryKm)>=0&&d*(x-(arm.blocks[i+1]?.entryKm??endKm))<0);
          if(b)push(occupancy,b.id,train.tripId);
        }
      }
      if (validTime) for (const w of workStates) {
        if (!w?.onMain) continue;
        const id = w.tripId ?? w.unit, kmAt = Number(w.xM) / 1000;
        const dir = w.direction === 1 || w.direction === "down" ? "down"
          : w.direction === -1 || w.direction === "up" ? "up" : null;
        const segment = dir === "down"
          ? segments.find(s => kmAt >= s.km0 && kmAt < s.km1)
          : segments.find(s => kmAt > s.km0 && kmAt <= s.km1);
        if (!id || !dir || !segment) continue;
        const arm = arms.get(dir === "down" ? forKey(segment.from, segment.to) : forKey(segment.to, segment.from));
        const frac = (kmAt - segment.km0) / (segment.km1 - segment.km0);
        let block = arm.blocks.find(b => frac >= b.startFraction && frac <= b.endFraction);
        if (arm.native) {
          const d = dir === "down" ? 1 : -1;
          block = arm.blocks.find((b, i) => d * (kmAt - b.entryKm) >= 0
            && d * (kmAt - (arm.blocks[i + 1]?.entryKm ?? byStation.get(arm.to).km)) < 0) ?? block;
        }
        if (!block) continue;
        push(occupancy, block.id, id);
        if (!activeTrains.some(x => x.id === id)) activeTrains.push({ id, type:"maintenance",
          from:arm.from, to:arm.to, direction:dir, progress:dir === "down" ? frac : 1-frac,
          blockId:block.id });
      }
      if (validTime) for (const job of throatJobs) if (interval(minute, job.start, job.end) >= 0) {
        push(throats, forKey(job.station, job.arm.direction), job.id);
      }
      const read = (map, key) => [...(map.get(key) ?? [])];
      const blocked = b => occupancy.has(b.id) || locks.has(b.id);
      const outBlocks = blocks.map(b => {
        const ids = read(occupancy, b.id), work = read(locks, b.id);
        if (ids.length > 1 || ids.some(id => work.some(w => !limitById.get(w).allowed.has(id)))) {
          conflicts.push({ resource: b.id, type: work.length ? "possession" : "occupancy",
            trainIds: ids, possessionIds: work });
        }
        const arm = arms.get(forKey(b.from, b.to));
        let state;
        if (!validTime || issues.length || badPossession) state = makeState("red", "連動状態不明");
        else if (work.length) state = makeState("red", "保線閉鎖");
        else if (ids.length) state = makeState("red", "閉塞占有");
        else if (b.east) {
          if (b.native && nativeStates) {
            try {
              state = safeAspect(east.control.liveAspect(b.id, minute * 60, nativeStates));
              const next = arm.blocks[b.index + 1];
              if (state.aspect === "green" && next && blocked(next)) state = makeState("yellow", "次閉塞に注意");
            }
            catch { state = makeState("red", "東部連動状態不明"); }
          } else state = makeState("red", "東部連動未接続");
        } else {
          const next = arm.blocks[b.index + 1];
          state = !next || blocked(next) ? makeState("yellow", "次閉塞に注意")
            : makeState("green", "空き閉塞");
        }
        return decorate(b, state, ids, work);
      });
      const outStations = stations.map(s => {
        const routes = [];
        for (const d of [-1, 1]) {
          const to = stations[s.index + d];
          if (!to) continue;
          const key = forKey(s.code, to.code), arm = arms.get(key), dir = direction(d);
          const first = outBlocks[blockIndex.get(arm.blocks[0].id)];
          const t = read(throats, forKey(s.code, dir)), roster = departures.get(key) ?? [];
          const requests = validTime ? roster.filter(m => mod(m.start - minute) < .75) : [];
          const selected = requests[0];
          const earlier = selected && roster.find(m => m.id !== selected.id
            && mod(selected.start - m.start) < headway(s.code, to.code, selected.start));
          let state = makeState("red", "駅進路未設定");
          if (!validTime || issues.length || badPossession || selected?.points === "unknown") state = makeState("red", "連動状態不明");
          else if (requests.length > 1 || t.length > 1 || t.some(id => selected && id !== selected.id)) {
            state = makeState("red", "競合進路");
            conflicts.push({ resource: "HV-" + s.code + "-" + dir, type: "route",
              trainIds: [...new Set([...requests.map(x => x.id), ...t])] });
          } else if (earlier) {
            state = makeState("red", "発車間隔不足");
            conflicts.push({resource: "HV-" + s.code + "-" + dir, type: "headway",
              trainIds: [earlier.id, selected.id]});
          } else if (selected) {
            state = first.aspect === "red" ? makeState("red", first.reason)
              : makeState(selected.points === "passing" ? "yellow" : first.aspect, "駅進路設定");
          } else if (t.length) state = makeState("red", "駅進路占有");
          routes.push({ id: "HV-" + s.code + "-" + dir, from: s.code, to: to.code,
            direction: dir, ...state, points: selected?.points ?? "none",
            locked: Boolean(t.length || selected || first.possessionIds.length),
            trainIds: [...new Set([...t, ...requests.map(x => x.id)])] });
        }
        return { ...s, routes };
      });
      return { minute, blocks: outBlocks, stations: outStations, activeTrains, conflicts,
        issues: badPossession ? [...issues, "保線閉鎖設定不明"] : [...issues] };
    }
    function nearbySignals(loKm, hiKm, minute, options) {
      if (!Number.isFinite(loKm) || !Number.isFinite(hiKm) || loKm > hiKm) return [];
      return frame(minute, options).blocks.filter(b => b.entryKm >= loKm && b.entryKm <= hiKm);
    }
    return { stations, segments, blocks, frame, nearbySignals };
  }
  return { create };
});
