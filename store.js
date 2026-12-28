// Onde os dados ficam: uma cópia neste navegador e, quando disponível, a área privada da pessoa no banco do app.
// Um documento por treino e um para o herói. "u" é a hora da última mudança; "sy" é a última versão já salva no banco.
const Store = {
  uid: 'local', workouts: {}, hero: newHero(), draft: null, col: null, status: 'local',
  dirty: new Set(), sent: new Set(), busy: false, onchange: () => {},

  ls(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return null; }
  },
  read(uid) { const d = this.ls('rpgt:' + uid) || {}; return { workouts: d.workouts || {}, hero: { ...newHero(), ...d.hero }, draft: d.draft || null }; },
  load() { this.uid = this.ls('rpgt:last') || 'local'; Object.assign(this, this.read(this.uid)); },
  keep() { this.ls('rpgt:last', this.uid); this.ls('rpgt:' + this.uid, { workouts: this.workouts, hero: this.hero, draft: this.draft }); },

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
    const okId = i => typeof i === 'string' && /^[\w-]{1,60}$/.test(i), n = v => typeof v === 'number' && isFinite(v);
    const good = d.workouts.filter(w => okId(w?.id) && /^\d{4}-\d\d-\d\d$/.test(w.date) && Array.isArray(w.items) && w.items.every(i => okId(i?.ex) && Array.isArray(i.sets) && i.sets.every(s => s && SET_TYPES[s.t] && (s.a == null || n(s.a)) && n(s.b))));
    if (d.workouts.length && !good.length) return null;
    const hero = {}, base = newHero();
    for (const k in base) if (k in d.hero && typeof d.hero[k] === typeof base[k] && Array.isArray(d.hero[k]) === Array.isArray(base[k])) hero[k] = d.hero[k];
    if (hero.custom) hero.custom = hero.custom.filter(c => okId(c?.id) && typeof c.n === 'string' && PAT[c.branch] && ['load', 'reps', 'sec', 'min', 'run'].includes(c.kind));
    if (hero.up) hero.up = Object.fromEntries(Object.keys(hero.up).filter(id => ITEMS[id] && upOf(hero, id)).map(id => [id, upOf(hero, id)]));
    const fresh = good.filter(w => !this.workouts[w.id] || (w.u || 0) > this.workouts[w.id].u), sy = this.hero.sy;
    for (const w of fresh) { this.workouts[w.id] = { ...w, u: w.u || Date.now() }; this.dirty.add('w-' + w.id); }
    this.hero = this.hero.u ? this.mergeHero(hero) : { ...base, ...hero };
    this.hero.sy = sy; this.saveHero();
    return fresh.length;
  },

  mergeHero(r) {
    const h = this.hero, uni = (a, b) => [...new Set([...(a || []), ...(b || [])])], max = k => Math.max(h[k] || 0, r[k] || 0);
    const custom = Object.values(Object.fromEntries([...(r.custom || []), ...h.custom].map(c => [c.id, c])));
    return joinWon({ ...r, ...h, name: h.name || r.name || '', cls: h.cls || r.cls || '', nodes: uni(r.nodes, h.nodes), owned: uni(r.owned, h.owned), gear: { ...r.gear, ...h.gear }, custom, rests: { ...r.rests, ...h.rests }, skills: h.skills?.length ? h.skills : r.skills || [], bar: h.bar?.length ? h.bar : r.bar || [], plans: h.plans?.length ? h.plans : r.plans || [], gold: max('gold'), cleared: max('cleared'), chiefs: uni(r.chiefs, h.chiefs), won: uni(r.won, h.won), miss: uni(r.miss, h.miss), ref: h.ref || r.ref || '', bw: h.bw || r.bw || 0, up: Object.fromEntries([...new Set([...Object.keys(r.up || {}), ...Object.keys(h.up || {})])].filter(id => ITEMS[id]).map(id => [id, Math.max(upOf(r, id), upOf(h, id))])), sy: r.u });
  },
  take(snap) {
    let changed = false;
    const seen = {};
    for (const doc of snap.docs) {
      const r = JSON.parse(JSON.stringify(doc.data() || {}));
      seen[doc.id] = r.u || 0;
      if (doc.id === 'hero') {
        const h = this.hero;
        if (r.u === h.u) h.sy = r.u;
        else if (this.sent.has(r.u)) continue;
        else if (!h.u || h.u === h.sy) { this.hero = { ...newHero(), ...r, sy: r.u }; changed = true; }
        else if (r.u !== h.sy) { this.hero = this.mergeHero(r); this.hero.u = Date.now(); this.dirty.add('hero'); changed = true; }
      } else if (r.id && r.date && Array.isArray(r.items) && r.u > (this.workouts[r.id]?.u || 0)) { this.workouts[r.id] = r; changed = true; }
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
