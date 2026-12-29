// Onde os dados ficam: uma cópia neste navegador e, quando disponível, a área privada da pessoa no banco do app.
// Um documento por treino e um para o herói. "u" é a hora da última mudança; "sy" é a última versão já salva no banco.
// Tudo o que entra (navegador, conta ou arquivo) passa por aqui: um dado estragado sai sem derrubar o resto
const okId = i => typeof i === 'string' && /^[\w-]{1,60}$/.test(i) && i !== '__proto__' && i !== 'constructor', okObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const okNum = (v, max, min = 0) => typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : min, okText = (t, n) => typeof t === 'string' ? t.slice(0, n) : '';
const okDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && s >= FIRST_DAY && s <= addDays(iso(new Date()), 2) && iso(parseDay(s)) === s;
const okTime = t => okNum(t, Date.now() + 864e5);
function cleanWork(w) {
  if (!okObj(w) || !okId(w.id) || !okDay(w.date)) return null;
  const o = { ...w, u: okTime(w.u) }; if (w.del) return { id: w.id, date: w.date, items: [], del: true, u: o.u };
  o.items = (Array.isArray(w.items) ? w.items : []).filter(i => okObj(i) && okId(i.ex) && Array.isArray(i.sets)).map(i => ({ ...i, sets: i.sets.filter(s => okObj(s) && typeof s.t === 'string' && Object.hasOwn(SET_TYPES, s.t) && typeof s.b === 'number' && isFinite(s.b)).map(s => ({ ...s, a: okNum(s.a, 5000), b: okNum(s.b, 5000) })) })).filter(i => i.sets.length);
  if (!o.items.length) return null;
  for (const k of ['rest', 'dur', 'skips']) if (k in o && !(o[k] = okNum(o[k], 5000))) delete o[k];
  for (const k of ['note', 'planN', 'plan']) if (k in o) o[k] = okText(o[k], 200);
  return o;
}
function cleanHero(r) {
  const b = newHero(), h = okObj(r) ? { ...r } : {};
  for (const k in b) if (!(k in h) || h[k] === null || typeof h[k] !== typeof b[k] || Array.isArray(h[k]) !== Array.isArray(b[k]) || typeof h[k] === 'number' && !isFinite(h[k])) h[k] = b[k];
  const uniq = (l, f) => [...new Set(l.filter(f))], keep = (o, f) => Object.fromEntries(Object.entries(o).filter(([k, v]) => f(k, v))), has = (O, k) => typeof k === 'string' && Object.hasOwn(O, k);
  h.name = okText(h.name, 20); h.goal = Math.round(okNum(h.goal, 7, 1)); h.gold = Math.floor(okNum(h.gold, 1e9)); h.cleared = Math.floor(okNum(h.cleared, 12)); h.bw = h.bw >= 30 && h.bw <= 250 ? h.bw : 0; h.u = okTime(h.u); h.bk = okNum(h.bk, Date.now()); h.bkz = okNum(h.bkz, Date.now());
  if (!has(CLASSES, h.cls)) h.cls = ''; if (!['m', 'f'].includes(h.ref)) h.ref = '';
  for (const k of ['chiefs', 'won']) h[k] = uniq(h[k], i => Number.isInteger(i) && STAGES[i]);
  for (const k of ['nodes', 'miss', 'pay']) h[k] = uniq(h[k], i => typeof i === 'string');
  h.owned = uniq(h.owned, i => has(ITEMS, i)); h.skills = uniq(h.skills, i => has(SKILLS, i)); h.bar = uniq(h.bar, i => has(SKILLS, i)).slice(0, BAR);
  STAGES.forEach((_, i) => { if (stageWon(h, i)) for (const x of stageExtras(i)) if (!h.owned.includes(x)) h.owned.push(x); }); // quem venceu antes da v10.8 recebe o que hoje vem na primeira vitória
  h.gear = keep(h.gear, (k, v) => v === '' || has(ITEMS, v)); h.up = Object.fromEntries(Object.keys(h.up).filter(i => has(ITEMS, i) && upOf(h, i)).map(i => [i, upOf(h, i)]));
  h.custom = h.custom.filter(c => okObj(c) && okId(c.id) && typeof c.n === 'string' && has(PAT, c.branch) && ['load', 'reps', 'sec', 'min', 'run'].includes(c.kind)).map(c => ({ ...c, n: c.n.slice(0, 40) }));
  h.rests = Object.fromEntries(Object.entries(h.rests).filter(([k, v]) => okId(k) && okObj(v) && [v.t, v.a].every(n => typeof n === 'number' && isFinite(n))).map(([k, v]) => [k, { t: okNum(v.t, 900), a: okNum(v.a, 900) }]));
  h.plans = h.plans.filter(p => okObj(p) && okId(p.id) && Array.isArray(p.items)).slice(0, 5).map(p => ({ ...p, n: okText(p.n, 30), items: p.items.filter(i => okObj(i) && okId(i.ex)).map(i => ({ ...i, sets: Math.round(okNum(i.sets, 20, 1)), reps: okNum(i.reps, 5000, 1), rest: okNum(i.rest, 900), warm: Math.round(okNum(i.warm, 10)), prep: Math.round(okNum(i.prep, 10)) })) }));
  return h;
}
function cleanDraft(d) {
  if (!okObj(d) || !Array.isArray(d.items)) return null;
  const v = x => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, 12) : '';
  return { ...d, id: okId(d.id) ? d.id : '', date: okDay(d.date) ? d.date : iso(new Date()), note: okText(d.note, 200), items: d.items.filter(i => okObj(i) && okId(i.ex) && Array.isArray(i.sets)).map(i => ({ ...i, sets: i.sets.filter(okObj).map(s => ({ ...s, t: Object.hasOwn(SET_TYPES, s.t) ? s.t : 't', a: v(s.a), b: v(s.b), ok: !!s.ok })) })) };
}
const cleanWorks = o => Object.fromEntries(Object.values(okObj(o) ? o : {}).map(cleanWork).filter(Boolean).map(w => [w.id, w]));
const Store = {
  uid: 'local', workouts: {}, hero: newHero(), draft: null, col: null, status: 'local',
  dirty: new Set(), sent: new Set(), busy: false, onchange: () => {},

  ls(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return null; }
  },
  read(uid) { const d = this.ls('rpgt:' + uid) || {}; return { workouts: cleanWorks(d.workouts), hero: cleanHero(d.hero), draft: cleanDraft(d.draft) }; },
  load() { this.uid = this.ls('rpgt:last') || 'local'; Object.assign(this, this.read(this.uid)); },
  keep() {
    this.ls('rpgt:last', this.uid); const ok = this.ls('rpgt:' + this.uid, { workouts: this.workouts, hero: this.hero, draft: this.draft }), was = this.full;
    this.full = !ok; if (this.full && !was) this.onfull();
  },
  onfull: () => {}, onother: () => {},
  // Outra aba do app mudou os dados: fica com a versão mais nova de cada treino e do herói, para uma aba não apagar o que a outra salvou
  other() {
    if (!this.ls('rpgt:' + this.uid)) return;
    const d = this.read(this.uid); let ch = false;
    for (const id in d.workouts) if ((d.workouts[id].u || 0) > (this.workouts[id]?.u || 0)) { this.workouts[id] = d.workouts[id]; ch = true; }
    if ((d.hero.u || 0) > (this.hero.u || 0)) { this.hero = d.hero; ch = true; }
    const dr = JSON.stringify(d.draft) !== JSON.stringify(this.draft); if (dr) this.draft = d.draft;
    if (ch || dr) this.onother(dr);
  },

  list() { return Object.values(this.workouts).filter(w => !w.del).sort((a, b) => b.date.localeCompare(a.date) || b.u - a.u); },
  saveWorkout(w) { this.workouts[w.id] = { ...w, u: Date.now() }; this.push('w-' + w.id); },
  removeWorkout(id) { this.workouts[id] = { id, date: this.workouts[id].date, items: [], del: true, u: Date.now() }; this.push('w-' + id); },
  saveHero() { this.hero.u = Date.now(); this.push('hero'); },

  push(key) { this.keep(); this.dirty.add(key); this.flush(); },
  async flush() {
    if (!this.col || !this.ready || this.busy) return;
    this.busy = true;
    while (this.dirty.size) {
      const key = this.dirty.values().next().value; this.dirty.delete(key);
      const src = key === 'hero' ? this.hero : this.workouts[key.slice(2)];
      if (!src) continue;
      const { sy, ...body } = JSON.parse(JSON.stringify(src));
      this.sent.add(body.u);
      try {
        await this.col.doc(key).set(body);
        if (key === 'hero') { this.hero.sy = body.u; this.keep(); }
        this.set('sync'); this.fails = 0;
      } catch (e) {
        this.dirty.add(key); this.set('erro');
        this.fails = (this.fails || 0) + 1;
        if (['unavailable', 'resource_exhausted'].includes(e?.code) && this.fails < 6) setTimeout(() => this.flush(), 2000 * this.fails + Math.random() * 1000);
        break;
      }
    }
    this.busy = false;
  },
  set(s) { if (this.status !== s) { this.status = s; this.onchange(false); } },

  // Todos os dados em texto. hero traz fichas, exercícios criados, itens e progresso; os status são sempre recalculados dos treinos,
  // então "resumo" serve só para leitura. v = versão do formato: mudar quando um app antigo não conseguir mais ler
  copy(resumo) { const { sy, ...hero } = this.hero; return JSON.stringify({ app: 'rpg-treino', v: 1, exportado: new Date().toISOString(), resumo, hero, workouts: this.list() }, null, 1); },
  // Junta uma cópia com o que já existe aqui, sem apagar nada. Devolve quantos treinos entraram, ou null se o texto não serve
  paste(text) {
    let d; try { d = JSON.parse(text); } catch { return null; }
    if (d?.app !== 'rpg-treino' || !Array.isArray(d.workouts) || !d.hero || typeof d.hero !== 'object') return null;
    const good = d.workouts.map(cleanWork).filter(w => w && !w.del);
    if (d.workouts.length && !good.length) return null;
    const all = cleanHero(d.hero), base = newHero(), hero = Object.fromEntries(Object.keys(base).map(k => [k, all[k]]));
    const first = !this.list().length, fresh = good.filter(w => !this.workouts[w.id] || (w.u || 0) > this.workouts[w.id].u), sy = this.hero.sy;
    for (const w of fresh) { this.workouts[w.id] = { ...w, u: w.u || Date.now() }; this.dirty.add('w-' + w.id); }
    this.hero = this.hero.u ? this.mergeHero(hero) : { ...base, ...hero };
    if (first) this.hero.bk = Math.max(this.hero.bk || 0, Math.min(Date.now(), Date.parse(d.exportado) || 0)); // o arquivo importado já é a cópia
    this.hero.sy = sy; this.saveHero();
    return fresh.length;
  },

  mergeHero(r) {
    const h = this.hero, uni = (a, b) => [...new Set([...(a || []), ...(b || [])])], max = k => Math.max(h[k] || 0, r[k] || 0);
    const custom = Object.values(Object.fromEntries([...(r.custom || []), ...h.custom].map(c => [c.id, c])));
    return joinWon({ ...r, ...h, name: h.name || r.name || '', cls: h.cls || r.cls || '', nodes: uni(r.nodes, h.nodes), owned: uni(r.owned, h.owned), gear: { ...r.gear, ...h.gear }, custom, rests: { ...r.rests, ...h.rests }, skills: h.skills?.length ? h.skills : r.skills || [], bar: h.bar?.length ? h.bar : r.bar || [], plans: h.plans?.length ? h.plans : r.plans || [], gold: max('gold'), cleared: max('cleared'), chiefs: uni(r.chiefs, h.chiefs), won: uni(r.won, h.won), miss: uni(r.miss, h.miss), pay: uni(r.pay, h.pay), ref: h.ref || r.ref || '', bw: h.bw || r.bw || 0, bk: max('bk'), bkz: max('bkz'), up: Object.fromEntries([...new Set([...Object.keys(r.up || {}), ...Object.keys(h.up || {})])].filter(id => ITEMS[id]).map(id => [id, Math.max(upOf(r, id), upOf(h, id))])), sy: r.u });
  },
  take(snap) {
    let changed = false;
    const seen = {};
    for (const doc of snap.docs) {
      const r = JSON.parse(JSON.stringify(doc.data() || {}));
      seen[doc.id] = r.u || 0;
      if (doc.id === 'hero') {
        const h = this.hero; Object.assign(r, cleanHero(r));
        if (r.u === h.u) h.sy = r.u;
        else if (this.sent.has(r.u)) continue;
        else if (!h.u || h.u === h.sy) { this.hero = { ...newHero(), ...r, sy: r.u }; changed = true; }
        else if (r.u !== h.sy) { this.hero = this.mergeHero(r); this.hero.u = Date.now(); this.dirty.add('hero'); changed = true; }
      } else { const w = cleanWork(r); if (w && w.u > (this.workouts[w.id]?.u || 0)) { this.workouts[w.id] = w; changed = true; } }
    }
    if (!snap.metadata.fromCache) {
      this.ready = true;
      if (this.hero.u > (seen.hero || 0) && !this.sent.has(this.hero.u)) this.dirty.add('hero');
      for (const id in this.workouts) if (this.workouts[id].u > (seen['w-' + id] || 0) && !this.sent.has(this.workouts[id].u)) this.dirty.add('w-' + id);
      this.set('sync'); this.flush();
    }
    this.keep();
    if (changed) this.onchange(true);
  },
  async connect() {
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      if (id !== this.uid) {
        const mine = this.read(id);
        if (this.uid === 'local') {
          const h = this.hero; this.hero = mine.hero;
          if (h.u) { this.hero = mine.hero.u ? Object.assign(this, { hero: h }).mergeHero(mine.hero) : h; this.hero.u = Date.now(); }
          this.workouts = { ...mine.workouts, ...this.workouts }; this.draft ||= mine.draft; this.ls('rpgt:local', null);
        } else Object.assign(this, mine);
        this.uid = id; this.keep(); this.onchange(true);
      }
      this.col = db.collection('data/users/' + id);
      this.col.onSnapshot(s => this.take(s), () => { this.col = null; this.set('erro'); });
    } catch { this.set('erro'); }
  },
};
