// Regras do jogo. Funções puras: tudo do personagem é calculado a partir dos treinos salvos,
// então editar ou apagar um treino recalcula atributos, pontos e recordes.

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return iso(d); };
const weekOf = s => addDays(s, -((parseDay(s).getDay() + 6) % 7)); // segunda-feira

const FIRST_DAY = '2000-01-01'; // treinos mais antigos que isso são erro de data
const newHero = () => ({ name: '', goal: 3, cls: '', nodes: [], gear: {}, owned: [], gold: 0, cleared: 0, chiefs: [], won: [], miss: [], skills: [], bar: [], custom: [], plans: [], rests: {}, ref: '', bw: 0, up: {}, bk: 0, bkz: 0, pay: [], som: true, tela: true, u: 0 });

function exInfo(id, hero) {
  if (EXERCISES[id]) return EXERCISES[id];
  const c = (hero.custom || []).find(e => e.id === id) || { id, n: 'Exercício removido', branch: 'flexao', kind: 'reps' }, P = PAT[c.branch] || PAT.flexao;
  return { p: P.p, s: P.s, r: P.r, alias: '', ...c };
}

// a = primeiro campo (kg, km), b = segundo campo (repetições, segundos, minutos)
const setValid = (s, kind) => s.b > 0 && (kind !== 'run' || s.a > 0);

// Nota de desempenho de uma série, usada em recordes e no gráfico
function metric(s, kind) {
  if (kind === 'load') return s.b === 1 ? s.a : s.a * (1 + Math.min(s.b, 15) / 30);
  if (kind === 'reps') return s.b * (1 + (s.a || 0) / 60);
  if (kind === 'run') return s.a / (s.b / 60) * Math.pow(s.a / 5, 0.06);
  return s.b;
}
// Quantas séries de trabalho a série vale (cardio e mobilidade valem 1 a cada 5 minutos)
const effort = (s, kind) => kind === 'run' || kind === 'min' ? Math.min(12, Math.max(1, s.b / 5)) : 1;
// Como uma série divide seus pontos entre os status
function split(info, reps) {
  const P = PAT[info.branch], alt = P.b || (info.kind === 'load' && reps <= 8 ? 'forca' : 'hp');
  return P.a === alt ? { [alt]: 1 } : { [P.a]: 0.6, [alt]: 0.4 };
}
// Peso movido numa repetição: a carga, ou a parte do corpo que o exercício levanta mais o peso extra
const repKg = (s, info, bw) => info.kind === 'load' ? s.a : info.kind === 'reps' || info.kind === 'sec' ? (BW_PART[info.id] ?? BW_PART[info.branch] ?? 0) * bw + (s.a || 0) : 0;
const setVol = (s, info, bw) => setValid(s, info.kind) && (info.kind === 'load' || info.kind === 'reps') ? s.b * repKg(s, info, bw) : 0;
const setLoad = (s, info, bw) => !setValid(s, info.kind) ? 0 : info.kind === 'sec' ? s.b / 3 * repKg(s, info, bw) : info.kind === 'run' || info.kind === 'min' ? Math.min(120, s.b) * CARDIO_KG : setVol(s, info, bw);
const bodyKg = hero => hero.bw || BW_DEFAULT;
const workVol = (w, hero) => w.items.reduce((n, i) => { const e = exInfo(i.ex, hero); return n + i.sets.reduce((k, s) => k + setVol(s, e, bodyKg(hero)), 0); }, 0);
// Quanto de cada músculo o exercício usa, somando 1
function shares(info) {
  const o = {}, t = info.p.length + info.s.length * SUP;
  for (const m of info.p) o[m] = (o[m] || 0) + 1 / t;
  for (const m of info.s) o[m] = (o[m] || 0) + SUP / t;
  return o;
}
// Parte do caminho até o próximo nível, de 0 a 1
const levelPart = (p, m) => { const l = muscleLevel(p, m); return Math.min(1, (p / NEED[m] - (l - 1) ** 2) / (l * l - (l - 1) ** 2)); };
const muscleLevel = (p, m) => 1 + Math.floor(Math.sqrt(p / NEED[m]) + 1e-9);
const masteryOf = (sets, imp) => { let l = 0; while (l < 5 && sets >= MASTERY[l].sets - 1e-6 && imp >= MASTERY[l].imp - 1e-6) l++; return l; };
const levelOf = p => 5 + Math.floor(1.3 * Math.sqrt(p) + 1e-9);
const pointsFor = lv => ((lv - 5) / 1.3) ** 2;

const DAY_CAP = 30;       // séries que contam por dia
const QUICK_AGI = 4;     // pontos de Agilidade por dia com descanso de até 90 s
const FAIL_BONUS_MAX = 3; // séries de falha com bônus por exercício no dia
const quickRest = w => w.rest > 0 && w.rest <= 90;
const SKIP_MAX = 6;      // descansos pulados que contam por dia
const SKIP_EN = .5;      // pontos de Energia por descanso pulado
const cardioEn = min => Math.min(60, min) / 5; // pontos de Energia extras pelos minutos de cardio do dia

function derive(workouts, hero, today = iso(new Date())) {
  const goal = hero.goal || 3;
  const pts = { hp: 0, forca: 0, agilidade: 0, energia: 0 };
  const ex = {}, prs = [], index = [], mus = {}, week = {}, dayInfo = {};
  const mpts = {}, kg = bodyKg(hero);
  for (const m in MUSCLES) mus[m] = week[m] = mpts[m] = 0;
  let xp = 0, idx = 100;

  const days = {};
  for (const w of workouts) (days[w.date] ||= []).push(w);
  const trained = [];

  for (const date of Object.keys(days).sort()) {
    let left = DAY_CAP;
    const byEx = {}, inf = dayInfo[date] = { prs: 0, fails: 0, work: 0, warm: 0, cardio: 0, reps: 0, nrep: 0 };
    for (const w of days[date]) for (const it of w.items) (byEx[it.ex] ||= []).push(...it.sets);
    let any = false, delta = 0, dayVol = 0;
    for (const id in byEx) {
      const info = exInfo(id, hero), h0 = ex[id], S = shares(info);
      let best = 0, top = 0, vol = 0, load = 0, fails = 0, valid = 0, warmed = false;
      for (const s of byEx[id]) {
        if (!setValid(s, info.kind)) continue;
        any = true; vol += setVol(s, info, kg); load += setLoad(s, info, kg);
        const warm = !isWork(s);
        let e = Math.min(left, effort(s, info.kind) * (LIGHT[s.t] || 1));
        left -= e;
        if (PAT[info.branch].g === 'Cardio') inf.cardio += s.b;
        if (warm) warmed = true;
        else {
          valid += e; inf.work++;
          if (info.kind === 'load') { inf.reps += s.b; inf.nrep++; }
          for (const m of info.p) { mus[m] += e; if (date > addDays(today, -7)) week[m] += 1; }
          for (const m of info.s) mus[m] += e * 0.4;
          if (s.t === 'f') { inf.fails++; if (fails++ < FAIL_BONUS_MAX) e *= 1.25; }
          best = Math.max(best, metric(s, info.kind));
          top = Math.max(top, info.kind === 'load' ? s.a : s.b);
        }
        xp += 10 * e;
        const sp = split(info, s.b);
        for (const a in sp) pts[a] += sp[a] * e;
      }
      dayVol += vol; for (const m in S) mpts[m] += load * VOL_PCT * S[m];
      if (warmed) inf.warm++;
      if (!best) continue;
      const h = h0 || (ex[id] = { first: best, best: 0, sets: 0, log: [] });
      const prev = h.log.at(-1);
      let pr = false;
      h.sets += valid;
      if (h.log.length && best > h.best * 1.001) {
        pr = true; xp += 50; pts[PAT[info.branch].a] += 3; inf.prs++;
        prs.push({ date, ex: id, from: h.best, to: best });
      }
      if (prev) delta += Math.max(-0.5, Math.min(0.5, best / prev.best - 1));
      h.best = Math.max(h.best, best);
      h.log.push({ date, best, top, vol, pr });
    }
    if (any) {
      trained.push(date);
      if (days[date].some(quickRest)) pts.agilidade += QUICK_AGI;
      pts.energia += cardioEn(inf.cardio) + SKIP_EN * Math.min(SKIP_MAX, days[date].reduce((n, w) => n + (w.skips || 0), 0));
      idx *= 1 + delta / Math.max(1, Object.keys(ex).length);
      index.push({ date, v: idx, vol: dayVol });
    }
  }

  // Semanas
  const weekDays = {};
  for (const d of trained) weekDays[weekOf(d)] = (weekDays[weekOf(d)] || 0) + 1;
  let weeksMet = 0;
  for (const w in weekDays) {
    if (weekDays[w] >= goal) { weeksMet++; xp += 100; }
  }
  let streak = 0, w = weekOf(today);
  if ((weekDays[w] || 0) >= goal) streak++;
  while ((weekDays[w = addDays(w, -7)] || 0) >= goal) streak++;

  // Níveis: o nível L começa em 60 * L * (L - 1) de XP
  xp = Math.round(xp);
  let level = 1;
  while (xp >= 60 * (level + 1) * level) level++;
  const d = { pts, ex, prs, index, trained, weekDays, weeksMet, streak, xp, level, goal, week, xpIn: xp - 60 * level * (level - 1), xpNeed: 120 * level };
  d.muscle = {};
  for (const m in MUSCLES) d.muscle[m] = 1 - Math.exp(-mus[m] / 110);

  d.mpts = mpts; d.mlv = {}; d.reach = {};
  for (const m in MUSCLES) d.mlv[m] = muscleLevel(mpts[m], m);
  for (const g in MGROUPS) d.reach[g] = Math.floor(MGROUPS[g].m.reduce((n, m) => n + d.mlv[m], 0) / MGROUPS[g].m.length + 1e-9);

  d.feat = { prs: prs.length, weeks: weeksMet, days: trained.length };
  d.owned = Object.values(ITEMS).filter(i => i.src.feat ? d.feat[i.src.feat] >= i.src.v : hero.owned.includes(i.id)).map(i => i.id);

  // Status: base vem do treino, depois entram maestria e equipamento
  d.base = {}; d.attrs = {}; d.mast = {}; d.pas = { dmg: 0, hp: 0, def: 0, crit: 0, dodge: 0, spec: 0, regen: 0, dbl: 0, en: 0 };
  for (const a in ATTRS) {
    d.attrs[a] = d.base[a] = levelOf(pts[a]);
    for (const [lv, k, v] of ATTRS[a].perks) if (d.base[a] >= lv) d.pas[k] += v;
  }
  for (const id in ex) {
    const h = ex[id]; h.imp = (h.best / h.first - 1) * 100;
    h.level = masteryOf(h.sets, h.imp); d.mast[id] = h.level;
    const a = PAT[exInfo(id, hero).branch].a;
    d.attrs[a] += (h.level >= 2 ? 1 : 0) + (h.level >= 4 ? 1 : 0);
  }
  // Conquistas de chefe somam em todos os status
  d.tro = trophyBonus(hero);
  for (const a in ATTRS) d.attrs[a] += d.tro;
  // own = treino, maestria e conquistas. O nível dos músculos (reach) libera equipamento, que soma status. Depois o peso tira Agilidade
  d.own = { ...d.attrs };
  const all = gearOf(hero.gear, d.owned); d.gear = {};
  for (const s in all) if (canWear(ITEMS[all[s]], d.reach)) { d.gear[s] = all[s]; const st = ITEMS[all[s]].st || {}; for (const a in st) d.attrs[a] += st[a]; }
  d.peso = Object.values(d.gear).reduce((t, id) => t + (ITEMS[id].peso || 0), 0);
  d.attrs.agilidade = Math.max(1, d.attrs.agilidade - d.peso);
  d.dano = 0; d.defesa = 0;
  for (const s in d.gear) { const i = ITEMS[d.gear[s]], n = upOf(hero, i.id), p = power(i, d.attrs, n); d.dano += p.dmg; d.defesa += p.def; if (isJewel(i)) { d.pas.dmg += n * UP_JEWEL; d.pas.hp += n * UP_JEWEL; } }

  // Habilidades aprendidas, na ordem em que foram compradas, enquanto houver pontos
  d.skills = []; d.points = level;
  for (const id of hero.skills || []) if (canLearn(d, id) === '') { d.skills.push(id); d.points -= SKILLS[id].cost; }
  for (const id of d.skills) if (SKILLS[id].pas) d.pas[SKILLS[id].pas[0]] += SKILLS[id].pas[1];
  d.bar = [...new Set(hero.bar || [])].filter(id => d.skills.includes(id) && SKILLS[id].en).slice(0, BAR);

  // Estados ativos hoje
  d.states = [];
  const give = (k, date, v = STATES[k].eff[1]) => {
    const S = STATES[k], left = S.days ? Math.round((parseDay(addDays(date, S.days)) - parseDay(today)) / 864e5) + 1 : 0;
    if (S.days && (left < 1 || date > today)) return;
    const o = d.states.find(s => s.k === k);
    if (!o) d.states.push({ k, v, left }); else { o.v = Math.max(o.v, v); o.left = Math.max(o.left, left); }
  };
  for (const date of trained.slice(-4)) {
    const f = dayInfo[date], ws = days[date];
    if (ws.some(quickRest)) give('ritmo', date);
    if (ws.some(w => w.rest >= 150) && f.nrep && f.reps / f.nrep <= 8) give('pesado', date);
    if (f.prs) give('recorde', date, Math.min(24, f.prs * 8));
    if (f.fails >= 3) give('falha', date);
    if (f.cardio >= 20) give('cardio', date);
    if (f.work >= 18) give('volume', date);
    if (f.warm >= 2) give('preparo', date);
    if (ws.some(w => w.full)) give('ficha', date);
  }
  if (streak >= 3) give('chama', today);
  for (const s of d.states) d.pas[STATES[s.k].eff[0]] += s.v;

  d.can = {};
  for (const c in CLASSES) d.can[c] = Object.entries(CLASSES[c].req).every(([a, v]) => d.base[a] >= v) && prs.length >= (CLASSES[c].prs || 0) || (c === hero.cls && hero.nodes.length > 1);
  d.cls = d.can[hero.cls] ? hero.cls : '';
  d.clsName = d.cls ? CLASSES[d.cls].n : 'Aprendiz';
  if (d.cls) d.pas[CLASSES[d.cls].pas[0]] += CLASSES[d.cls].pas[1];

  const A = d.attrs, P = d.pas;
  d.fight = {
    hp: Math.round((50 + A.hp * 6 + level * 4) * (1 + P.hp / 100)),
    atk: Math.round((8 + A.forca * 1.6 + level + d.dano) * (1 + P.dmg / 100)),
    armor: d.defesa,
    dbl: Math.min(60, Math.round(A.agilidade * 0.9) + P.dbl),
    dodge: Math.min(45, Math.round(A.agilidade * 0.4) + P.dodge),
    crit: Math.min(60, 5 + P.crit),
    def: Math.min(50, P.def),
    regen: Math.round(A.energia * 0.25) + P.regen,
    spec: 1 + (P.spec + A.energia) / 100,
    en: 20 + A.energia * 2 + P.en,
    enr: Math.round(2 + A.energia * 0.25),
    skills: [{ id: 'classe', ...(CLASSES[d.cls]?.spec || START_SPEC), en: CLASS_EN, ok: true }, ...d.bar.map(id => ({ ...SKILLS[id], ok: A[SKILLS[id].a] >= SKILLS[id].lv }))],
  };
  return d;
}

// Resumo de um período: séries por músculo (apoio vale meia), dias em que ele treinou, cardio e recordes
function weekStats(d, workouts, hero, from, to) {
  const sets = {}, seen = {}, days = new Set(); let cardio = 0;
  for (const m in MUSCLES) { sets[m] = 0; seen[m] = new Set(); }
  for (const w of workouts) if (w.date >= from && w.date <= to) for (const it of w.items) {
    const e = exInfo(it.ex, hero);
    for (const s of it.sets) {
      if (!setValid(s, e.kind)) continue;
      days.add(w.date); if (PAT[e.branch].g === 'Cardio') { cardio += e.kind === 'run' || e.kind === 'min' ? s.b : s.b / 60; continue; }
      if (!isWork(s) || PAT[e.branch].g === 'Mobilidade') continue;
      for (const m of e.p) { sets[m]++; seen[m].add(w.date); }
      for (const m of e.s) sets[m] += .5;
    }
  }
  return { sets, freq: Object.fromEntries(Object.entries(seen).map(([m, s]) => [m, s.size])), days: days.size, cardio, prs: d.prs.filter(p => p.date >= from && p.date <= to).length };
}
// Missões desta semana e as da semana passada que ficaram prontas sem receber o prêmio
function missionsOf(d, workouts, hero, today = iso(new Date())) {
  const now = weekOf(today), got = hero.miss || [];
  return [addDays(now, -7), now].flatMap(mon => { const w = weekStats(d, workouts, hero, mon, addDays(mon, 6)); return Object.entries(MISSIONS).map(([k, M]) => { const goal = M.goal(d.goal), v = Math.min(goal, M.now(w)), id = `${mon}:${k}`; return { id, k, goal, v, old: mon !== now, done: v >= goal, got: got.includes(id) }; }); }).filter(m => !m.old || m.done && !m.got);
}

// Número que parece erro de digitação, comparado com o maior já feito no exercício. sure = valores que a pessoa já confirmou neste treino
// Devolve o campo, o maior já feito e, se um zero ou uma vírgula resolve, o valor provável
function oddSet(id, s, workouts, hero, sure = [], skip = '') {
  const k = exInfo(id, hero).kind, S = [...workouts.filter(w => w.id !== skip).flatMap(w => w.items.filter(i => i.ex === id).flatMap(i => i.sets)), ...sure], top = f => S.reduce((n, x) => Math.max(n, x[f] || 0), 0);
  const ta = top('a'), tb = top('b'), out = (f, t) => { const v = +(s[f] / 10).toFixed(2); return { f, v: s[f], top: t, fix: t && v >= t * .5 && v <= t * 1.2 ? v : 0 }; };
  if ((k === 'load' || k === 'reps') && s.a > (ta ? Math.max(ta * 1.5, ta + 20) : k === 'load' ? 300 : 60)) return out('a', ta);
  if (k === 'run' && s.a > ta && (s.a > 60 || s.a / (s.b / 60) > 25)) return out('a', ta);
  if (s.b > tb && s.b > { load: tb && tb * 3 < 100 ? Math.max(50, tb * 3) : 100, reps: tb && tb * 3 < 150 ? Math.max(60, tb * 3) : 150, sec: 1200, min: 300, run: 600 }[k]) return out('b', tb);
  return null;
}

// Hora de subir a carga: 2 treinos seguidos completos com o mesmo peso, ou 2 repetições a mais na última série.
// O aumento fica entre 2% e 10%, a faixa indicada pelo ACSM
const stepUp = kg => +(kg < 10 ? kg + .5 : kg < 25 ? kg + 1 : Math.max(kg + 2.5, Math.round(kg * 1.05 / 2.5) * 2.5)).toFixed(2);
function nextLoad(id, workouts, hero, date) {
  if (exInfo(id, hero).kind !== 'load') return null;
  const goal = (hero.plans || []).flatMap(p => p.items).find(i => i.ex === id)?.reps || 10;
  const L = workouts.filter(w => w.date < date).sort((a, b) => b.date.localeCompare(a.date)).map(w => w.items.filter(i => i.ex === id).flatMap(i => i.sets.filter(s => isWork(s) && s.a > 0 && s.b > 0))).filter(s => s.length).slice(0, 2);
  const last = workouts.filter(w => w.date < date && w.items.some(i => i.ex === id)).map(w => w.date).sort().at(-1);
  if (!L.length || last < addDays(date, -21)) return null; // depois de 3 semanas parado, melhor voltar com calma
  const see = S => { const kg = Math.max(...S.map(s => s.a)), top = S.filter(s => s.a === kg), base = top.filter(s => s.t !== 'f'); return { kg, full: top.length >= 2 && (base.length ? base : top).every(s => s.b >= goal), extra: top.at(-1).b >= goal + 2 }; };
  const a = see(L[0]), b = L[1] && see(L[1]);
  if (!a.full || !(a.extra || b && b.full && b.kg === a.kg)) return null;
  return { from: a.kg, to: stepUp(a.kg), why: a.extra ? `Você passou de ${goal} repetições na última vez.` : `Você completou ${goal} repetições nos 2 últimos treinos.` };
}

// Conjunto mais forte com os itens que a pessoa tem e pode usar
function bestGear(workouts, hero, today) {
  const score = d => { const f = d.fight; return f.atk * (1 + f.dbl / 150) * (1 + f.crit * .008) * f.hp * (1 + f.armor / 100) / (1 - f.def / 100) / (1 - f.dodge / 100) * (1 + f.regen * 8 / f.hp) * (1 + f.en / 1000) * (1 + .12 * f.skills.filter(s => s.ok).length); };
  let d = derive(workouts, hero, today), gear = fullGear(d.gear), best = score(d); const first = best;
  for (let round = 0; round < 2; round++) for (const s of ['amuleto', ...RINGS, 'arma', 'armadura', 'cabeca', 'bracos', 'pernas', 'escudo', 'cinturao']) for (const id of d.owned) {
    if (!spotsFor(ITEMS[id]).includes(s) || gear[s] === id) continue;
    const g = wearItem(gear, id, s), q = derive(workouts, { ...hero, gear: g }, today), v = score(q);
    if (Object.values(g).every(x => !x || Object.values(q.gear).includes(x)) && v > best * 1.0001) { best = v; gear = g; }
  }
  return best > first * 1.0001 ? gear : null;
}

// Marcas mínimas para E, D, C, B, A e S. B fica no meio entre intermediário e avançado
function rankMarks(id, hero) {
  const T = RANK_TABLE[id]?.[hero.ref]; if (!T) return null;
  const B = RANK_BODY[hero.ref], fit = hero.bw && exInfo(id, hero).kind === 'load', v = T.map((x, i) => fit ? x * Math.pow(hero.bw / B.ref, B.exp[i]) : x);
  return [v[0], v[1], v[2], (v[2] + v[3]) / 2, v[3], v[4]];
}
// Ranking pela melhor marca: r de 0 (F) a 6 (S), quanto falta para o próximo e a série de 8 que chega lá
function rankOf(id, best, hero) {
  const M = rankMarks(id, hero); if (!M || !best) return null;
  let r = 0; while (r < 6 && best >= M[r] - 1e-6) r++;
  const lo = r ? M[r - 1] : 0, next = M[r], out = { r, next, pct: r === 6 ? 1 : Math.max(0, Math.min(1, (best - lo) / (next - lo))) };
  if (r < 6 && exInfo(id, hero).kind === 'load') { const kg = next / (1 + 8 / 30), q = kg < 25 ? 1 : 2.5; out.kg8 = Math.ceil(kg / q - 1e-9) * q; }
  return out;
}
// Todos os exercícios com tabela, do mais alto ao mais baixo, e a média geral
function ranksOf(d, hero) {
  const L = Object.keys(d.ex).map(id => ({ id, ...rankOf(id, d.ex[id].best, hero) })).filter(x => x.r !== undefined).sort((a, b) => b.r - a.r || b.pct - a.pct);
  return { list: L, avg: L.length ? Math.round(L.reduce((s, x) => s + x.r, 0) / L.length) : null };
}

const gateOk = (d, r) => { const g = REGIONS[r].gate; return TEST_OPEN || !g || (d.feat.prs >= g.prs && d.feat.weeks >= g.weeks); };

// Cada inimigo abre quando o anterior do caminho cai, e a região abre com o chefe da anterior. Quem já venceu alguém de uma região não é travado fora dela.
// Progresso salvo: hero.cleared conta os primeiros de STAGES (só os 12 comuns), hero.chiefs guarda 12 a 14 e hero.won, os demais
const OLD_CHIEF = i => i >= 12 && i <= 14;
const stageWon = (h, i) => OLD_CHIEF(i) ? (h.chiefs || []).includes(i) : i < h.cleared || (h.won || []).includes(i);
const trophyOf = i => TROPHIES.find(t => t.stage === i);
const trophyBonus = h => TROPHIES.reduce((n, t) => n + (stageWon(h, t.stage) ? t.v : 0), 0);
function winStage(h, i) {
  if (OLD_CHIEF(i)) { h.chiefs = [...new Set([...h.chiefs || [], i])]; return; }
  h.won = [...new Set([...h.won || [], i])];
  joinWon(h);
}
// Monstro vencido fora da ordem entra na contagem quando ela chega nele
function joinWon(h) {
  while ((h.won || []).includes(h.cleared)) h.cleared++;
  h.won = (h.won || []).filter(x => x > h.cleared);
  return h;
}
const prevStage = i => { const P = PATHS[STAGES[i].r], k = P.indexOf(i); return k ? P[k - 1] : STAGES[i].r ? PATHS[STAGES[i].r - 1].at(-1) : -1; };
const stageOpen = (h, i) => TEST_OPEN || stageWon(h, i) || prevStage(i) < 0 || stageWon(h, prevStage(i)) || PATHS[STAGES[i].r][0] === i && PATHS[STAGES[i].r].some(x => stageWon(h, x));

// Fase do corpo do herói, de 0 a 4: média do desenvolvimento de todos os músculos
const bodyAvg = d => { const v = Object.values(d.muscle); return v.reduce((s, x) => s + x, 0) / v.length; };
const bodyPhase = d => Math.min(4, Math.floor(bodyAvg(d) * 5 + .001));

// Dano e defesa de um item com os status dados
// n = nível de melhoria do item
const upVal = (v, n) => Math.round(v) + (n ? Math.max(n, Math.round(v * n * UP_PCT / 100)) : 0);
const power = (i, A, n = 0) => ({ dmg: i.dmg ? upVal(i.dmg[0] + A[i.by] * i.dmg[1] / 100, n) : 0, def: i.def ? upVal(i.def[0] + A[ARMOR_BY] * i.def[1] / 100, n) : 0 });
const isJewel = i => !i.dmg && !i.def;
const upOf = (hero, id) => Math.min(UP_MAX, Math.max(0, Math.floor(+hero.up?.[id]) || 0));
// Preço da tentativa: cresce com o nível que a peça pede e com o quanto ela já foi melhorada
const upCost = (i, n) => { const lv = Object.values(i.req || {})[0] || 0, base = isJewel(i) ? UP_JEWEL_BASE : 10 + lv * lv * .2; return Math.round(base * (1 + n / 2) / 5) * 5; };
// Tenta melhorar: cobra o ouro e sorteia. Devolve true, false ou null se não dá para tentar
function tryUp(hero, id, rnd = Math.random) {
  const n = upOf(hero, id), i = ITEMS[id], cost = i && upCost(i, n);
  if (!i || !hero.owned.includes(id) || n >= UP_MAX || hero.gold < cost) return null;
  hero.gold -= cost;
  const ok = rnd() * 100 >= UP_FAIL[n];
  if (ok) hero.up = { ...hero.up, [id]: n + 1 };
  return ok;
}
const canWear = (i, L) => Object.entries(i.req || {}).every(([g, v]) => L[g] >= v); // L = nível dos grupos musculares (d.reach)
const armorCut = def => 1 - 100 / (100 + def); // parte do dano que a defesa segura
// '' se dá para aprender, senão o motivo
function canLearn(d, id) {
  const s = SKILLS[id];
  return !s || d.skills.includes(id) ? 'tem' : s.prev && !d.skills.includes(s.prev) ? 'prev' : d.own[s.a] < s.lv ? 'lv' : d.points < s.cost ? 'pts' : '';
}

// Equipamento em uso: {espaço: id}. Aceita o formato antigo (anel, coroa e botas ficavam no lugar do colar)
// e nunca repete o mesmo item em dois espaços.
const spotsFor = i => i.slot === 'anel' ? RINGS : [i.slot];
function gearOf(gear, owned) {
  const g = {}, all = Object.entries(gear || {}).filter(([, id]) => ITEMS[id] && owned.includes(id)), used = id => Object.values(g).includes(id);
  for (const [s, id] of all) if (spotsFor(ITEMS[id]).includes(s) && !used(id)) g[s] = id;
  for (const [, id] of all) { const s = !used(id) && spotsFor(ITEMS[id]).find(s => !g[s]); if (s) g[s] = id; }
  return g;
}
// Veste um item e devolve o novo equipamento. Sem espaço escolhido, o anel vai para o primeiro livre.
// Todos os espaços são gravados, com '' nos vazios, para que tirar um item valha também ao juntar dois aparelhos
function wearItem(gear, id, spot) {
  const g = { ...gear }, S = spotsFor(ITEMS[id]), old = S.find(s => g[s] === id), to = S.includes(spot) ? spot : old || S.find(s => !g[s]) || S[0];
  if (old && old !== to) g[old] = g[to];
  g[to] = id;
  return fullGear(g);
}
const fullGear = g => Object.fromEntries(Object.keys(SLOTS).map(s => [s, g[s] || '']));

// Peça de set que o monstro deixa cair: uma que falta, primeiro do set da classe em uso
const setPieces = c => SET_SLOTS.map(s => `${c}-${s}`);
const stageSets = i => Object.keys(SETS).filter(c => SETS[c].stage === i);
// O chefe pode dar qualquer item que falta da região dele
// Chefes e subchefes repetem prêmios da região, mas nunca os de quem vem depois no caminho
const regionLoot = (i, k) => { const P = PATHS[STAGES[i].r]; return P.includes(k) && P.indexOf(k) <= P.indexOf(i); };
const stageLoot = i => Object.values(ITEMS).filter(x => x.id !== STAGES[i].drop && (STAGES[i].chief || STAGES[i].sub ? regionLoot(i, x.src.stage) || x.set && x.src.stage === STAGES[i].loot : x.src.stage === i || x.set && x.src.stage === STAGES[i].loot)).map(x => x.id);
function dropPiece(owned, stage, cls, rnd = Math.random) {
  const miss = stageLoot(stage).filter(id => ITEMS[id].set && !owned.includes(id)), mine = miss.filter(id => ITEMS[id].set === cls), l = mine.length ? mine : miss;
  return l[Math.floor(rnd() * l.length)] || '';
}
// Itens fora de set do monstro (anel, colar, escudo, cinturão): vêm todos na primeira vitória, já que repetir a luta só dá peça de set
const stageExtras = i => Object.values(ITEMS).filter(x => x.src.stage === i && !x.set && x.id !== STAGES[i].drop).map(x => x.id);
// Prêmio de uma vitória. Muda o herói e devolve o que entrou
function winPrize(h, i, cls, rnd = Math.random) {
  const first = !stageWon(h, i), s = STAGES[i], got = [], add = id => { if (id && !h.owned.includes(id)) { h.owned.push(id); got.push(id); } };
  if (first) { h.gold += s.gold; winStage(h, i); [s.drop, ...stageExtras(i)].forEach(add); add(dropPiece(h.owned, i, cls, rnd)); }
  else if (rnd() * 100 < REDROP) add(dropPiece(h.owned, i, cls, rnd));
  return { first, gold: first ? s.gold : 0, got };
}
// Ouro do treino: uma vez por dia treinado. Devolve quanto entrou
function payTrain(h, date) { if ((h.pay ||= []).includes(date)) return 0; h.pay.push(date); h.gold += TRAIN_GOLD; return TRAIN_GOLD; }

// ---------- Batalha por turnos ----------
const HEAVY_EVERY = 3;
function newBattle(d, stage) {
  const e = STAGES[stage], f = d.fight;
  return { stage, f, hp: f.hp, max: f.hp, en: Math.round(f.en * .6), enm: f.en, ehp: e.hp, emax: e.hp, eatk: e.atk, turn: 1, wall: 0, vul: 0, sure: false, over: '' };
}
const heavyNow = b => b.turn % HEAVY_EVERY === 0;
const canUse = (b, s) => !!s && s.ok && b.en >= s.en;

// Aplica um turno e devolve os eventos para a tela animar. act: 'atk', 'def' ou o id de uma habilidade levada para a luta
function battleTurn(b, act, rnd = Math.random) {
  const ev = [], f = b.f, S = f.skills.find(s => s.id === act);
  if (S && !canUse(b, S)) return ev;
  const foe = STAGES[b.stage], hold = 1 - armorCut(foe.def || 0);
  const hit = (m, tag) => {
    if (foe.dodge && rnd() * 100 < foe.dodge) { ev.push({ k: 'miss', tag }); return; }
    const crit = rnd() * 100 < f.crit;
    const v = Math.max(1, Math.round(f.atk * m * (crit ? 1.8 : 1) * (b.vul ? 1.25 : 1) * hold * (0.9 + rnd() * 0.2)));
    b.ehp = Math.max(0, b.ehp - v);
    ev.push({ k: 'hit', v, crit, tag, ehp: b.ehp });
  };
  const heal = v => { v = Math.min(b.max - b.hp, Math.round(v)); if (v > 0) { b.hp += v; ev.push({ k: 'heal', v, hp: b.hp }); } };
  const charge = v => { b.en = Math.min(b.enm, b.en + v); };

  if (S) {
    b.en -= S.en; ev.push({ k: 'skill', n: S.n, en: b.en });
    if (S.m) for (let i = 0; i < (S.hits || 1) && b.ehp > 0; i++) hit(S.m * f.spec, 'spec');
    if (S.wall) b.wall = S.wall;
    if (S.sure) b.sure = true;
    if (S.vul) b.vul = S.vul + 1;
    if (S.heal) heal(b.max * S.heal / 100 * (S.m ? 1 : f.spec));
    if (S.stun) b.stun = true;
  } else if (act === 'atk') {
    hit(1); charge(4);
    if (b.ehp > 0 && rnd() * 100 < f.dbl) hit(0.7, 'dbl');
  } else { charge(8); ev.push({ k: 'guard' }); }

  if (b.ehp <= 0) { b.over = 'win'; ev.push({ k: 'win' }); return ev; }

  const heavy = heavyNow(b);
  if (b.stun) { b.stun = false; ev.push({ k: 'stun' }); }
  else if (b.sure || rnd() * 100 < f.dodge) { b.sure = false; ev.push({ k: 'dodge' }); }
  else {
    let v = b.eatk * (heavy ? 2.2 : 1) * (0.9 + rnd() * 0.2) * (1 - armorCut(f.armor)) * (1 - f.def / 100);
    if (act === 'def') v *= 0.3;
    if (b.wall) v *= 0.35;
    v = Math.max(1, Math.round(v));
    b.hp = Math.max(0, b.hp - v);
    ev.push({ k: 'hurt', v, heavy, hp: b.hp });
  }
  if (b.wall) b.wall--;
  if (b.vul) b.vul--;
  if (b.hp <= 0) { b.over = 'lose'; ev.push({ k: 'lose' }); return ev; }
  heal(f.regen * (act === 'def' ? 2 : 1)); charge(f.enr);
  b.turn++;
  if (b.turn > 60) { b.over = 'lose'; ev.push({ k: 'lose' }); }
  return ev;
}

// Escolha de um jogador atento, usada para estimar a chance de vitória
function goodMove(b) {
  const can = b.f.skills.filter(s => canUse(b, s)), heavy = heavyNow(b), low = b.hp < b.max * .45;
  if (heavy) return (can.find(s => s.sure || s.wall || s.stun) || { id: 'def' }).id;
  if (low) { const h = can.filter(s => s.heal).sort((x, y) => y.heal - x.heal)[0]; if (h) return h.id; }
  const hitters = can.filter(s => s.m).sort((x, y) => y.m * (y.hits || 1) - x.m * (x.hits || 1));
  return hitters[0] && hitters[0].m * (hitters[0].hits || 1) > 1.2 ? hitters[0].id : 'atk';
}
function winChance(d, stage, n = 80) {
  let w = 0;
  for (let i = 0; i < n; i++) {
    const b = newBattle(d, stage);
    while (!b.over) battleTurn(b, goodMove(b));
    if (b.over === 'win') w++;
  }
  return w / n;
}

// ---------- Modo demonstração: treinos inventados, nunca salvos ----------
function demoData(today = iso(new Date()), weeks = 26) {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plan = [
    [['agachamento', 50, 8, .021], ['leg-press', 120, 10, .02], ['terra', 60, 6, .022], ['prancha', 0, 40, .03]],
    [['supino', 40, 8, .017], ['desenvolvimento', 24, 9, .015], ['triceps-corda', 20, 12, .02]],
    [['puxada', 45, 10, .018], ['remada-curvada', 40, 9, .018], ['rosca-direta', 20, 10, .014], ['corrida', 3, 21, .008]],
  ];
  const out = []; let n = 0;
  const start = addDays(weekOf(today), -7 * (weeks - 1));
  for (let w = 0; w < weeks; w++) for (const [k, off] of [[0, 0], [1, 2], [2, 4]]) {
    const date = addDays(start, w * 7 + off);
    if (date > today || (w % 7 === 3 && k === 2) || (w === 10 && k)) continue;
    const items = plan[k].map(([ex, a, b, g]) => {
      const kind = EXERCISES[ex].kind, up = 14 * (1 - Math.exp(-w / 10)), m = 1 + g * up + (r() - .5) * .035;
      if (kind === 'run') return { ex, sets: [{ t: 't', a: +(a * (1 + .03 * up)).toFixed(1), b: Math.round(b * (1 + .03 * up) / m) }] };
      if (kind === 'sec') return { ex, sets: [0, 1, 2].map(i => ({ t: i === 2 ? 'f' : 't', a: 0, b: Math.round(b * m) - i * 4 })) };
      const kg = Math.round(a * m / 2.5) * 2.5;
      return { ex, sets: [{ t: 'a', a: Math.round(kg / 5) * 2.5, b: 12 }, { t: 'p', a: Math.round(kg * .3) * 2.5, b: 5 }, { t: 't', a: kg, b }, { t: 't', a: kg, b }, { t: 'f', a: kg, b: b - 1 + Math.round(r() * 2) }] };
    });
    out.push({ id: 'demo' + n++, date, items, note: '', plan: 'p' + k, full: r() > .3, rest: Math.round(70 + r() * 50), skips: 3, dur: 52 + Math.round(r() * 14), u: 1 });
  }
  const item = (ex, sets, reps, rest) => ({ ex, sets, reps, rest, warm: EXERCISES[ex].kind === 'load' ? 1 : 0, prep: EXERCISES[ex].kind === 'load' ? 1 : 0, fail: true });
  const plans = [
    { id: 'p0', n: 'Pernas e core', items: [item('agachamento', 3, 8, 120), item('leg-press', 3, 10, 90), item('terra', 3, 6, 150), item('prancha', 3, 40, 60)] },
    { id: 'p1', n: 'Peito e ombro', items: [item('supino', 3, 8, 120), item('desenvolvimento', 3, 9, 90), item('triceps-corda', 3, 12, 60)] },
    { id: 'p2', n: 'Costas e corrida', items: [item('puxada', 3, 10, 90), item('remada-curvada', 3, 9, 90), item('rosca-direta', 3, 10, 60), { ...item('corrida', 1, 24, 60), fail: false }] },
  ];
  const hero = { ...newHero(), name: 'Kael', ref: 'm', bw: 80, cls: 'barbaro', cleared: 4, chiefs: [12], won: [15, 16, 17, 18, 19], gold: 280, plans, owned: ['espada-madeira', 'colete', 'dente', 'machado', 'guerreiro-cabeca', 'arqueiro-pernas', 'barbaro-cabeca', 'barbaro-armadura', 'barbaro-pernas', 'barbaro-arma', 'anel-gosma', 'colar-asa'], gear: { cabeca: 'barbaro-cabeca', armadura: 'barbaro-armadura', pernas: 'barbaro-pernas', arma: 'barbaro-arma', amuleto: 'dente', anel1: 'anel-gosma', anel2: 'anel-recorde' }, skills: ['golpe-pesado', 'mao-firme', 'golpes-rapidos', 'pes-leves', 'passo-de-sombra', 'postura-firme', 'pele-grossa', 'respirar', 'folego-longo'], bar: ['golpe-pesado', 'golpes-rapidos', 'respirar'] };
  return { workouts: out, hero };
}
