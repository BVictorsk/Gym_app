// Telas e interação. Cada tela é uma função que devolve HTML; os botões chamam ACT[data-act].
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 1) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d });
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) && n > 0 ? Math.min(n, 5000) : 0; };
const plural = (n, a, b) => `${nf(n)} ${n === 1 ? a : b}`;
const today = () => iso(new Date());
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WD = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const dayName = s => { const t = today(); if (s === t) return 'Hoje'; if (s === addDays(t, -1)) return 'Ontem'; const d = parseDay(s); return `${WD[(d.getDay() + 6) % 7]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
const TABS = [['treino', 'Treino', 'forca'], ['fichas', 'Fichas', 'arvore'], ['evolucao', 'Evolução', 'chama'], ['heroi', 'Herói', 'heroi'], ['equipar', 'Equipar', 'armadura'], ['aventura', 'Aventura', 'aventura']];

let demo = null, tab = 'treino', D, ui = { plan: 0, sub: 'fund', grp: '', ex: '', month: today().slice(0, 7), slot: 'arma', range: 0 }, battle = null, rest = null, playing = false;
const hero = () => demo ? demo.hero : Store.hero;
const list = () => demo ? [...demo.workouts].sort((a, b) => b.date.localeCompare(a.date)) : Store.list();
const getDraft = () => demo ? demo.draft : Store.draft;
const setDraft = d => { if (demo) demo.draft = d; else { Store.draft = d; Store.keep(); } };
const saveHero = () => { if (!demo) Store.saveHero(); };
const calc = () => D = derive(list(), hero());
const ex = id => exInfo(id, hero());

const setText = (s, k) => {
  const f = { a: ' (aquec.)', p: ' (prep.)', f: ' (falha)' }[s.t] || '';
  if (k === 'load') return `${nf(s.a, 2)} kg × ${nf(s.b)}${f}`;
  if (k === 'reps') return `${nf(s.b)} rep${s.a ? ` +${nf(s.a, 2)} kg` : ''}${f}`;
  if (k === 'run') return `${nf(s.a, 2)} km em ${nf(s.b)} min${f}`;
  return `${nf(s.b)} ${k === 'sec' ? 's' : 'min'}${f}`;
};
const METRIC = { load: ['1RM estimado', 'kg'], reps: ['Repetições, com peso extra convertido', 'rep'], sec: ['Melhor tempo', 's'], min: ['Maior duração', 'min'], run: ['Velocidade equivalente em 5 km', 'km/h'] };

// ---------- Telas ----------
const VIEW = {
  treino() {
    const dr = getDraft(); if (dr) return editor(dr);
    const h = hero(), ws = list(), mon = weekOf(today()), done = D.weekDays[mon] || 0, ni = nextPlan(), np = h.plans[ni];
    return `<header class="scene"><canvas class="bg" data-scene="forest"></canvas><canvas class="hero" data-hero></canvas>
      <div class="tag"><h1>${esc(h.name || 'Aventureiro')}</h1><p>${D.clsName}, nível ${D.level}</p><button class="gear" data-act="config" aria-label="Configurações">${icon('config', '#fff1e4', 28)}</button></div></header>
    <div class="wrap cols"><section class="stack">
      <div><div class="row sp sm"><span>Experiência</span><span>${nf(D.xpIn)} de ${nf(D.xpNeed)}</span></div><div class="bar"><i style="width:${D.xpIn / D.xpNeed * 100}%"></i></div></div>
      ${np ? `<button class="go" data-act="startPlan" data-i="${ni}">Treinar ficha ${LET[ni]}<small>${esc(np.n)}, ${plural(np.items.length, 'exercício', 'exercícios')}</small></button><button class="ghost" data-act="start">Treino livre</button>` : `<button class="go" data-act="start">Começar treino</button>${ws.length ? `<button class="ghost" data-act="repeat" data-id="${esc(ws[0].id)}">Repetir o último treino</button>` : ''}<button class="ghost" data-act="goPlans">Montar minhas fichas A a E</button>`}
      ${backupCard()}${ws.length ? fightCard() : ''}
      <div class="panel"><div class="row sp"><h2>Semana</h2><span class="sm">${done >= D.goal ? 'Meta cumprida' : `${done} de ${D.goal} treinos`}</span></div>
        <div class="week">${WD.map((n, i) => { const d = addDays(mon, i), on = D.trained.includes(d); return `<span class="${on ? 'on' : ''} ${d === today() ? 'now' : ''}"><i>${on ? icon('forca', '#fff6e8', 20) : ''}</i>${n}</span>`; }).join('')}</div>
        <p class="sm dim">${D.streak ? `${plural(D.streak, 'semana seguida', 'semanas seguidas')} na meta. ` : ''}Cada dia de treino dá ${TRAIN_GOLD} de ouro, e cumprir a meta dá mais experiência.</p>
        ${missionList()}
        <div class="row sm"><label for="goal" class="grow">Meta por semana</label><select id="goal" style="width:auto">${[2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === D.goal ? 'selected' : ''}>${n} treinos</option>`).join('')}</select></div></div>
      ${D.states.length ? `<button class="panel sts" data-act="seeStates"><span class="row sp"><span class="h2">Estados ativos</span><span class="sm dim">Ver detalhes</span></span><span class="two">${D.states.map(s => `<span class="row">${icon(STATES[s.k].i, STATE_COLOR[s.k], 28)}<span><b>${STATES[s.k].n}</b><span class="sm dim">${stateFx(s)}</span></span></span>`).join('')}</span></button>` : ''}
    </section>
    <section class="stack"><h2>${ws.length ? 'Últimos treinos' : 'Como funciona'}</h2>
      ${ws.length ? `<ul class="log">${ws.slice(0, ui.all ? 999 : 6).map(w => `<li><details><summary><span class="grow"><span class="h3">${dayName(w.date)}</span><span class="sm dim">${[plural(w.items.length, 'exercício', 'exercícios'), (v => v && 'volume ' + kgText(v))(workVol(w, h)), w.planN && 'Ficha ' + esc(w.planN), w.dur && w.dur + ' min', w.rest && w.rest + ' s entre séries', w.skips && plural(w.skips, 'descanso pulado', 'descansos pulados')].filter(Boolean).join(', ')}</span></span></summary><div class="stack"><div class="row acts3"><button data-act="edit" data-id="${esc(w.id)}">Editar</button><button data-act="toPlan" data-id="${esc(w.id)}" aria-label="Salvar como ficha">Ficha</button><button data-act="del" data-id="${esc(w.id)}" data-ask="Apagar mesmo?">Apagar</button></div>
        ${w.items.map(i => { const e = ex(i.ex); return `<div><button class="lnk" data-act="info" data-id="${esc(i.ex)}">${esc(e.n)}</button><div class="sets">${i.sets.map(s => setText(s, e.kind)).join(', ')}</div></div>`; }).join('')}${w.note ? `<p class="sm">${esc(w.note)}</p>` : ''}</div></details></li>`).join('')}</ul>${ws.length > 6 && !ui.all ? '<button class="ghost" data-act="all">Ver todos</button>' : ''}`
      : `<ul class="log"><li><h3>Registre suas séries</h3><p class="dim">Aquecimento, preparação, trabalho ou falha, com carga e repetições. O descanso é do jeito que você definir.</p></li>
        <li><h3>Cada exercício sobe um status</h3><p class="dim">Supino dá Força, corrida dá Energia, saltos dão Agilidade e séries longas dão HP. Os status liberam habilidades e 14 classes, e o volume (repetições x peso) sobe o nível dos músculos, que libera equipamento.</p></li>
        <li><h3>Lute com o que você construiu</h3><p class="dim">Enfrente monstros quando quiser. A Energia que paga os golpes vem do cardio e de pular o descanso.</p></li></ul>`}
      ${!demo && ws.length < 3 ? '<button class="ghost" data-act="demoOn">Ver com 6 meses de treino de exemplo</button>' : ''}
      <p class="sm dim" id="sync">${syncText()}</p>${demo ? '' : '<button class="ghost" data-act="config">Configurações e exportar dados</button>'}</section></div>`;
  },

  evolucao() {
    const [y, m] = ui.month.split('-').map(Number), inM = o => o.date.startsWith(ui.month);
    const ids = Object.keys(D.ex).sort((a, b) => D.ex[b].log.length - D.ex[a].log.length);
    if (ui.ex && !D.ex[ui.ex]) ui.ex = '';
    const R = +ui.range, c = { a: 0, p: 0, t: 0, f: 0 }; let vol = 0, n = 0, km = 0;
    for (const w of list().filter(inM)) for (const i of w.items) for (const s of i.sets) { const k = ex(i.ex).kind; c[s.t]++; n++; vol += setVol(s, ex(i.ex), bodyKg(hero())); if (k === 'run') km += s.a; }
    const prs = D.prs.filter(inM).reverse(), days = D.trained.filter(d => d.startsWith(ui.month)).length;
    return `<div class="wrap cols"><section class="stack all"><h1>${R ? `Últimos ${R} meses` : `Desempenho em ${MONTHS[m - 1]}`}</h1>
      <div class="opts four">${[[0, 'Mês'], [3, '3 meses'], [6, '6 meses'], [12, '12 meses']].map(([k, l]) => `<button data-act="range" data-n="${k}" aria-pressed="${R === k}">${l}</button>`).join('')}</div>
      <div class="row wrapx pair">${R ? '' : `<div class="row"><button data-act="month" data-n="-1" aria-label="Mês anterior">‹</button><span class="grow" style="text-align:center">${MONTHS[m - 1]} de ${y}</span><button data-act="month" data-n="1" aria-label="Próximo mês" ${ui.month >= today().slice(0, 7) ? 'disabled' : ''}>›</button></div>`}
      <select id="exsel" aria-label="O que mostrar no gráfico"><option value="">Desempenho geral</option>${ids.map(i => `<option value="${esc(i)}" ${i === ui.ex ? 'selected' : ''}>${esc(ex(i).n)}</option>`).join('')}</select></div>
      <div class="opts two" role="group" aria-label="Medida do gráfico">${[['', 'Evolução'], ['vol', 'Volume']].map(([k, l]) => `<button data-act="met" data-id="${k}" aria-pressed="${(ui.met || '') === k}">${l}</button>`).join('')}</div>
      <div class="panel"><div class="row sp wrapx" id="chead"></div><svg id="chart" role="img" aria-label="Gráfico de linha do desempenho"></svg><p class="tip sm" id="ctip"></p><div id="ctab"></div></div></section>
      ${R ? monthsView() : `<section class="panel"><h2>O mês em números</h2><div class="stats"><div><b>${days}</b><span>dias de treino</span></div><div><b>${prs.length}</b><span>recordes</span></div><div><b>${kgText(vol)}</b><span>volume</span></div></div>
        ${n ? Object.entries(SET_TYPES).map(([k, l]) => `<div><div class="row sp sm"><span>${l}</span><span>${plural(c[k], 'série', 'séries')}</span></div><div class="bar"><i style="width:${c[k] / n * 100}%;background:${SET_COLOR[k]}"></i></div></div>`).join('') : '<p class="dim">Nenhuma série neste mês.</p>'}${km ? `<p class="sm">${nf(km)} km percorridos.</p>` : ''}</section>
      ${rankPanel()}
      ${musclePanel()}
      <section class="panel"><h2>Recordes do mês</h2>${prs.length ? `<ul class="log">${prs.slice(0, 8).map(p => { const k = ex(p.ex).kind; return `<li><div class="row sp"><b>${esc(ex(p.ex).n)}</b><span>+${nf((p.to / p.from - 1) * 100)}%</span></div><span class="sm dim">${nf(p.from)} para ${nf(p.to)} ${METRIC[k][1]}, ${dayName(p.date).toLowerCase()}</span></li>`; }).join('')}</ul>` : '<p class="dim">Um recorde aparece quando você supera sua melhor marca em um exercício. Ele vale 50 de experiência e ativa a Fúria do recorde nas lutas.</p>'}</section>`}</div>`;
  },

  heroi() {
    const h = hero(), F = D.fight;
    const SUB = {
      fund: () => `<div class="wrap cols" style="padding:0">${bodyPanel()}${trophyPanel()}${powerPanels()}${Object.entries(ATTRS).map(([k, a]) => { const lo = pointsFor(D.base[k]), hi = pointsFor(D.base[k] + 1), top = Object.values(EXERCISES).filter(e => PAT[e.branch].a === k); return `<section class="panel"><div class="attr">${icon(k, 0, 40)}<div><h2>${a.n}</h2><span class="sm dim">${nf(D.pts[k])} pontos no total</span></div>${statVal(k)}</div>
          <div><div class="bar"><i style="width:${Math.max(0, (D.pts[k] - lo) / (hi - lo) * 100)}%;background:${ATTR_COLOR[k]}"></i></div><div class="row sp sm"><span>Nível ${D.base[k]} no treino</span><span>faltam ${nf(Math.max(.1, hi - D.pts[k]))}</span></div></div><p class="sm">${a.d}${statNote(k)}</p>
          <ul class="perks">${a.perks.map(([lv, b, v]) => `<li class="${D.base[k] >= lv ? 'on' : ''}"><b>${lv}</b><span>${BONUS[b](v)}</span></li>`).join('')}</ul>${top.length ? `<button data-act="byAttr" data-id="${k}">Ver exercícios de ${a.n}</button>` : ''}</section>`; }).join('')}
          <section class="panel"><h2>Em combate</h2><div class="stats">${[['Vida', F.hp], ['Energia', F.en], ['Energia por turno', '+' + F.enr], ['Cura por turno', F.regen], ['Crítico', F.crit + '%'], ['Golpe duplo', F.dbl + '%'], ['Esquiva', F.dodge + '%'], ['Dano segurado', Math.round((1 - (1 - armorCut(F.armor)) * (1 - F.def / 100)) * 100) + '%'], ['Habilidades', '+' + Math.round(F.spec * 100 - 100) + '%']].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div></section></div>`,
      hab: () => skillPanel(),
      est: () => `<div class="panel"><h2>Estados</h2><p class="sm dim">O jeito que você treina muda seu herói por alguns dias. Marque ✓ logo que terminar cada série para o app medir seu ritmo.</p>${Object.keys(STATES).map(k => stateRow(D.states.find(s => s.k === k) || { k })).join('')}</div>`,
      cls: () => `<div class="wrap cols" style="padding:0">${Object.entries(CLASSES).sort((a, b) => (b[0] === D.cls) - (a[0] === D.cls) || !!D.can[b[0]] - !!D.can[a[0]]).map(([k, c]) => { const ok = D.can[k], on = D.cls === k; return `<section class="panel clsc ${ok ? '' : 'no'}"><canvas data-cls="${k}" class="spr"></canvas><div class="stack" style="gap:6px"><h2>${c.n}</h2><p class="sm">${c.d} ${BONUS[c.pas[0]](c.pas[1]).replace(/^c/, 'C')}.</p><p class="sm dim">${c.spec.n} (${CLASS_EN} de energia): ${c.spec.d}</p>
          ${ok ? '' : `<div class="sm">${Object.entries(c.req).map(([a, v]) => `<div class="row sp"><span>${ATTRS[a].n}</span><span>${D.base[a] >= v ? '✓ ' : ''}${Math.min(D.base[a], v)} de ${v}</span></div>`).join('')}${c.prs ? `<div class="row sp"><span>Recordes</span><span>${Math.min(D.prs.length, c.prs)} de ${c.prs}</span></div>` : ''}</div>`}
          ${setLine(k)}<button data-act="cls" data-id="${k}" ${ok && !on ? '' : 'disabled'}>${on ? 'Em uso' : ok ? 'Usar classe' : 'Bloqueada'}</button></div></section>`; }).join('')}</div>`,
    };
    return `<div class="wrap"><div class="row"><canvas data-hero class="spr"></canvas><div class="grow stack"><h1>${esc(h.name || 'Aventureiro')}</h1><p>${D.clsName}, nível ${D.level}</p><button class="ghost" data-act="config">Configurações</button></div></div>
      <div class="opts subs">${[['fund', 'Status'], ['hab', 'Habilidades'], ['cls', 'Classes'], ['est', 'Estados']].map(([k, l]) => `<button class="${ui.sub === k ? 'sel' : ''}" data-act="sub" data-id="${k}" aria-pressed="${ui.sub === k}">${l}${k === 'hab' && canSpend() ? '<i class="dot" title="Pontos para usar"></i>' : ''}</button>`).join('')}</div>${(SUB[ui.sub] || SUB.fund)()}</div>`;
  },

  equipar() {
    const h = hero(), G = D.gear, s = SLOTS[ui.slot] ? ui.slot : 'arma', on = ITEMS[G[s]], fit = Object.values(ITEMS).filter(i => spotsFor(i).includes(s));
    const val = i => { const p = power(i, D.attrs, upOf(h, i.id)); return p.dmg + p.def; }, own = fit.filter(i => D.owned.includes(i.id)).sort((a, b) => (b.id === G[s]) - (a.id === G[s]) || val(b) - val(a)), shop = fit.filter(i => i.src.gold && !own.includes(i)), miss = fit.filter(i => !own.includes(i) && !shop.includes(i));
    const spot = k => { const i = ITEMS[G[k]]; return `<button class="spot ${k === s ? 'sel' : ''}" data-act="slot" data-id="${k}" aria-pressed="${k === s}" aria-label="${SLOTS[k]}: ${i ? iname(i) : 'vazio'}"><span>${i ? itemPic(i) + (upOf(h, i.id) ? `<em>+${upOf(h, i.id)}</em>` : '') : icon(SPOT_ICON[k] || k, '#8d5a6c', 28)}</span>${SLOTS[k]}</button>`; };
    const F = D.fight;
    return `<div class="wrap" style="max-width:760px"><div class="row sp"><h1>Equipamento</h1><span>${nf(h.gold)} de ouro</span></div>
      <section class="doll"><canvas class="bg" data-scene="forest"></canvas><div>${['cabeca', 'armadura', 'bracos', 'cinturao', 'pernas'].map(spot).join('')}</div><canvas data-hero data-cut="1" class="me"></canvas><div>${['arma', 'escudo', 'amuleto', ...RINGS].map(spot).join('')}</div></section>
      ${D.owned.length > 1 ? '<button data-act="bestGear">Vestir o mais forte</button>' : ''}
      <section class="panel"><div class="row sp"><h2>${SLOTS[s]}</h2>${on ? `<button data-act="takeOff" data-id="${s}">Tirar</button>` : ''}</div>
        ${(g => g ? `<p class="sm">Pede nível de <b>${MGROUPS[g].n}</b>. O seu é <b>${D.reach[g]}</b>, a média de ${MGROUPS[g].m.map(m => `${MUSCLES[m].toLowerCase()} ${D.mlv[m]}`).join(', ').replace(/, ([^,]*)$/, ' e $1')}.</p>` : '<p class="sm dim">Anéis e colares não pedem nível de músculo.</p>')(SLOT_GROUP[s])}
        ${own.length ? `<div>${own.map(i => itemRow(i, s)).join('')}</div>` : `<p class="sm dim">Você ainda não tem nada para este espaço. Vença monstros ou compre na loja.</p>`}
        ${shop.length ? `<h3>Na loja</h3><div>${shop.map(i => itemRow(i, s)).join('')}</div>` : ''}
        ${miss.length ? `<details ${ui.miss ? 'open' : ''}><summary data-act="miss">Ver ${plural(miss.length, 'item que falta', 'itens que faltam')}</summary><div>${miss.map(i => itemRow(i, s)).join('')}</div></details>` : ''}</section>
      <section class="panel"><div class="four sx">${Object.entries(ATTRS).map(([k, a]) => `<div>${icon(k, 0, 24)}${statVal(k)}<span>${a.n}</span></div>`).join('')}${Object.values(POWER).map(([n, ic, f]) => `<div>${icon(ic, ic === 'arma' ? '#ffc94d' : '#9fc4ff', 24)}<b class="stv">${nf(F[f])}</b><span>${n}</span></div>`).join('')}</div><p class="sm dim">Entre parênteses, o que o equipamento soma ou tira. Ataque e Defesa já contam status e equipamento.</p>
        <p class="sm">A arma soma <b>${D.dano}</b> de dano. A defesa segura ${Math.round(armorCut(F.armor) * 100)}% do dano.${D.peso ? ` O peso tira <span class="neg">${D.peso} de Agilidade</span>.` : ''}</p>${lost().length ? `<p class="sm neg">Guardado por falta de nível de músculo: ${lost().map(iname).join(', ')}.</p>` : ''}</section></div>`;
  },

  // A árvore é a própria ficha: cada exercício é um galho que cresce com a maestria
  fichas() {
    const P = hero().plans; if (ui.plan >= P.length) ui.plan = 0;
    const p = P[ui.plan], models = `<div class="stack">${Object.entries(MODELS).map(([k, m]) => `<div class="panel"><div class="row sp"><div><h3>${m.n}</h3><p class="sm dim">${m.d}</p></div><button data-act="model" data-id="${k}" ${P.length ? 'data-ask="Trocar todas?"' : ''}>Usar</button></div><p class="sm">${m.plans.map((x, i) => `${LET[i]}: ${x[0]}`).join('. ')}</p></div>`).join('')}</div>`;
    if (!p) return `<div class="wrap" style="max-width:760px"><h1>Fichas de treino</h1><p>Monte até 5 treinos, de A a E. Cada exercício é um galho da sua árvore e evolui conforme você treina.</p><button class="go" data-act="newPlan">Montar a ficha A do zero</button><h2>Ou comece de um modelo</h2>${models}</div>`;
    const lv = p.items.reduce((s, i) => s + (D.mast[i.ex] || 0), 0), max = p.items.length * 5;
    const last = list().find(w => w.plan === p.id);
    return `<div class="wrap" style="max-width:760px"><div class="stack"><h1>Fichas de treino</h1><div class="scroll">${P.map((x, i) => `<button class="let ${i === ui.plan ? 'sel' : ''}" data-act="plan" data-i="${i}" aria-pressed="${i === ui.plan}" aria-label="Ficha ${LET[i]}">${LET[i]}</button>`).join('')}${P.length < 5 ? '<button data-act="newPlan">Nova</button>' : ''}</div></div>
      <section class="panel"><div class="row"><span class="crest">${LET[ui.plan]}</span><div class="grow"><h2>${esc(p.n)}</h2><p class="sm dim">${last ? `Último: ${dayName(last.date).toLowerCase()}` : 'Ainda não treinada'}</p></div><button data-act="renPlan">Editar</button></div>
        <div><div class="bar"><i style="width:${max ? lv / max * 100 : 0}%;background:var(--gain)"></i></div><div class="row sp sm"><span>Evolução da ficha</span><span>${lv} de ${max}</span></div></div>
        <button class="go" data-act="startPlan" data-i="${ui.plan}" ${p.items.length ? '' : 'disabled'}>Treinar ficha ${LET[ui.plan]}</button></section>
      <div class="ptree">${p.items.map((it, i) => { const e = ex(it.ex), m = D.mast[it.ex] || 0, h = D.ex[it.ex], q = MASTERY[m], P0 = PAT[e.branch]; return `<section class="limb m${m}"><button class="nd2" data-act="info" data-id="${esc(it.ex)}" aria-label="Ver ${esc(e.n)}"><canvas data-ex="${esc(it.ex)}"></canvas></button>
        <div class="panel"><div><h3>${esc(e.n)}${(q => q ? ' ' + badge(q.r) : '')(rankFor(it.ex))}</h3><p class="sm dim">${[it.warm && `${it.warm} de aquecimento`, it.prep && `${it.prep} de preparação`, `${it.sets} × ${it.reps} ${UNIT[e.kind]}${it.fail ? ', a última até a falha' : ''}`].filter(Boolean).join(' + ')}</p><p class="sm dim">Descanso de ${fmtRest(getRest(it.ex, 't', it))}</p></div><div class="row sp sm"><span>${MASTERY_N[m]}</span><span class="pips">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= m ? 'on' : ''}"></i>`).join('')}</span></div>
        ${q ? `<div><div class="bar thin"><i style="width:${Math.min(100, (h?.sets || 0) / q.sets * 100)}%"></i></div><p class="sm dim">${nf(Math.min(h?.sets || 0, q.sets))} de ${q.sets} séries${q.imp ? `, ${nf(Math.max(0, Math.min(h?.imp || 0, q.imp)))}% de melhora, meta ${q.imp}%` : ''}</p></div>` : '<p class="sm">Evolução completa.</p>'}
        <div class="row acts3"><button data-act="swap" data-i="${i}">Trocar</button><button data-act="tune" data-i="${i}">Ajustar</button></div></div></section>`; }).join('')}
      <section class="limb"><span class="nd2 plus">+</span><button class="ghost" data-act="planAdd">Adicionar exercício</button></section></div>
      <details><summary>Trocar por um modelo pronto</summary>${models}</details></div>`;
  },

  aventura() {
    const h = hero();
    return `<div class="wrap"><div class="stack"><div class="row sp"><h1>Aventura</h1><span>${nf(h.gold)} de ouro</span></div><div class="row">${icon('energia', 0, 28)}<span><b>${D.fight.en} de energia</b> <span class="dim sm">na luta, e volta ${D.fight.enr} por turno. Cresce com cardio e descanso pulado.</span></span></div>${TEST_OPEN ? '<p class="sm"><b>Modo de teste:</b> todos os monstros e chefes estão liberados.</p>' : ''}${fightCard()}</div>
    ${REGIONS.map((R, r) => { const ok = gateOk(D, r), P = PATHS[r], see = ok ? P.filter(i => stageOpen(h, i)) : [], left = P.length - see.length; return `<section class="map ${see.length ? '' : 'shut'}"><canvas class="bg" data-scene="${R.scene}"></canvas><div class="in"><h2>${R.n}</h2>
      ${ok ? '' : `<div class="gate"><b>Esta região só abre com treino</b><div class="sm">${plural(Math.min(D.feat.prs, R.gate.prs), 'recorde', 'recordes')} de ${R.gate.prs}, ${plural(Math.min(D.feat.weeks, R.gate.weeks), 'semana', 'semanas')} na meta de ${R.gate.weeks}</div></div>`}
      ${ok && !see.length ? `<div class="gate"><b>Vença o chefe de ${REGIONS[r - 1].n} para abrir</b></div>` : ''}
      ${see.length ? `<div class="foes ${see.filter(i => !bossName(STAGES[i])).length === 6 ? 'x3' : ''}">${see.map(i => { const s = STAGES[i], won = stageWon(h, i), next = TEST_OPEN ? i === nextFoe() : !won; return `<button class="foe ${bossName(s) ? 'chief' : ''} ${next ? 'next' : ''}" data-act="stage" data-id="${i}"><canvas data-foe="${i}"></canvas><span>${bossName(s) ? `<small>${bossName(s)}</small>` : ''}${won ? '✓ ' : ''}${s.n}</span></button>`; }).join('')}</div>${left ? `<p class="sm left">${left > 1 ? `Faltam ${left} inimigos` : 'Falta 1 inimigo'} para descobrir. Vença os do mapa para encontrar os próximos.</p>` : ''}` : ''}</div></section>`; }).join('')}</div>`;
  },
};

// Evolução do corpo: cinco fases, da média do desenvolvimento de cada músculo
const PHASES = ['Magrinho', 'Em forma', 'Definido', 'Atlético', 'Lendário'];
function bodyPanel() {
  const M = Object.entries(D.muscle).sort((a, b) => b[1] - a[1]), av = bodyAvg(D), now = bodyPhase(D), next = (now + 1) / 5;
  return `<section class="panel all"><div class="row sp"><h2>Seu corpo: ${PHASES[now]}</h2><span class="sm">${Math.round(av * 100)}% de desenvolvimento</span></div>
    <div class="phases">${PHASES.map((n, i) => `<div class="${i === now ? 'now' : i > now ? 'later' : ''}"><canvas data-stage="${i}"></canvas><span>${n}</span></div>`).join('')}</div>
    <div class="bar"><i style="width:${av * 100}%;background:var(--gain)"></i></div><p class="sm">${now < 4 ? `${PHASES[now + 1]} chega com ${Math.round(next * 100)}%. ` : 'Você chegou à última fase. '}Cada série de trabalho faz crescer no herói os músculos daquele exercício.${av > 0 && M.at(-1)[1] < av * .5 ? ` O mais atrasado é ${MUSCLES[M.at(-1)[0]].toLowerCase()}.` : ''}</p>
    </section>${levelPanel()}`;
}
// Conquistas de chefe. A que falta só diz a região, para não revelar o chefe
const trophyBox = t => `<div class="trophy"><canvas data-foe="${t.stage}" class="spr foe1"></canvas><div><small>Conquista</small><b>${t.n}</b><span class="pos">+${t.v} em todos os status</span></div></div>`;
function trophyPanel() {
  const h = hero();
  return `<section class="panel all"><div class="row sp"><h2>Conquistas</h2><span class="sm">${D.tro ? `<b class="pos">+${D.tro}</b> em todos os status` : 'Vença os chefes'}</span></div><div class="trophies">${TROPHIES.map(t => stageWon(h, t.stage) ? trophyBox(t) : `<div class="trophy no"><i>?</i><div><small>Conquista escondida</small><b>Vença o chefe de ${REGIONS[STAGES[t.stage].r].n}</b><span>+${t.v} em todos os status</span></div></div>`).join('')}</div></section>`;
}
// Nível dos grupos, que libera equipamento, e de cada músculo, que sobe com o volume
function levelPanel() {
  const L = Object.keys(MUSCLES).sort((a, b) => D.mlv[b] - D.mlv[a] || D.mpts[b] - D.mpts[a]), forSlot = g => Object.keys(SLOT_GROUP).filter(s => SLOT_GROUP[s] === g).map(s => SLOTS[s].toLowerCase()).join(' e ');
  return `<section class="panel all"><h2>Nível dos músculos</h2><p class="sm">Volume é repetições x peso. ${VOL_PCT * 100}% do volume de cada exercício vira pontos, divididos entre os músculos que ele usa. O nível do grupo libera equipamento.</p>
    <div class="glv">${Object.entries(MGROUPS).map(([g, G]) => `<div><b>${D.reach[g]}</b><span>${G.n}</span><small>${forSlot(g)}</small></div>`).join('')}</div>
    <details><summary>Ver músculo por músculo</summary><div class="mlist">${L.map(m => `<div><div class="row sp sm"><span>${MUSCLES[m]}</span><span>Nível ${D.mlv[m]}</span></div><div class="bar thin"><i style="width:${levelPart(D.mpts[m], m) * 100}%;background:var(--hot)"></i></div><span class="sm dim">${nf(D.mpts[m], 0)} de ${nf(Math.ceil(D.mlv[m] ** 2 * NEED[m]), 0)} pontos</span></div>`).join('')}</div><p class="sm dim">Exercício sem carga conta uma parte do peso do corpo (${nf(bodyKg(hero()))} kg${hero().bw ? '' : ', valor padrão até você informar o seu no ranking'}). Isometria e cardio contam pelo tempo.</p></details></section>`;
}
const kgText = v => v >= 1e4 ? `${nf(v / 1000, 1)} t` : `${nf(v, 0)} kg`;
const syncText = () => demo ? '' : Store.full && Store.status !== 'sync' ? 'Atenção: este navegador não está guardando seus dados. Exporte uma cópia agora.' : { local: 'Salvo neste navegador.', sync: 'Salvo na sua conta. Só você vê.', erro: 'Salvo neste navegador. A conta não respondeu, vou tentar de novo quando você abrir o app.' }[Store.status];
const plusText = st => Object.entries(st).map(([a, v]) => `+${v} ${ATTRS[a].n}`).join(', ');
// Valor do herói (treino, maestria e conquistas) e, entre parênteses, o que o equipamento soma ou tira
const statVal = k => { const v = D.attrs[k] - D.own[k]; return `<b class="stv" aria-label="${D.own[k]}, ${v < 0 ? 'menos' : 'mais'} ${Math.abs(v)} do equipamento">${D.own[k]}<small class="${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}">(${v < 0 ? '−' : '+'}${Math.abs(v)})</small></b>`; };
// Ataque = dano de um golpe normal; Defesa = pontos que seguram dano. Os dois já contam status e equipamento. bare = o mesmo herói sem equipamento
const POWER = { ataque: ['Ataque', 'arma', 'atk'], defesa: ['Defesa', 'escudo', 'armor'] };
function powerPanels() {
  const bare = derive(list(), { ...hero(), gear: {} }).fight, F = D.fight, note = {
    ataque: `É o dano base de cada golpe: Força, nível, arma e bônus de dano. O golpe varia 10% para mais ou para menos, e as habilidades multiplicam esse valor.`,
    defesa: `Vem das armaduras, do escudo e do cinturão, e cresce com o HP. Hoje segura ${Math.round(armorCut(F.armor) * 100)}% do dano recebido.`,
  };
  return Object.entries(POWER).map(([k, [n, ic, f]]) => { const e = F[f] - bare[f]; return `<section class="panel"><div class="attr">${icon(ic, k === 'ataque' ? '#ffc94d' : '#9fc4ff', 40)}<div><h2>${n}</h2><span class="sm dim">${nf(bare[f])} do herói, ${e < 0 ? '−' : '+'}${nf(Math.abs(e))} do equipamento</span></div><b class="stv">${nf(F[f])}</b></div><p class="sm">${note[k]}</p></section>`; }).join('');
}
const statNote = k => { const m = D.own[k] - D.base[k] - D.tro, j = D.attrs[k] - D.own[k] + (k === 'agilidade' ? D.peso : 0), l = [m && `+${m} de maestria`, D.tro && `+${D.tro} de conquistas`, j > 0 && `+${j} de equipamento`, k === 'agilidade' && D.peso && `−${D.peso} do peso do equipamento`].filter(Boolean); return l.length ? ` Hoje: ${l.join(', ')}.` : ''; };
// O que o item faz com os status de hoje, e a conta por trás
function itemText(i) {
  const n = upOf(hero(), i.id), P = power(i, D.attrs, n), B = power(i, D.attrs), l = [], more = k => n ? ` <span class="pos">+${P[k] - B[k]} da melhoria</span>` : '';
  if (i.dmg) l.push(`<b class="val">${P.dmg} de dano</b> (${i.dmg[0]} + ${i.dmg[1]}% ${i.by === 'hp' ? 'do' : 'da'} ${ATTRS[i.by].n})${more('dmg')}`);
  if (i.def) l.push(`<b class="val">${P.def} de defesa</b> (${i.def[0]} + ${i.def[1]}% do ${ATTRS[ARMOR_BY].n})${more('def')}`);
  if (i.st) l.push(plusText(i.st));
  if (n && isJewel(i)) l.push(`<span class="pos">+${n * UP_JEWEL}% de dano e de vida</span>`);
  if (i.peso) l.push(`<span class="neg">−${i.peso} Agilidade</span>`);
  return l.join('<br>');
}
const iname = i => i.n + (upOf(hero(), i.id) ? ` +${upOf(hero(), i.id)}` : '');
const reqText = i => { const R = Object.entries(i.req || {}); return R.length ? `<div class="req">${R.map(([a, v]) => `<span class="${D.reach[a] >= v ? 'ok' : ''}">${D.reach[a] >= v ? '✓ ' : ''}${MGROUPS[a].n} nível ${v}</span>`).join('')}</div>` : ''; };
const srcText = i => i.src.feat ? `Conquista: ${FEATS[i.src.feat](i.src.v)}` : i.src.gold ? `Loja: ${i.src.gold} de ouro` : stageOpen(hero(), i.src.stage) ? !i.set ? `Cai na primeira vitória contra ${STAGES[i.src.stage].n}` : `Pode cair de ${STAGES[i.src.stage].n}` : 'Cai de um monstro que você ainda não encontrou';
const SPOT_ICON = { cabeca: 'heroi', bracos: 'luva', pernas: 'bota', anel1: 'anel', anel2: 'anel', anel3: 'anel' };
const itemPic = i => `<canvas data-item="${i.id}" class="ico"></canvas>`;
const setLine = c => { const own = setPieces(c).filter(id => D.owned.includes(id)), fit = own.filter(id => canWear(ITEMS[id], D.reach)), on = own.length && fit.length && fit.every(id => D.gear[ITEMS[id].slot] === id), s = SETS[c].stage; return `<p class="sm">Set: ${own.length} de 5 peças. ${own.length === 5 ? 'Completo.' : stageOpen(hero(), s) ? `Cai de ${STAGES[s].n}.` : 'Cai de um monstro que você ainda não encontrou.'}</p>${own.length && !fit.length ? '<p class="sm dim">Falta nível de músculo para usar as peças.</p>' : fit.length ? `<button data-act="wear" data-id="${c}" ${on ? 'disabled' : ''}>${on ? 'Set vestido' : fit.length === 5 ? 'Vestir set' : 'Vestir o que posso'}</button>` : ''}`; };
const prize = i => `<div class="item">${itemPic(i)}<div><b>${i.n}</b><div class="sm">${itemText(i)}</div>${reqText(i)}</div>${canWear(i, D.reach) ? `<button data-act="equipNow" data-id="${i.id}">Equipar</button>` : '<span class="sm dim">Falta nível</span>'}</div>`;
// Itens que a pessoa tinha vestido e hoje não alcança
const worn = () => gearOf(hero().gear, D.owned);
const lost = () => Object.values(worn()).filter(id => !Object.values(D.gear).includes(id)).map(id => ITEMS[id]);
const skillFx = s => s.pas ? BONUS[s.pas[0]](s.pas[1]).replace(/^c/, 'C') + ', sempre ativo.' : s.d;
function skillPanel() {
  const act = D.bar.length;
  return `<section class="panel"><div class="row sp"><h2>Habilidades</h2><span><b class="big2">${D.points}</b> ${D.points === 1 ? 'ponto livre' : 'pontos livres'}</span></div>
      <p class="sm dim">Você ganha 1 ponto por nível. Para aprender conta o status do treino e das conquistas. Na luta conta o status com o equipamento, então o peso pode travar golpes rápidos.</p>
      <h3>Levar para a luta: ${act} de ${BAR}</h3><div class="bar3">${[0, 1, 2].map(i => { const s = SKILLS[D.bar[i]]; return s ? `<button data-act="unbar" data-id="${s.id}" aria-label="Tirar ${s.n}">${icon(s.id, ATTR_COLOR[s.a], 32)}<span>${s.n}</span><small>${s.en} de energia</small></button>` : '<div class="empty">Vazio</div>'; }).join('')}</div>
      ${D.skills.length ? '<button class="ghost" data-act="respec" data-ask="Devolver todos os pontos?">Redistribuir pontos</button>' : ''}</section>
    <div class="wrap cols" style="padding:0">${Object.entries(TREE).map(([a, T]) => `<section class="panel branch" style="--c:${ATTR_COLOR[a]}"><div class="row">${icon(a, 0, 32)}<div class="grow"><h2>${T.n}</h2><p class="sm dim">Pede ${ATTRS[a].n}. Você tem ${D.own[a]}${D.attrs[a] !== D.own[a] ? `, ${D.attrs[a]} com o equipamento` : ''}.</p></div></div>
      <ol>${T.nodes.map(s => { const has = D.skills.includes(s.id), why = canLearn(D, s.id), on = D.bar.includes(s.id), low = has && s.en && D.attrs[a] < s.lv;
        return `<li class="${has ? 'has' : why ? 'shut' : 'can'}"><i class="node">${icon(s.pas ? a : s.id, has || !why ? ATTR_COLOR[a] : '#8d5a6c', 32)}</i><div><b>${s.n}</b><p class="sm">${skillFx(s)}</p><p class="sm dim">${[s.en && `${s.en} de energia`, `${ATTRS[a].n} ${s.lv}`, !has && plural(s.cost, 'ponto', 'pontos')].filter(Boolean).join(', ')}</p>${low ? `<p class="sm neg">Travada na luta: o equipamento baixou sua ${ATTRS[a].n} para ${D.attrs[a]}.</p>` : ''}</div>
          ${has ? s.en ? `<button data-act="${on ? 'unbar' : 'bar'}" data-id="${s.id}" ${!on && act >= BAR ? 'disabled' : ''}>${on ? 'Tirar' : 'Levar'}</button>` : '<span class="sm" style="color:var(--gain)">Ativa</span>' : why ? `<span class="sm dim">${why === 'prev' ? 'Aprenda a anterior' : why === 'lv' ? `Faltam ${s.lv - D.own[a]}` : 'Sem pontos'}</span>` : `<button class="learn" data-act="learn" data-id="${s.id}">Aprender</button>`}</li>`; }).join('')}</ol></section>`).join('')}</div>`;
}
// Diferença para o que está em uso no mesmo espaço
function versus(i, spot) {
  if (!i.dmg && !i.def) return '';
  const now = ITEMS[D.gear[spot]], a = power(i, D.attrs, upOf(hero(), i.id)), b = now ? power(now, D.attrs, upOf(hero(), now.id)) : { dmg: 0, def: 0 }, d = a.dmg + a.def - b.dmg - b.def;
  if (!now) return '';
  return `<br><b class="${d > 0 ? 'pos' : d < 0 ? 'neg' : 'dim'}">${d ? `${d > 0 ? '▲' : '▼'} ${Math.abs(d)} a ${d > 0 ? 'mais' : 'menos'}` : 'Igual ao atual'}</b>`;
}
function itemRow(i, spot) {
  const h = hero(), own = D.owned.includes(i.id), at = Object.keys(D.gear).find(s => D.gear[s] === i.id), here = at === spot;
  const btn = own ? here ? '<span class="sm" style="color:var(--gain)">Em uso</span>' : canWear(i, D.reach) ? `<button data-act="equip" data-id="${i.id}">${at ? 'Mover' : 'Equipar'}</button>` : '<span class="sm dim">Falta nível</span>' : i.src.gold ? `<button data-act="buy" data-id="${i.id}" ${h.gold >= i.src.gold ? '' : 'disabled'}>Comprar</button>` : i.src.feat ? `<span class="sm dim">${Math.min(D.feat[i.src.feat], i.src.v)} de ${i.src.v}</span>` : '';
  return `<div class="item ${own ? '' : 'no'}">${itemPic(i)}<div><b>${iname(i)}</b><div class="sm">${itemText(i)}${here ? '' : versus(i, spot)}${i.set ? `<br><span class="dim">Set ${CLASSES[i.set].n}</span>` : ''}</div>${reqText(i)}${own ? at && !here ? `<div class="sm dim">Está no ${SLOTS[at]}</div>` : '' : `<div class="sm dim">${srcText(i)}${i.src.gold > h.gold ? `. Faltam ${nf(i.src.gold - h.gold)}` : ''}</div>`}</div>${own ? `<div class="stack" style="gap:8px;justify-items:center">${btn}<button class="ghost" data-act="up" data-id="${i.id}" aria-label="Melhorar ${iname(i)}">${upOf(h, i.id) >= UP_MAX ? 'Máximo' : 'Melhorar'}</button></div>` : btn}</div>`;
}
// Janela de melhoria: res = true (deu certo), false (falhou) ou undefined (acabou de abrir)
function upSheet(id, res) {
  const h = hero(), i = ITEMS[id], n = upOf(h, id), max = n >= UP_MAX, cost = upCost(i, n), P = power(i, D.attrs, n), Q = power(i, D.attrs, n + 1);
  const row = (l, a, b) => `<div class="row sp"><span>${l}</span><span>${a}${max ? '' : ` para <b class="pos">${b}</b>`}</span></div>`;
  open(`<div class="row sp"><h2>Melhorar item</h2><button data-act="close">Fechar</button></div>
    <div class="upg ${res === true ? 'win' : res === false ? 'bad' : ''}">${itemPic(i)}<h3>${iname(i)}</h3></div>
    <p class="upmsg" role="status">${res === true ? `<b class="pos">Deu certo! Agora é +${n}.</b>` : res === false ? `<b class="neg">Falhou. O ouro foi gasto e o item continua ${n ? `+${n}` : 'sem melhoria'}.</b>` : max ? 'Este item já está no nível máximo.' : 'Se falhar, você perde o ouro. O item não perde nível.'}</p>
    <div class="stack" style="gap:6px">${i.dmg ? row('Dano', P.dmg, Q.dmg) : ''}${i.def ? row('Defesa', P.def, Q.def) : ''}${isJewel(i) ? row('Dano e vida do herói', `+${n * UP_JEWEL}%`, `+${(n + 1) * UP_JEWEL}%`) : ''}${max ? '' : `<div class="row sp"><span>Chance de falha</span><b class="${UP_FAIL[n] >= 35 ? 'neg' : ''}">${UP_FAIL[n]}%</b></div>`}<div class="row sp"><span>Seu ouro</span><span>${nf(h.gold)}</span></div></div>
    ${max ? '' : `<button class="go" data-act="upTry" data-id="${id}" ${h.gold >= cost ? '' : 'disabled'}>Melhorar para +${n + 1}<small>${nf(cost)} de ouro${h.gold >= cost ? '' : `, faltam ${nf(cost - h.gold)}`}</small></button>`}
    <h3>Chance de falha em cada nível</h3><ol class="upl">${UP_FAIL.map((f, k) => `<li class="${k < n ? 'has' : k === n ? 'now' : ''}"><b>+${k + 1}</b><span>${k < n ? '✓' : f + '%'}</span></li>`).join('')}</ol>`);
}
const LET = 'ABCDE', UNIT = { load: 'reps', reps: 'reps', sec: 's', min: 'min', run: 'min' };
const nextPlan = () => { const P = hero().plans; if (!P.length) return -1; const w = list().find(w => P.some(p => p.id === w.plan)); return w ? (P.findIndex(p => p.id === w.plan) + 1) % P.length : 0; };
const STATE_COLOR = { ritmo: '#4fd8c4', cardio: '#8fd0ff', chama: '#ff6b4a' };
const stateFx = s => BONUS[STATES[s.k].eff[0]](s.v !== undefined ? s.v : STATES[s.k].eff[1]).replace(/^c/, 'C');
const canSpend = () => D.points > 0 && Object.values(TREE).some(T => T.nodes.some(s => !canLearn(D, s.id)));
// Próxima luta: a mais fraca entre as que estão abertas e ainda não foram vencidas
const chanceWord = p => p > .85 ? 'Alta' : p > .4 ? 'Equilibrada' : p > .08 ? 'Baixa' : 'Quase nenhuma';
let odds = {}; const chanceOf = i => { const k = i + JSON.stringify(D.fight); return odds.k === k ? odds.p : (odds = { k, p: winChance(D, i) }).p; };
// Volume dos últimos 7 dias comparado com o recomendado
function musclePanel() {
  const w = weekStats(D, list(), hero(), addDays(today(), -6), today()), ok = BIG_MUSCLES.filter(m => w.sets[m] >= WEEK_SETS).length;
  const row = (l, v, goal, txt) => `<div><div class="row sp sm"><span>${l}</span><span>${txt}</span></div><div class="bar thin"><i style="width:${Math.min(100, v / goal * 100)}%;background:${v >= goal ? 'var(--gain)' : 'var(--gold)'}"></i></div></div>`;
  return `<section class="panel"><div class="row sp"><h2>Últimos 7 dias</h2><span class="sm">${ok} de ${BIG_MUSCLES.length} músculos na meta</span></div><canvas data-week class="bodymap" style="margin:auto"></canvas>
    <div class="mlist">${BIG_MUSCLES.map(m => row(MUSCLES[m], w.sets[m], WEEK_SETS, `${nf(w.sets[m])} de ${WEEK_SETS}${w.freq[m] ? `, ${plural(w.freq[m], 'dia', 'dias')}` : ''}`)).join('')}</div>
    ${row('Cardio', w.cardio, WEEK_CARDIO, `${nf(w.cardio, 0)} de ${WEEK_CARDIO} min`)}
    <details><summary>De onde vêm essas metas?</summary><p class="sm">O Colégio Americano de Medicina do Esporte (2026) indica cerca de 10 séries por músculo na semana para ganhar massa, com cada músculo treinado pelo menos 2 vezes. Para saúde, a orientação é somar 150 minutos de cardio moderado. São referências para adultos saudáveis: quem está começando pode crescer com menos. Aqui, músculo de apoio conta meia série.</p></details></section>`;
}
const badge = r => `<b class="rk" style="background:${RANK_COLOR[r]}" aria-label="Ranking ${RANKS[r]}">${RANKS[r]}</b>`;
const rankFor = id => rankOf(id, D.ex[id]?.best, hero());
const rankUp = (id, q) => q.r === 6 ? 'Ranking máximo.' : q.kg8 ? `Para ${RANKS[q.r + 1]}: ${nf(q.kg8, 1)} kg × 8${ONE_BELL.includes(id) ? ' em cada halter' : ''}` : `Para ${RANKS[q.r + 1]}: ${plural(Math.ceil(q.next), 'repetição', 'repetições')}`;
function rankPanel() {
  const has = Object.keys(D.ex).some(id => RANK_TABLE[id]);
  if (!hero().ref) return `<section class="panel"><h2>Rankings de força</h2><p class="sm">Cada exercício ganha uma nota de F a S, comparada com a de outras pessoas que treinam. Falta escolher a tabela e o seu peso.</p><button class="go" data-act="rankCfg">Ativar rankings</button></section>`;
  const { list: L, avg } = ranksOf(D, hero());
  return `<section class="panel"><div class="row sp"><h2>Rankings de força</h2>${avg === null ? '' : `<span class="row sm">Geral ${badge(avg)}</span>`}</div>
    ${L.length ? `<div class="rks">${L.map(q => `<button data-act="info" data-id="${esc(q.id)}">${badge(q.r)}<span><b>${esc(ex(q.id).n)}</b><span class="bar thin"><i style="width:${q.pct * 100}%;background:${RANK_COLOR[q.r]}"></i></span><span class="sm dim">${rankUp(q.id, q)}</span></span></button>`).join('')}</div>` : `<p class="sm dim">${has ? '' : 'Registre um exercício com tabela, como supino, agachamento ou puxada, para ganhar o primeiro ranking.'}</p>`}
    <div class="row acts3"><button data-act="rankCfg">Peso e tabela</button><button data-act="rankHelp">Como funciona</button></div></section>`;
}
function missionList() {
  return `<div class="miss"><h3>Missões</h3>${missionsOf(D, list(), hero()).map(m => { const M = MISSIONS[m.k]; return `<div class="${m.got ? 'got' : ''}">${icon(M.i, 0, 28)}<div><span>${M.n}${m.old ? ' <span class="dim">(semana passada)</span>' : ''}</span>${m.done ? '' : `<div class="bar thin"><i style="width:${m.v / m.goal * 100}%"></i></div>`}</div>${m.got ? '<span class="sm pos">✓ Recebido</span>' : m.done ? `<button class="learn" data-act="claim" data-id="${m.id}">Pegar ${M.gold}</button>` : `<span class="sm dim">${m.v} de ${m.goal}</span>`}</div>`; }).join('')}<p class="sm dim">Cada missão vale 25 de ouro e recomeça toda segunda.</p></div>`;
}
const openFoes = () => STAGES.map((s, i) => i).filter(i => !stageWon(hero(), i) && stageOpen(hero(), i));
const bossName = s => s.tag ? s.tag : s.chief ? 'Chefe da região' : s.sub ? 'Subchefe da região' : '';
const nextFoe = () => PATHS.flat().find(i => openFoes().includes(i) && gateOk(D, STAGES[i].r));
function fightCard() {
  const L = openFoes(), i = nextFoe();
  if (i === undefined) { const R = L.length && REGIONS[STAGES[L[0]].r]; return R ? `<div class="panel"><p class="sm dim">Próxima região</p><h2>${R.n}</h2><p class="sm">Abre com treino: ${Math.min(D.feat.prs, R.gate.prs)} de ${R.gate.prs} recordes e ${Math.min(D.feat.weeks, R.gate.weeks)} de ${R.gate.weeks} semanas na meta.</p></div>` : ''; }
  const p = chanceOf(i);
  return `<button class="panel nf" data-act="stage" data-id="${i}"><canvas data-foe="${i}"></canvas><span><span class="sm dim">${bossName(STAGES[i]) ? 'Próxima luta, ' + bossName(STAGES[i]).toLowerCase() : 'Próxima luta'}</span><span class="h2">${STAGES[i].n}</span><span class="sm">Chance <b class="${p > .4 ? 'pos' : 'neg'}">${chanceWord(p).toLowerCase()}, ${Math.round(p * 100)}%</b></span></span></button>`;
}
function stateRow(s) {
  const S = STATES[s.k], on = s.v !== undefined;
  return `<div class="item st ${on ? '' : 'no'}">${icon(S.i, STATE_COLOR[s.k], 36)}<div><b>${S.n}</b><div class="sm">${stateFx(s)}</div><div class="sm dim">${S.how}.${S.x ? ' ' + S.x : ''}</div></div>${on ? `<span class="sm on">${s.left ? s.left === 1 ? 'só hoje' : s.left + ' dias' : 'ativo'}</span>` : ''}</div>`;
}
function rankCard(id) {
  if (!RANK_TABLE[id]) return '';
  if (!hero().ref) return '<button data-act="rankCfg">Ativar ranking de F a S</button>';
  const q = rankFor(id), M = rankMarks(id, hero()), load = ex(id).kind === 'load';
  return `<div class="rkc">${q ? `<div class="row">${badge(q.r).replace('class="rk"', 'class="rk xl"')}<div class="grow"><b>${RANK_INFO[q.r]}</b><div class="bar thin"><i style="width:${q.pct * 100}%;background:${RANK_COLOR[q.r]}"></i></div><span class="sm dim">${rankUp(id, q)}</span></div></div>` : '<p class="sm">Registre uma série de trabalho para ganhar seu ranking.</p>'}
    <div class="rkt">${RANKS.map((l, i) => `<div class="${q?.r === i ? 'on' : ''}">${badge(i)}<span>${i ? Math.ceil(M[i - 1] - 1e-6) : '0'}</span></div>`).join('')}</div><p class="sm dim">Mínimo de cada ranking, em ${load ? `kg de carga máxima estimada (1RM)${ONE_BELL.includes(id) ? ', com o peso de um halter' : ''}` : 'repetições seguidas'}.</p></div>`;
}
// Fora do Claude os dados ficam só no navegador: lembra de exportar a cada 10 treinos novos
const unsaved = () => Store.list().filter(w => w.u > (Store.hero.bk || 0)).length;
const backupCard = () => { const n = demo || window.claude?.use ? 0 : unsaved(); return n < 10 || Date.now() - (Store.hero.bkz || 0) < 7 * 864e5 ? '' : `<div class="panel"><h2>Guarde uma cópia</h2><p class="sm">${plural(n, 'treino está', 'treinos estão')} só neste navegador. Se ele for limpo ou o aparelho for trocado, eles se perdem.</p><div class="row acts3"><button data-act="dataSave" class="gold">Exportar agora</button><button data-act="bkLater">Lembrar depois</button></div></div>`; };
const bkText = () => Store.hero.bk ? `Última cópia: ${dayName(iso(new Date(Store.hero.bk))).toLowerCase()}.` : 'Você ainda não exportou nenhuma cópia.';
const backedUp = () => { Store.hero.bk = Date.now(); saveHero(); };
const setLeft = (h, i) => stageLoot(i).filter(id => ITEMS[id].set && !h.owned.includes(id)).length;
// Pop-up do exercício: músculos, vida real e jogo
function infoSheet(id) {
  const e = ex(id), P = PAT[e.branch], h = D.ex[id], m = D.mast[id] || 0, q = MASTERY[m], chip = (l, c) => l.map(k => `<li><i style="background:${c}"></i>${MUSCLES[k]}</li>`).join('');
  const lo = split(e, 6), hi = split(e, 12), bars = o => Object.entries(o).map(([a, v]) => `<div class="attr2">${icon(a, 0, 24)}<span>${ATTRS[a].n}</span><div class="bar"><i style="width:${v * 100}%;background:${ATTR_COLOR[a]}"></i></div><b>+${nf(v * 3)}</b></div>`).join('');
  const per = e.kind === 'run' || e.kind === 'min' ? 'em 15 minutos' : 'em 3 séries', same = JSON.stringify(lo) === JSON.stringify(hi);
  const buttons = pick ? `<button class="go" data-act="addex" data-id="${esc(id)}">${{ draft: 'Adicionar ao treino', plan: 'Adicionar à ficha', swap: 'Trocar por este' }[pick.to]}</button><button data-act="back">Voltar para a lista</button>` : '<button data-act="close">Fechar</button>';
  return `<div class="row sp" style="align-items:start"><div><h1>${esc(e.n)}</h1><p class="sm dim">${P.g}, ${P.n.toLowerCase()}</p></div></div>
    ${rankCard(id)}
    <div class="row mus"><canvas data-exb="${esc(id)}" class="bodymap"></canvas><div class="grow stack">${e.p.length ? `<div><h3>Principais</h3><ul class="chips">${chip(e.p, 'var(--hot)')}</ul></div>${e.s.length ? `<div><h3>De apoio</h3><ul class="chips">${chip(e.s, 'var(--gold)')}</ul></div>` : ''}` : '<p>Solta as articulações do corpo todo, sem foco em um músculo.</p>'}</div></div>
    <div><h2>Na vida real</h2><p>${esc(e.r)}</p></div>
    ${e.p.length ? `<div class="stack" style="gap:8px"><h2>Divisão do volume</h2>${Object.entries(shares(e)).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="attr2 mshare"><span>${MUSCLES[k]}</span><div class="bar"><i style="width:${v * 100}%;background:${e.p.includes(k) ? 'var(--hot)' : 'var(--gold)'}"></i></div><b>${Math.round(v * 100)}%</b></div>`).join('')}<p class="sm dim">${e.kind === 'load' || e.kind === 'reps' ? 'Cada 1.000 kg de volume dá 10 pontos, nesta divisão.' : 'Este exercício conta pelo tempo, sem volume em kg.'}</p></div>` : ''}
    <div class="stack" style="gap:8px"><h2>No jogo</h2>${same ? `<p class="sm dim">Pontos de status ${per}</p>${bars(lo)}` : `<p class="sm dim">Pontos ${per}, com até 8 repetições</p>${bars(lo)}<p class="sm dim">Com 9 repetições ou mais</p>${bars(hi)}`}
      <div class="row sp"><span>Maestria: ${MASTERY_N[m]}</span><span class="pips">${[1, 2, 3, 4, 5].map(n => `<i class="${n <= m ? 'on' : ''}"></i>`).join('')}</span></div>
      <p class="sm dim">${q ? `Próximo nível com ${q.sets} séries${q.imp ? ` e ${q.imp}% de melhora` : ''}. ` : ''}Os níveis 2 e 4 dão +1 de ${ATTRS[P.a].n} para sempre.</p></div>
    ${h ? `<p>Sua melhor marca: <b>${nf(h.best)} ${METRIC[e.kind][1]}</b>${e.kind === 'load' ? ' de 1RM estimado' : ''}, em ${plural(h.log.length, 'treino', 'treinos')}.</p>` : ''}${buttons}`;
}

// ---------- Editor de treino ----------
const COLS = { load: ['kg', 'reps'], reps: ['kg extra', 'reps'], sec: ['', 'segundos'], min: ['', 'minutos'], run: ['km', 'minutos'] };
const allDone = it => it.sets.length > 0 && it.sets.every(s => s.ok);
const isShut = (d, it) => !d.id && !it.open && allDone(it); // exercício completo fica recolhido até a pessoa abrir
// Próxima série: segue no exercício em que a pessoa está; se ele acabou, vai para o primeiro que ainda tem série
function nextSet(d) {
  if (d.id) return null;
  const left = i => d.items[i]?.sets.findIndex(s => !s.ok) ?? -1, i = left(d.cur) >= 0 ? d.cur : d.items.findIndex((_, i) => left(i) >= 0);
  return i < 0 ? null : { i, j: left(i) };
}
const countSets = d => { const S = d.items.flatMap(i => i.sets); return [S.filter(s => s.ok).length, S.length]; };
// Atualiza a tela do treino sem redesenhar, para não perder o campo que está sendo digitado
function markDraft() {
  const d = getDraft(), [n, all] = countSets(d), nx = nextSet(d);
  $('#fmsg').textContent = n ? progress(d) : 'Marque ✓ em cada série que você completar.';
  $('#sesn').textContent = `${n} de ${plural(all, 'série', 'séries')}`; $('#sesb').style.width = (all ? n / all * 100 : 0) + '%';
  $$('.exs').forEach((x, i) => { const it = d.items[i], shut = isShut(d, it); x.classList.toggle('shut', shut); x.classList.toggle('full', allDone(it)); const f = x.querySelector('[data-act=fold]'); f.hidden = !!d.id || !allDone(it); f.textContent = shut ? 'Abrir' : 'Recolher'; f.setAttribute('aria-expanded', !shut); });
  $$('.setrow[data-j]').forEach(r => r.classList.toggle('next', !!nx && +r.dataset.i === nx.i && +r.dataset.j === nx.j));
}
function editor(d) {
  const [n, all] = countSets(d), nx = nextSet(d);
  return `<div class="wrap edit"><div class="sess"><div class="row sp"><h1>${d.id ? 'Editar treino' : d.planN ? 'Ficha ' + esc(d.planN) : 'Treino'}</h1><span id="sesn">${n} de ${plural(all, 'série', 'séries')}</span></div><div class="bar thin"><i id="sesb" style="width:${all ? n / all * 100 : 0}%;background:var(--gain)"></i></div></div>
    ${d.items.map((it, i) => { const e = ex(it.ex), c = COLS[e.kind], last = D.ex[it.ex]?.log.filter(l => l.date < d.date).at(-1), P = PAT[e.branch], shut = isShut(d, it);
      return `<section class="panel exs ${shut ? 'shut' : ''} ${allDone(it) ? 'full' : ''}"><div class="exh"><div><button class="lnk big" data-act="info" data-id="${esc(it.ex)}">${esc(e.n)}</button><p class="sm dim">${(q => q ? badge(q.r) + ' ' : '')(rankFor(it.ex))}${ATTRS[P.a].n}${e.p.length ? ', ' + e.p.map(m => MUSCLES[m].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' e $1') : ''}${last ? `. ${e.kind === 'load' ? '1RM da última vez' : 'Última vez'}: ${nf(last.best)} ${METRIC[e.kind][1]}` : ''}</p></div><button data-act="fold" data-i="${i}" aria-expanded="${!shut}" ${d.id || !allDone(it) ? 'hidden' : ''}>${shut ? 'Abrir' : 'Recolher'}</button></div>
      ${(q => q ? `<button class="upb" data-act="loadUp" data-i="${i}"><span><b>Subir para ${nf(q.to, 2)} kg</b><span class="sm">${q.why}</span></span><i aria-hidden="true">▲</i></button>` : '')(!d.id && !it.up && !it.sets.some(s => s.ok && isWork(s)) && nextLoad(it.ex, list(), hero(), d.date))}
      <button class="restb" data-act="rest" data-id="${esc(it.ex)}" data-i="${i}"><span>Descanso</span><b>${fmtRest(getRest(it.ex, 't', it))}</b><span class="sm dim">Mudar</span></button>
      <div class="setrow seth"><span>Tipo</span><span>${c[0]}</span><span>${c[1]}</span><span>Feita</span></div>
      ${it.sets.map((s, j) => `<div class="setrow ${s.ok ? 'done' : ''} ${nx?.i === i && nx.j === j ? 'next' : ''}" data-t="${s.t}" data-i="${i}" data-j="${j}"><select data-f="t" id="t${i}-${j}" aria-label="Tipo da série ${j + 1}">${Object.entries(SET_TYPES).map(([k, l]) => `<option value="${k}" ${s.t === k ? 'selected' : ''}>${SET_SHORT[k]}</option>`).join('')}</select>
        ${c[0] ? `<input data-f="a" id="a${i}-${j}" ${hasKg(e.kind) ? 'data-kg' : ''} class="${s.r ? 'old' : ''}" inputmode="decimal" autocomplete="off" aria-label="${c[0]}, série ${j + 1}" value="${esc(s.a)}">` : '<span></span>'}<input data-f="b" id="b${i}-${j}" inputmode="decimal" autocomplete="off" aria-label="${c[1]}, série ${j + 1}" value="${esc(s.b)}">
        <button class="ok" data-act="ok" aria-pressed="${!!s.ok}" aria-label="Marcar série ${j + 1} como feita">✓</button></div>`).join('')}
      <div class="row acts3"><button data-act="addset" data-i="${i}" aria-label="Adicionar série">+ Série</button><button data-act="rmset" data-i="${i}" aria-label="Tirar a última série" ${it.sets.length > 1 ? '' : 'disabled'}>− Série</button><button data-act="rmex" data-i="${i}" data-ask="Remover?" aria-label="Remover ${esc(e.n)}">Remover</button></div></section>`; }).join('')}
    <button class="ghost" data-act="pick">Adicionar exercício</button>
    ${d.items.length ? '<button class="lnk" data-act="types">Qual tipo de série usar?</button>' : ''}
    <div class="two dn"><div class="stack"><label for="wdate">Data</label><input id="wdate" type="date" value="${d.date}" min="${FIRST_DAY}" max="${today()}"></div>
    <div class="stack"><label for="wnote">Anotação</label><input id="wnote" maxlength="200" autocomplete="off" value="${esc(d.note)}"></div></div>
    <div class="stack"><button class="go" data-act="finish" id="fin">${d.id ? 'Salvar mudanças' : 'Terminar treino'}</button><p class="sm dim" id="fmsg">${n ? progress(d) : 'Marque ✓ em cada série que você completar.'}</p><button class="ghost" data-act="discard" data-ask="Descartar mesmo?">${d.id ? 'Descartar mudanças' : 'Descartar treino'}</button></div></div>`;
}
// Peso reaproveitado: s.r marca o que veio da última vez e ainda não foi trocado (aparece mais escuro)
const hasKg = k => k === 'load' || k === 'reps';
const reuse = (id, sets) => {
  const k = ex(id).kind; if (!hasKg(k)) return sets;
  for (const s of sets) {
    if (!s.a && k === 'load') s.a = showN(list().flatMap(w => w.items).filter(i => i.ex === id).flatMap(i => i.sets.filter(x => x.a && (x.t === s.t || isWork(x) && isWork(s))).slice(-1))[0]?.a);
    if (s.a) s.r = 1;
  }
  return sets;
};
const freshSets = id => {
  const w = list().find(w => w.items.some(i => i.ex === id)), k = ex(id).kind;
  if (w) return reuse(id, w.items.find(i => i.ex === id).sets.map(s => ({ t: s.t, a: showN(s.a), b: nf(s.b).replace(/\./g, ''), ok: false })));
  return (k === 'run' || k === 'min' ? ['t'] : k === 'load' ? ['a', 't', 't', 't'] : ['t', 't', 't']).map(t => ({ t, a: '', b: '', ok: false }));
};
const showN = v => v ? nf(v, 2).replace(/\./g, '') : '';
const newDraft = () => ({ id: '', date: today(), auto: true, items: [], note: '' });

// Ritmo: mediana do tempo entre um ✓ e o próximo. Intervalos muito curtos (marcou tudo junto) ou longos não contam
function pace(d) {
  const t = d.items.flatMap(i => i.sets.filter(s => s.ok && s.at).map(s => s.at)).sort((a, b) => a - b);
  const gaps = t.slice(1).map((x, i) => (x - t[i]) / 1000).filter(g => g >= 20 && g <= 480).sort((a, b) => a - b);
  return gaps.length >= 5 ? Math.round(gaps[gaps.length >> 1]) : 0;
}
const draftVol = d => workVol({ items: d.items.map(i => ({ ex: i.ex, sets: i.sets.filter(s => s.ok).map(s => ({ t: s.t, a: num(s.a), b: num(s.b) })) })) }, hero());
const progress = d => { const n = d.items.reduce((q, i) => q + i.sets.filter(x => x.ok).length, 0), p = d.id ? 0 : pace(d); return plural(n, 'série feita', 'séries feitas') + (v => v ? `. Volume: ${kgText(v)}` : '')(draftVol(d)) + (p ? `. Ritmo: ${p} s entre séries` : ''); };

let pick = null; // para onde vai o exercício escolhido: draft, plan ou swap
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function pickList(q = '') {
  const all = [...hero().custom.map(c => ex(c.id)), ...Object.values(EXERCISES)], base = pick?.swap && ex(pick.swap), words = norm(q).split(/\s+/).filter(Boolean);
  const abc = (a, b) => a.n.localeCompare(b.n, 'pt-BR');
  const hit = all.filter(e => (!ui.grp || PAT[e.branch].g === ui.grp || ui.grp === 'attr:' + PAT[e.branch].a) && words.every(w => norm([e.n, e.alias, PAT[e.branch].g, ATTRS[PAT[e.branch].a].n, ...e.p.map(m => MUSCLES[m])].join(' ')).includes(w))).sort(abc);
  if (base && !q && !ui.grp) hit.sort((a, b) => (b.branch === base.branch) - (a.branch === base.branch) || b.p.filter(m => base.p.includes(m)).length - a.p.filter(m => base.p.includes(m)).length || abc(a, b));
  return hit.map(e => `<li><button data-act="info" data-id="${esc(e.id)}"><canvas data-ex="${esc(e.id)}"></canvas><span class="grow"><b>${esc(e.n)}</b><span class="sm dim">${e.p.map(m => MUSCLES[m]).join(', ') || 'Corpo todo'}</span></span>${icon(PAT[e.branch].a, 0, 24)}</button>${pick ? `<button class="plus" data-act="addex" data-id="${esc(e.id)}" aria-label="Escolher ${esc(e.n)}">+</button>` : ''}</li>`).join('') || '<li class="dim">Nenhum exercício encontrado. Você pode criar um.</li>';
}
function openPick(q = '') {
  open(`<div class="row sp"><h2>${pick?.to === 'swap' ? 'Trocar ' + esc(ex(pick.swap).n) : pick ? 'Escolha o exercício' : 'Exercícios'}</h2><button data-act="close">Fechar</button></div><input id="q" type="search" placeholder="Buscar por nome ou músculo" autocomplete="off" value="${esc(q)}">
    <div class="scroll" id="grps">${['', ...GROUPS].map(g => `<button class="${ui.grp === g ? 'sel' : ''}" data-act="grp" data-id="${g}" aria-pressed="${ui.grp === g}">${g || 'Todos'}</button>`).join('')}</div><p class="sm dim">Toque no exercício para ver os músculos e o que ele dá no jogo.</p><ul class="pick" id="hits">${pickList(q)}</ul>${pick ? '<button class="ghost" data-act="newex">Criar exercício</button>' : ''}`);
}

// ---------- Gráfico ----------
// Mês mostra cada treino. 3, 6 e 12 meses mostram um ponto por mês: o índice no fim do mês ou a melhor marca
let pts = [];
const mAdd = (m, n) => { const [y, k] = m.split('-').map(Number); return iso(new Date(y, k - 1 + n, 1)).slice(0, 7); };
const mShort = m => MONTHS[+m.slice(5) - 1].slice(0, 3), mLong = m => `${MONTHS[+m.slice(5) - 1]} de ${m.slice(0, 4)}`;
const lastMonths = n => { const t = today().slice(0, 7); return Array.from({ length: n }, (_, i) => mAdd(t, i - n + 1)); };
const bestBy = (log, months) => months.map(m => ({ m, v: Math.max(0, ...log.filter(l => l.date.startsWith(m)).map(l => l.best)) })).filter(p => p.v);
const pct = v => `${v >= 0 ? '+' : ''}${nf(v)}%`;
function drawChart() {
  const svg = $('#chart'); if (!svg) return;
  const kind = ui.ex ? ex(ui.ex).kind : '', V = ui.met === 'vol', unit = V ? 'kg' : ui.ex ? METRIC[kind][1] : '', R = +ui.range, months = R && lastMonths(R);
  const W = svg.clientWidth, H = 250, L = V ? 56 : 44, Rr = 22, T = 26, B = 30;
  let X, ticks;
  if (R) {
    pts = V ? months.map(m => ({ m, v: (ui.ex ? D.ex[ui.ex].log : D.index).filter(p => p.date.startsWith(m)).reduce((n, p) => n + p.vol, 0) })).filter(p => p.v) : ui.ex ? bestBy(D.ex[ui.ex].log, months) : months.map(m => ({ m, v: D.index.filter(p => p.date.startsWith(m)).at(-1)?.v })).filter(p => p.v);
    X = p => L + 12 + months.indexOf(p.m) / (R - 1) * (W - L - Rr - 12);
    ticks = months.filter((_, i) => R < 12 || W > 560 || i % 2).map(m => [X({ m }), mShort(m)]);
    pts.forEach(p => p.lab = mLong(p.m));
  } else {
    const [y, m] = ui.month.split('-').map(Number), nd = new Date(y, m, 0).getDate(), at = d => L + (d - 1) / (nd - 1) * (W - L - Rr);
    pts = (V ? (ui.ex ? D.ex[ui.ex].log : D.index).map(p => ({ date: p.date, v: p.vol })).filter(p => p.v) : ui.ex ? D.ex[ui.ex].log.map(l => ({ date: l.date, v: l.best, pr: l.pr })) : D.index.map(p => ({ ...p }))).filter(p => p.date.startsWith(ui.month));
    X = p => at(+p.date.slice(8)); ticks = [1, 8, 15, 22, 29].filter(d => d <= nd).map(d => [at(d), d]); pts.forEach(p => p.lab = dayName(p.date));
  }
  const first = pts[0], end = pts.at(-1), diff = pts.length > 1 ? (end.v / first.v - 1) * 100 : 0;
  const how = V ? `Repetições x peso${ui.ex ? ' neste exercício' : ' de todos os exercícios'}. Cada ponto é ${R ? 'a soma do mês' : 'um dia de treino'}.` : ui.ex ? (kind === 'load' ? 'Carga máxima que suas séries indicam, em kg' : `Em ${unit}`) + (R ? '. Cada ponto é a melhor marca do mês.' : '') : R ? 'Cada ponto é o índice no fim do mês. 100 é o seu primeiro treino.' : '100 é o seu primeiro treino. Sobe quando você melhora nos exercícios.';
  $('#chead').innerHTML = `<div><h3>${V ? 'Volume de treino, em kg' : ui.ex ? METRIC[kind][0] : 'Índice geral de desempenho'}</h3><p class="sm dim">${how}</p></div>${V && pts.length ? `<b class="pix" style="font-size:31px">${kgText(pts.reduce((n, p) => n + p.v, 0))} ${R ? 'no período' : 'no mês'}</b>` : pts.length > 1 ? `<b class="pix" style="font-size:31px">${pct(diff)} ${R ? `desde ${MONTHS[+first.m.slice(5) - 1]}` : 'no mês'}</b>` : ''}`;
  $('#ctip').textContent = pts.length ? `Toque no gráfico para ver cada ${R ? 'mês' : 'treino'}.` + (pts.some(p => p.pr) ? ' Pontos dourados são recordes.' : '') : '';
  if (!pts.length) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">${V && ui.ex && D.ex[ui.ex].log.length && !hasKg(kind) ? 'Este exercício é medido em tempo' : 'Nenhum treino neste período'}</text>`; $('#ctab').innerHTML = ''; return; }
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); const padv = Math.max((hi - lo) * .2, hi * .02); lo = Math.max(0, lo - padv); hi += padv;
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw);
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  for (const p of pts) { p.x = X(p); p.y = Y(p.v); }
  let s = '';
  for (let v = lo; v <= hi + step / 2; v += step) s += `<path d="M${L} ${Y(v)}H${W - Rr}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${nf(v, step % 1 ? 1 : 0)}</text>`;
  for (const [x, t] of ticks) s += `<text x="${x}" y="${H - 8}" text-anchor="middle">${t}</text>`;
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join('');
  s += `<path d="${line}L${end.x} ${H - B}L${first.x} ${H - B}Z" fill="var(--gain)" opacity=".1"/><path d="${line}" fill="none" stroke="var(--gain)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path id="cx" stroke="var(--dim)" d=""/>`;
  for (const p of pts) s += `<circle cx="${p.x}" cy="${p.y}" r="${p.pr ? 6 : R ? 5.5 : 4.5}" fill="${p.pr ? 'var(--gold)' : 'var(--gain)'}" stroke="var(--panel)" stroke-width="2"/>`;
  s += `<text x="${Math.min(end.x, W - 4)}" y="${end.y - 12}" text-anchor="${end.x > W - 60 ? 'end' : 'middle'}" style="fill:var(--ink);font-weight:600">${V ? nf(end.v, 0) : nf(end.v)}</text>`;
  svg.innerHTML = s;
  $('#ctab').innerHTML = `<details><summary>Ver em tabela</summary><table><tr><th>${R ? 'Mês' : 'Dia'}</th><th>${unit || 'Índice'}</th><th></th></tr>${pts.map((p, i) => `<tr><td>${p.lab}</td><td>${nf(p.v)}</td><td>${p.pr ? 'Recorde' : R && i ? pct((p.v / pts[i - 1].v - 1) * 100) : ''}</td></tr>`).join('')}</table></details>`;
}
// Colunas por mês, com o valor em cima de cada uma
const columns = (vals, months, color, unit) => { const max = Math.max(...vals, 1e-9); return `<div class="colsx" role="img" aria-label="${months.map((m, i) => `${mLong(m)}: ${nf(vals[i])} ${unit}`).join(', ')}">${vals.map((v, i) => `<div title="${mLong(months[i])}: ${nf(v)} ${unit}"><b>${v ? nf(v, v < 10 && v % 1 ? 1 : 0) : ''}</b><i style="height:${v ? Math.max(4, v / max * 96) : 2}px;background:${v ? color : 'var(--line)'}"></i><span>${months.length > 6 ? mShort(months[i])[0].toUpperCase() : mShort(months[i])}</span></div>`).join('')}</div>`; };
function monthsView() {
  const R = +ui.range, months = lastMonths(R), from = months[0], inR = o => o.date.slice(0, 7) >= from, ws = list().filter(inR);
  const of = f => months.map(m => ws.filter(w => w.date.startsWith(m)).reduce((n, w) => n + f(w), 0));
  const days = months.map(m => D.trained.filter(d => d.startsWith(m)).length), prs = months.map(m => D.prs.filter(p => p.date.startsWith(m)).length);
  const kg = of(w => workVol(w, hero())), tons = Math.max(...kg) >= 1000;
  const met = Object.entries(D.weekDays).filter(([w, n]) => w.slice(0, 7) >= from && n >= D.goal).length, sum = a => a.reduce((x, y) => x + y, 0);
  const rows = Object.keys(D.ex).map(id => { const b = bestBy(D.ex[id].log, months); return b.length > 1 && { id, a: b[0], z: b.at(-1), d: (b.at(-1).v / b[0].v - 1) * 100, b }; }).filter(Boolean).sort((p, q) => q.d - p.d);
  const word = d => d >= 2 ? ['Subiu', 'var(--gain)'] : d <= -2 ? ['Caiu', 'var(--hot)'] : ['Estável', 'var(--dim)'];
  const up = rows.filter(r => r.d >= 2).length, best = days.indexOf(Math.max(...days)), flat = rows.filter(r => r.d < 2).slice(-3).map(r => ex(r.id).n);
  const spark = b => { const lo = Math.min(...b.map(p => p.v)), hi = Math.max(...b.map(p => p.v)), P = b.map(p => `${3 + months.indexOf(p.m) / (R - 1) * 58},${25 - (p.v - lo) / (hi - lo || 1) * 20}`); return `<svg class="spark" viewBox="0 0 64 30" aria-hidden="true"><polyline points="${P.join(' ')}" fill="none" stroke="var(--gain)" stroke-width="2"/><circle cx="${P.at(-1).split(',')[0]}" cy="${P.at(-1).split(',')[1]}" r="3" fill="var(--gain)"/></svg>`; };
  return `<section class="panel"><h2>Resumo</h2>${rows.length ? `<p>Você evoluiu em <b>${up} de ${plural(rows.length, 'exercício', 'exercícios')}</b>.${up ? ` O que mais subiu foi ${esc(ex(rows[0].id).n)}, com ${pct(rows[0].d)}.` : ''} ${MONTHS[+months[best].slice(5) - 1].replace(/^./, c => c.toUpperCase())} foi o mês com mais treinos: ${plural(days[best], 'dia', 'dias')}.</p>${flat.length ? `<p class="sm dim">Sem avanço no período: ${esc(flat.join(', '))}. Vale rever carga, descanso ou trocar o exercício.</p>` : ''}` : '<p>Treine o mesmo exercício em dois meses diferentes para ver aqui o quanto você evoluiu.</p>'}
      <div class="stats"><div><b>${sum(days)}</b><span>dias de treino</span></div><div><b>${sum(prs)}</b><span>recordes</span></div><div><b>${met}</b><span>semanas na meta</span></div></div></section>
    <section class="panel"><h2>Dias de treino por mês</h2>${columns(days, months, 'var(--gain)', 'dias')}<h2>Volume por mês, em ${tons ? 'toneladas' : 'kg'}</h2>${columns(kg.map(k => tons ? k / 1000 : k), months, 'var(--gold)', tons ? 'toneladas' : 'kg')}<p class="sm dim">Repetições x peso de todas as séries feitas.</p></section>
    <section class="panel all"><h2>Exercício por exercício</h2>${rows.length ? `<p class="sm dim">Melhor marca do primeiro mês comparada com a do mês mais recente. Toque para ver no gráfico.</p><ul class="evo">${rows.map(r => { const [t, c] = word(r.d); return `<li><button data-act="seeEx" data-id="${esc(r.id)}"><span class="grow"><b>${esc(ex(r.id).n)}</b><span class="sm dim">${nf(r.a.v)} para ${nf(r.z.v)} ${METRIC[ex(r.id).kind][1]}, ${mShort(r.a.m)} a ${mShort(r.z.m)}</span></span>${spark(r.b)}<span class="chg"><b>${pct(r.d)}</b><span class="sm" style="color:${c}">${t}</span></span></button></li>`; }).join('')}</ul>` : '<p class="dim">Nada para comparar ainda.</p>'}</section>`;
}
function tipAt(e) {
  if (!pts.length || !e.target.closest('#chart')) return;
  const x = e.clientX - $('#chart').getBoundingClientRect().left, p = pts.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
  $('#cx')?.setAttribute('d', `M${p.x} 20V220`);
  $('#ctip').textContent = `${p.lab}: ${nf(p.v)} ${ui.met === 'vol' ? 'kg' : ui.ex ? METRIC[ex(ui.ex).kind][1] : 'de índice'}${p.pr ? ', recorde' : ''}`;
}
addEventListener('pointermove', tipAt); addEventListener('pointerdown', tipAt);

// ---------- Batalha ----------
function drawFight() {
  const b = battle, s = STAGES[b.stage], sk = b.f.skills;
  $('#fight').innerHTML = `<div class="scene"><canvas class="bg" data-scene="${REGIONS[s.r].scene}"></canvas>
    <div class="life"><div><b>${esc(hero().name || 'Aventureiro')}</b><div class="bar"><i id="hp" style="background:var(--gain)"></i></div><span id="hpt"></span><div class="bar thin"><i id="en" style="background:#b79bff"></i></div><span id="ent"></span></div><div><b>${s.n}</b><div class="bar"><i id="ehp" style="background:var(--hot)"></i></div><span id="ehpt"></span>${s.def ? `<span>Defesa ${s.def}</span><span>Esquiva ${s.dodge}%</span>` : ''}</div></div>
    <div class="f me" id="me"><canvas data-hero></canvas></div><div class="f it ${s.boss ? 'boss' : ''}" id="it"><canvas data-foe="${b.stage}"></canvas><b class="alert" aria-hidden="true">!</b></div></div>
    <div class="cmd"><p class="say" id="say" aria-live="polite"></p><div class="acts"><button data-act="b" data-id="atk" style="background:var(--hot);color:var(--hot-ink)">Atacar</button><button data-act="b" data-id="def">Defender</button></div><div class="acts sk">${sk.map(s => `<button data-act="b" data-id="${s.id}">${icon(s.id === 'classe' ? 'aventura' : s.id, ATTR_COLOR[s.a] || '#ffc94d', 28)}<span>${s.n}<small>${s.ok ? `${s.en} de energia` : `${ATTRS[s.a].n} baixa`}</small></span></button>`).join('')}</div><button class="ghost" data-act="flee" data-ask="Fugir da luta?">Fugir</button></div>`;
  $('#fight').hidden = false; paint(); bars(b); cmd();
}
function bars(b) { $('#hp').style.width = b.hp / b.max * 100 + '%'; $('#hpt').textContent = `${nf(b.hp)} de ${nf(b.max)}`; $('#en').style.width = b.en / b.enm * 100 + '%'; $('#ent').textContent = `${b.en} de energia`; $('#ehp').style.width = b.ehp / b.emax * 100 + '%'; $('#ehpt').textContent = `${nf(b.ehp)} de ${nf(b.emax)}`; }
function cmd() {
  const b = battle; $$('#fight .acts button').forEach(x => { const s = b.f.skills.find(s => s.id === x.dataset.id); x.disabled = playing || !!s && !canUse(b, s); });
  $('#fight').classList.toggle('play', playing); $('#fight').classList.toggle('heavy', !playing && !!heavyNow(b));
  if (!playing) $('#say').innerHTML = heavyNow(b) ? `<b style="color:var(--gold)">${STAGES[b.stage].n} prepara um golpe pesado. Defenda!</b>` : b.turn === 1 ? 'Habilidades gastam energia. Atacar e defender recuperam.' : 'Sua vez.';
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function pop(id, text, color) { const e = document.createElement('div'); e.className = 'pop'; e.textContent = text; e.style.color = color; $(id).append(e); setTimeout(() => e.remove(), 900); }
function anim(id, c) { const e = $(id); e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), 350); }
async function turn(act) {
  if (playing || !battle || battle.over) return;
  const b = battle, name = STAGES[b.stage].n, v = { ...b }; playing = true; cmd();
  const ev = battleTurn(b, act), say = t => $('#say').textContent = t;
  let first = true;
  for (const e of ev) {
    if (e.k === 'hit') { if (first || e.tag === 'dbl') anim('#me', 'jab'); first = false; anim('#it', 'ouch'); pop('#it', (e.crit ? 'Crítico ' : '') + e.v, e.crit ? '#ffc94d' : '#fff1e4'); if (e.tag !== 'spec') say(e.tag === 'dbl' ? 'Golpe duplo!' : 'Você atacou.'); v.ehp = e.ehp; }
    if (e.k === 'miss') { if (first || e.tag === 'dbl') anim('#me', 'jab'); first = false; pop('#it', 'Esquivou', '#fff1e4'); say(`${name} esquivou do seu golpe.`); }
    if (e.k === 'skill') { pop('#me', e.n, '#d9c8ff'); say(`${e.n}!`); v.en = e.en; }
    if (e.k === 'guard') { pop('#me', 'Guarda', '#fff1e4'); say('Você se protege.'); }
    if (e.k === 'stun') { pop('#it', 'Atordoado', '#b79bff'); say(`${name} perdeu o turno.`); }
    if (e.k === 'dodge') { anim('#it', 'jab'); pop('#me', 'Esquivou', '#4fd8c4'); say(`Você esquivou do ataque.`); }
    if (e.k === 'hurt') { anim('#it', 'jab'); anim('#me', 'ouch'); pop('#me', '−' + e.v, '#ff8a70'); if (e.heavy) anim('#fight .scene', 'quake'); say(e.heavy ? `${name} acerta um golpe pesado.` : `${name} atacou.`); v.hp = e.hp; }
    if (e.k === 'heal') { pop('#me', '+' + e.v, '#4fd8c4'); v.hp = e.hp; }
    bars(v);
    await wait((e.k === 'hit' || e.k === 'miss') && e.tag === 'spec' ? (ev.length > 7 ? 200 : 380) : e.k === 'heal' ? 300 : 560);
    if (battle !== b) { playing = false; return; }
  }
  playing = false;
  if (b.over) endFight(); else { bars(b); cmd(); }
}
function endFight() {
  const b = battle, s = STAGES[b.stage], h = hero(), win = b.over === 'win'; let body;
  if (win) {
    const { first: firstWin, gold, got } = winPrize(h, b.stage, D.cls), left = setLeft(h, b.stage);
    body = `<h1>Vitória</h1><p>${s.n} caiu.${gold ? ` Você ganhou ${nf(gold)} de ouro.` : ''}</p>${firstWin && trophyOf(b.stage) ? trophyBox(trophyOf(b.stage)) : ''}${got.map(id => prize(ITEMS[id])).join('')}${firstWin || got.length || !left ? '' : `<p>Nenhuma peça desta vez. Cada vitória tem ${REDROP}% de chance.</p>`}<p class="sm dim">${left ? `${left > 1 ? `Faltam ${left} peças` : 'Falta 1 peça'} de set ${bossName(s) ? 'desta região' : 'deste monstro'}.` : `Você já tem todas as peças de set ${bossName(s) ? 'desta região' : 'deste monstro'}.`}</p>`;
    if (firstWin && s.chief) body += PATHS[s.r].some(i => !stageWon(h, i)) ? '<p>Chefe vencido. Os outros monstros do caminho continuam esperando por você.</p>' : PATHS[s.r + 1]?.length ? `<p>Chefe vencido. ${gateOk(D, s.r + 1) ? `O caminho para ${REGIONS[s.r + 1].n} está livre.` : `Agora só o treino abre ${REGIONS[s.r + 1].n}.`}</p>` : '<p>Você venceu o chefe final e todas as regiões.</p>';
    const P = PATHS[s.r], nx = P[P.indexOf(b.stage) + 1];
    if (firstWin && !TEST_OPEN && nx !== undefined && !stageWon(h, nx)) body += `<div class="row"><canvas data-foe="${nx}" class="spr foe1"></canvas><p class="grow"><b>${STAGES[nx].n}</b> apareceu no mapa.</p></div>`;
  } else {
    const F = D.attrs, low = F.hp <= F.forca ? 'Sua vida acabou cedo. Séries longas, com 9 ou mais repetições, aumentam o HP, e uma armadura melhor segura mais dano.' : 'Faltou dano. Séries pesadas, com até 8 repetições, aumentam a Força, e uma arma mais pesada bate mais.';
    body = `<h1>Derrota</h1><p>${s.n} ficou com ${nf(b.ehp)} de ${nf(b.emax)} de vida.</p><p>${low} Defender no golpe pesado corta 70% do dano.</p>`;
  }
  battle = null; saveHero(); render(); $('#fight').hidden = true;
  open(body + '<button class="go" data-act="close">Continuar</button>');
}

// ---------- Ações ----------
const sheet = $('#sheet');
const open = html => { sheet.innerHTML = `<div class="stack">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; paint(); };
let pickQ = '', tt; const toast = t => {
  const e = $('#toast'); e.textContent = t; clearTimeout(tt); tt = setTimeout(() => { e.textContent = ''; if (e.popover && e.matches(':popover-open')) e.hidePopover(); }, 2800);
  if (e.showPopover) { e.popover = 'manual'; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); } // fica acima das janelas abertas
};
const go = t => { if (location.hash !== '#' + t) location.hash = t; tab = t; render(); scrollTo(0, 0); };
const at = b => { const r = b.closest('[data-j]'); return getDraft().items[r ? r.dataset.i : b.dataset.i]; };

const plan = () => hero().plans[ui.plan];
const planSets = it => { // cargas da última vez, no formato da ficha
  const k = ex(it.ex).kind, w = list().find(w => w.items.some(i => i.ex === it.ex)), old = w ? w.items.find(i => i.ex === it.ex).sets : [], wk = old.filter(isWork), wm = old.filter(s => s.t === 'a'), wp = old.filter(s => s.t === 'p'), out = [];
  for (let i = 0; i < (it.warm || 0); i++) { const s = wm[i] || wm.at(-1); out.push({ t: 'a', a: s ? showN(s.a) : '', b: s ? showN(s.b) : '12', ok: false }); }
  for (let i = 0; i < (it.prep || 0); i++) { const s = wp[i] || wp.at(-1); out.push({ t: 'p', a: s ? showN(s.a) : k === 'load' && wk[0] ? showN(Math.round(wk[0].a * .3) * 2.5) : '', b: s ? showN(s.b) : String(Math.max(3, Math.round(it.reps / 2))), ok: false }); }
  for (let i = 0; i < it.sets; i++) { const s = wk[i] || wk.at(-1); out.push({ t: it.fail && i === it.sets - 1 ? 'f' : 't', a: s ? showN(s.a) : '', b: String(it.reps), ok: false }); }
  return reuse(it.ex, out);
};
const planItem = (id, sets, reps, rest) => { const k = ex(id).kind, c = k === 'min' || k === 'run'; return { ex: id, sets: sets || (c ? 1 : 3), reps: reps || (c ? 20 : k === 'sec' ? 40 : 10), rest: rest || (c ? 60 : 90), warm: k === 'load' ? 1 : 0, prep: 0, fail: false }; };
// Descanso: o que a pessoa definiu para o exercício vale em todo lugar; senão, o da ficha; senão, o padrão
const getRest = (id, t, it) => { const r = hero().rests?.[id]; return LIGHT[t] ? r?.a ?? 60 : r?.t ?? it?.rest ?? (ex(id).kind === 'run' || ex(id).kind === 'min' ? 60 : 90); };
const fmtRest = s => !s ? 'sem pausa' : s < 60 ? `${s} s` : `${Math.floor(s / 60)}${s % 60 ? ':' + pad(s % 60) : ''} min`;
const clock = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;
const readClock = v => { const m = String(v).trim().match(/^(\d{1,3})(?:[:.,](\d{1,2}))?$/); if (!m) return null; const s = m[2] !== undefined ? +m[1] * 60 + +m[2].padEnd(2, '0') : +m[1] <= 10 ? +m[1] * 60 : +m[1]; return Math.min(900, s); };
const restFields = (id, it) => [['t', 'Depois de trabalho e falha', [45, 60, 90, 120, 180, 300]], ['a', 'Depois de aquecimento e preparação', [0, 30, 45, 60, 90, 120]]].map(([k, l, P]) => { const v = getRest(id, k, it); return `<div class="stack" style="gap:8px"><label for="r${k}">${l}</label><div class="step"><button data-act="restStep" data-k="${k}" data-n="-15" aria-label="Menos 15 segundos">−15 s</button><input id="r${k}" value="${clock(v)}" autocomplete="off" maxlength="5"><button data-act="restStep" data-k="${k}" data-n="15" aria-label="Mais 15 segundos">+15 s</button></div><div class="opts six">${P.map(s => `<button data-act="restSet" data-k="${k}" data-n="${s}">${s ? clock(s) : 'Sem'}</button>`).join('')}</div></div>`; }).join('');
const saveRest = id => { const t = readClock($('#rt').value), a = readClock($('#ra').value); if (t === null || a === null) { $(t === null ? '#rt' : '#ra').focus(); toast('Escreva o tempo como 1:30 ou 90.'); return false; } (hero().rests ||= {})[id] = { t, a }; return true; };
const pid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const addPlan = (n, items) => { const P = hero().plans; P.push({ id: pid(), n, items }); ui.plan = P.length - 1; saveHero(); };

// ---------- Exportar e importar ----------
const downloads = window.claude?.use ? Promise.resolve(claude.use('downloads')).catch(() => null) : null;
const named = o => Object.fromEntries(Object.entries(ATTRS).map(([k, a]) => [a.n, o[k]]));
const dataText = () => Store.copy({ nivel: D.level, classe: D.clsName, status: named(D.own), statusComEquipamento: named(D.attrs), nivelDosMusculos: Object.fromEntries(Object.entries(D.mlv).map(([m, v]) => [MUSCLES[m], v])), volumeTotalKg: Math.round(D.index.reduce((n, p) => n + p.vol, 0)), combate: { vida: D.fight.hp, dano: D.fight.atk, defesa: D.fight.armor, energia: D.fight.en }, treinos: list().length, fichas: hero().plans.length, recordes: D.prs.length });
function dataLoad(text) {
  const n = Store.paste(text); if (n === null) return toast('Isso não é uma exportação completa do RPG Treino.');
  sheet.close(); render(); toast(n ? `${plural(n, 'treino chegou', 'treinos chegaram')} com o seu herói.` : 'Herói atualizado. Nenhum treino novo.');
}

// ---------- Carga que parece erro ----------
const setNums = s => ({ a: num(s.a), b: num(s.b) });
// s.sure guarda os valores confirmados: valem enquanto o campo não mudar, e as outras séries do exercício comparam com eles
const sureOf = s => { const v = setNums(s), q = s.sure || {}; return { a: q.a === v.a ? v.a : 0, b: q.b === v.b ? v.b : 0 }; };
const oddAt = (d, i, j) => { const it = d.items[i]; return oddSet(it.ex, setNums(it.sets[j]), list(), hero(), d.items.filter(x => x.ex === it.ex).flatMap(x => x.sets.map(sureOf)), d.id); };
let odd = null;
function askOdd(i, j, q, then) {
  odd = { i, j, q, then }; const it = getDraft().items[i], k = ex(it.ex).kind, u = q.f === 'a' ? (k === 'run' ? 'km' : 'kg') : { load: 'repetições', reps: 'repetições', sec: 'segundos' }[k] || 'minutos', v = n => `${nf(n, 2)} ${u}`;
  open(`<h2>Foram mesmo ${v(q.v)}?</h2><p>${q.top ? `O máximo que você já registrou em ${esc(ex(it.ex).n)} foi ${v(q.top)}.` : `É um valor muito alto para ${esc(ex(it.ex).n)}.`} Um número errado vira recorde e atrapalha seus gráficos.</p>${q.fix ? `<button class="go" data-act="oddFix">Era ${v(q.fix)}</button>` : ''}<button ${q.fix ? '' : 'class="go"'} data-act="oddEdit">${q.fix ? 'Digitar outro valor' : 'Corrigir'}</button><button class="ghost" data-act="oddYes">Sim, foram ${v(q.v)}</button>`);
}
const oddGo = () => { const o = odd; odd = null; sheet.close(); if (o.then === 'fin') ACT.finish($('#fin')); else ACT.ok($(`.setrow[data-i="${o.i}"][data-j="${o.j}"] .ok`)); };

const ACT = {
  oddYes() { const d = getDraft(), s = d.items[odd.i].sets[odd.j]; s.sure = { ...s.sure, [odd.q.f]: odd.q.v }; setDraft(d); oddGo(); },
  oddFix() { const d = getDraft(), s = d.items[odd.i].sets[odd.j]; s[odd.q.f] = showN(odd.q.fix); if (odd.q.f === 'a') delete s.r; setDraft(d); render(); oddGo(); },
  oddEdit() { const o = odd, d = getDraft(); odd = null; if (d.items[o.i].sets.every(s => s.ok) && !d.id) { d.items[o.i].open = true; setDraft(d); markDraft(); } sheet.close(); $(`#${o.q.f}${o.i}-${o.j}`)?.focus(); },
  bkLater() { Store.hero.bkz = Date.now(); saveHero(); render(); toast('Certo, lembro de novo em uma semana.'); },
  async install() { const e = installEvt; installEvt = null; sheet.close(); try { await e?.prompt(); } catch {} },
  close() { sheet.close(); },
  start() { setDraft(newDraft()); render(); ACT.pick(); },
  startPlan(b) { const p = hero().plans[b.dataset.i]; setDraft({ ...newDraft(), plan: p.id, planN: `${LET[b.dataset.i]}, ${p.n}`, items: p.items.map(i => ({ ex: i.ex, rest: i.rest, sets: planSets(i) })) }); go('treino'); },
  rest(b) {
    const id = b.dataset.id, it = getDraft()?.items[b.dataset.i];
    open(`<h2>Descanso em ${esc(ex(id).n)}</h2>${restFields(id, it)}<p class="sm dim">Escreva minutos e segundos, como 1:30. O contador usa este tempo sempre que você marcar ✓ neste exercício, em qualquer treino ou ficha.</p><button class="go" data-act="saveRestB" data-id="${esc(id)}">Salvar descanso</button><button data-act="close">Cancelar</button>`);
  },
  restStep(b) { const i = $('#r' + b.dataset.k); i.value = clock(Math.max(0, Math.min(900, (readClock(i.value) ?? 90) + +b.dataset.n))); },
  restSet(b) { $('#r' + b.dataset.k).value = clock(+b.dataset.n); },
  saveRestB(b) { if (!saveRest(b.dataset.id)) return; saveHero(); sheet.close(); render(); toast(`Descanso salvo: ${fmtRest(getRest(b.dataset.id, 't'))}.`); },
  types() { open(`<h2>Tipos de série</h2>${Object.entries(SET_TYPES).map(([k, l]) => `<div class="typ" style="border-color:${SET_COLOR[k]}"><h3>${l}</h3><p>${SET_HELP[k][0]}</p><p class="sm dim">${SET_HELP[k][1]}</p></div>`).join('')}<button data-act="close">Fechar</button>`); },
  met(b) { ui.met = b.dataset.id; render(); },
  range(b) { ui.range = +b.dataset.n; render(); },
  seeEx(b) { ui.ex = b.dataset.id; render(); $('.panel').scrollIntoView({ block: 'start' }); },
  goPlans() { go('fichas'); },
  plan(b) { ui.plan = +b.dataset.i; render(); },
  newPlan() { addPlan('Treino ' + LET[hero().plans.length], []); render(); ACT.planAdd(); },
  model(b) { const h = hero(); h.plans = MODELS[b.dataset.id].plans.map(([n, l], i) => ({ id: pid() + i, n, items: l.split(', ').map(x => { const [id, s, r, t] = x.split(' '); return planItem(id, +s, +r, +t); }) })); ui.plan = 0; saveHero(); render(); scrollTo(0, 0); toast('Fichas criadas. Troque o que quiser.'); },
  planAdd() { pick = { to: 'plan' }; ui.grp = ''; openPick(); },
  swap(b) { pick = { to: 'swap', i: +b.dataset.i, swap: plan().items[b.dataset.i].ex }; ui.grp = ''; openPick(); },
  tune(b) {
    const i = +b.dataset.i, it = plan().items[i], e = ex(it.ex), k = e.kind, opt = (l, v, f = x => x) => l.includes(v) ? l.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${f(x)}</option>`).join('') : `<option value="${v}" selected>${f(v)}</option>` + l.map(x => `<option value="${x}">${f(x)}</option>`).join('');
    open(`<h2>${esc(e.n)}</h2><div class="two"><label>Séries de trabalho<select id="ts">${opt([1, 2, 3, 4, 5, 6, 8, 10], it.sets)}</select></label><label>${{ load: 'Repetições', reps: 'Repetições', sec: 'Segundos', min: 'Minutos', run: 'Minutos' }[k]}<input id="tr" inputmode="numeric" value="${it.reps}"></label>
      <label>Aquecimento<select id="tw">${opt([0, 1, 2, 3], it.warm || 0, x => x ? plural(x, 'série', 'séries') : 'Sem')}</select></label><label>Preparação<select id="tq">${opt([0, 1, 2, 3], it.prep || 0, x => x ? plural(x, 'série', 'séries') : 'Sem')}</select></label></div>
      <label class="row"><input type="checkbox" id="tf" ${it.fail ? 'checked' : ''}> Última série até a falha</label><h3>Descanso</h3>${restFields(it.ex, it)}<button class="go" data-act="saveTune" data-i="${i}">Salvar</button>
      <div class="row acts3"><button data-act="mv" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'}>Subir</button><button data-act="mv" data-i="${i}" data-n="1" ${i < plan().items.length - 1 ? '' : 'disabled'}>Descer</button><button data-act="rmItem" data-i="${i}" data-ask="Remover?">Remover</button></div>`);
  },
  saveTune(b) { const it = plan().items[b.dataset.i]; if (!saveRest(it.ex)) return; Object.assign(it, { sets: +$('#ts').value, reps: Math.max(1, Math.round(num($('#tr').value)) || 10), rest: getRest(it.ex, 't'), warm: +$('#tw').value, prep: +$('#tq').value, fail: $('#tf').checked }); saveHero(); sheet.close(); render(); },
  mv(b) { const L = plan().items, i = +b.dataset.i, [x] = L.splice(i, 1); L.splice(i + +b.dataset.n, 0, x); saveHero(); sheet.close(); render(); },
  rmItem(b) { plan().items.splice(b.dataset.i, 1); saveHero(); sheet.close(); render(); },
  renPlan() { open(`<h2>Ficha ${LET[ui.plan]}</h2><label for="pn">Nome</label><input id="pn" maxlength="30" autocomplete="off" value="${esc(plan().n)}"><button class="go" data-act="savePlan">Salvar</button><button data-act="rmPlan" data-ask="Apagar a ficha mesmo?">Apagar ficha</button><p class="sm dim">Apagar a ficha não apaga seus treinos nem a maestria dos exercícios.</p>`); },
  savePlan() { plan().n = $('#pn').value.trim() || 'Treino ' + LET[ui.plan]; saveHero(); sheet.close(); render(); },
  rmPlan() { hero().plans.splice(ui.plan, 1); ui.plan = 0; saveHero(); sheet.close(); render(); },
  toPlan(b) {
    if (hero().plans.length >= 5) return toast('Você já tem 5 fichas. Apague uma para salvar outra.');
    const w = list().find(w => w.id === b.dataset.id);
    addPlan('Treino ' + LET[hero().plans.length], w.items.map(i => { const wk = i.sets.filter(isWork), l = wk.length ? wk : i.sets, n = t => wk.length ? i.sets.filter(s => s.t === t).length : 0; return { ...planItem(i.ex, l.length, Math.round(l[0].b), getRest(i.ex, 't')), warm: n('a'), prep: n('p'), fail: l.at(-1).t === 'f' }; }));
    sheet.close(); go('fichas'); toast(`Salvo como ficha ${LET[ui.plan]}.`);
  },
  info(b) { if (!sheet.open) pick = null; else pickQ = $('#q')?.value || pickQ; open(infoSheet(b.dataset.id)); sheet.scrollTop = 0; },
  back() { openPick(pickQ); },
  grp(b) { ui.grp = b.dataset.id; const x = $('#grps').scrollLeft; openPick($('#q').value); $('#grps').scrollLeft = x; },
  byAttr(b) { pick = null; ui.grp = 'attr:' + b.dataset.id; openPick(); },
  seeStates() { ui.sub = 'est'; go('heroi'); },
  sub(b) { ui.sub = b.dataset.id; render(); },
  repeat(b) { const w = list().find(w => w.id === b.dataset.id); setDraft({ ...newDraft(), items: w.items.map(i => ({ ex: i.ex, sets: freshSets(i.ex) })) }); render(); scrollTo(0, 0); },
  edit(b) { const w = list().find(w => w.id === b.dataset.id); setDraft({ id: w.id, date: w.date, note: w.note || '', items: w.items.map(i => ({ ex: i.ex, sets: i.sets.map(s => ({ t: s.t, a: showN(s.a), b: showN(s.b), ok: true })) })) }); render(); scrollTo(0, 0); },
  del(b) { if (demo) demo.workouts = demo.workouts.filter(w => w.id !== b.dataset.id); else Store.removeWorkout(b.dataset.id); render(); toast('Treino apagado. Seu herói foi recalculado.'); },
  all() { ui.all = true; render(); },
  discard() { setDraft(null); stopRest(); render(); },
  pick() { pick = { to: 'draft' }; ui.grp = ''; openPick(); },
  addex(b) {
    const id = b.dataset.id, to = pick?.to || 'draft', P = plan();
    if (to === 'draft') { const d = getDraft(); d.items.push({ ex: id, sets: freshSets(id) }); setDraft(d); }
    else { if (to === 'swap') Object.assign(P.items[pick.i], ex(id).kind === ex(pick.swap).kind ? { ex: id } : planItem(id)); else P.items.push(planItem(id)); saveHero(); }
    pick = null; sheet.close(); render();
    if (to === 'draft') $$('main section').at(-1).scrollIntoView({ block: 'start' }); else toast(to === 'swap' ? 'Exercício trocado. A maestria do anterior fica guardada.' : 'Exercício adicionado à ficha.');
  },
  newex() {
    open(`<h2>Criar exercício</h2><label for="cn">Nome</label><input id="cn" maxlength="40" autocomplete="off" value="${esc($('#q')?.value)}"><label for="cb">Que tipo de movimento é?</label><select id="cb">${GROUPS.map(g => `<optgroup label="${g}">${Object.entries(PAT).filter(x => x[1].g === g).map(([k, P]) => `<option value="${k}">${P.n}</option>`).join('')}</optgroup>`).join('')}</select><p class="sm dim">O tipo define os músculos e o fundamento.</p><label for="ck">Como você mede?</label><select id="ck"><option value="load">Carga e repetições</option><option value="reps">Repetições</option><option value="sec">Segundos</option><option value="min">Minutos</option><option value="run">Distância e tempo</option></select><button class="go" data-act="saveex">Criar e adicionar</button><button data-act="back">Voltar</button>`);
  },
  saveex() { const n = $('#cn').value.trim(); if (!n) { $('#cn').focus(); return toast('Dê um nome ao exercício.'); } const id = 'c' + Date.now().toString(36); hero().custom.push({ id, n, branch: $('#cb').value, kind: $('#ck').value }); saveHero(); ACT.addex({ dataset: { id } }); },
  rmex(b) { const d = getDraft(); d.items.splice(b.dataset.i, 1); setDraft(d); render(); },
  loadUp(b) {
    const d = getDraft(), it = d.items[b.dataset.i], q = nextLoad(it.ex, list(), hero(), d.date); if (!q) return;
    it.up = q.to; for (const s of it.sets) if (isWork(s) && !s.ok) { s.a = showN(q.to); delete s.r; }
    setDraft(d); render(); toast(`Carga de ${nf(q.to, 2)} kg nas séries de trabalho.`);
  },
  config() {
    open(`<h2>Configurações</h2>
      <h3>Herói</h3><button data-act="name">Mudar nome</button><button data-act="rankCfg">Peso e tabela dos rankings</button>
      <h3>Durante o treino</h3><label class="pickr"><input type="checkbox" id="csom" ${hero().som !== false ? 'checked' : ''}>Som no fim do descanso</label>${navigator.wakeLock ? `<label class="pickr"><input type="checkbox" id="ctela" ${hero().tela !== false ? 'checked' : ''}>Manter a tela acesa</label>` : ''}
      ${installEvt ? '<button data-act="install">Instalar na tela inicial</button>' : ''}
      ${demo ? '<p class="sm dim">Saia da demonstração para exportar ou importar seus dados.</p>' : `<h3>Seus dados</h3><p class="sm">${plural(list().length, 'treino', 'treinos')}, ${plural(hero().plans.length, 'ficha', 'fichas')} e seu herói, com status, itens e progresso. ${syncText()} ${bkText()}</p>
      <button class="go" data-act="dataSave">Exportar meus dados</button>
      ${getDraft() ? '<p class="sm dim">O treino em andamento só entra depois de finalizado.</p>' : ''}
      <label class="filebtn">Importar um arquivo<input type="file" id="dfile" accept=".json,application/json"></label>
      <p class="sm dim">Importar junta o arquivo com o que já está aqui, sem apagar nada. Se os dois tiverem fichas, ficam as daqui.</p>
      <details><summary>Copiar e colar em vez de usar arquivo</summary><div class="stack"><textarea id="dout" rows="3" readonly aria-label="Seus dados">${esc(dataText())}</textarea><button data-act="dataCopy">Copiar meus dados</button><textarea id="din" rows="3" autocomplete="off" spellcheck="false" aria-label="Dados copiados" placeholder="Cole aqui os dados copiados"></textarea><button data-act="dataPaste">Importar o texto colado</button></div></details>`}
      <button data-act="close">Fechar</button>`);
  },
  async dataSave() {
    const filename = `rpg-treino-${today()}.json`, data = dataText();
    if (window.claude?.use) {
      const dl = await downloads;
      if (!dl) return toast('Aqui não dá para salvar arquivos. Use a opção de copiar e colar.');
      try { await dl.save({ filename, data }); } catch (e) { return toast(e?.code === 'declined' ? 'O arquivo não foi salvo.' : 'Aqui não dá para salvar arquivos. Use a opção de copiar e colar.'); }
    } else {
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    backedUp(); if (!sheet.open) render(); toast(`Dados exportados em ${filename}.`);
  },
  async dataCopy() {
    const t = $('#dout'); t.focus(); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    if (!ok) try { await navigator.clipboard.writeText(t.value); ok = true; } catch {}
    if (ok) backedUp();
    toast(ok ? 'Dados copiados. Agora cole no outro app.' : 'O navegador não deixou copiar. Copie o texto selecionado.');
  },
  dataPaste() {
    const v = $('#din').value.trim(); if (!v) { $('#din').focus(); return toast('Cole os dados no campo primeiro.'); }
    dataLoad(v);
  },
  rankCfg() {
    const h = hero();
    open(`<h2>Peso e tabela</h2><p class="sm">As cargas de referência mudam com a tabela e com o peso corporal. Só você vê esses dados.</p>
      <fieldset class="two"><legend>Tabela de comparação</legend>${[['m', 'Masculina'], ['f', 'Feminina']].map(([k, l]) => `<label class="pickr"><input type="radio" name="ref" value="${k}" ${h.ref === k ? 'checked' : ''}>${l}</label>`).join('')}</fieldset>
      <label for="bw">Seu peso em kg (opcional)</label><input id="bw" inputmode="decimal" autocomplete="off" maxlength="5" value="${h.bw ? showN(h.bw) : ''}"><p class="sm dim">Sem o peso, a comparação usa a média de todas as pessoas.</p><button class="go" data-act="saveRank">Salvar</button><button data-act="close">Cancelar</button>`);
  },
  saveRank() {
    const r = $('input[name=ref]:checked')?.value, raw = $('#bw').value.trim(), v = num(raw); if (!r) return toast('Escolha uma das tabelas.');
    if (raw && (v < 30 || v > 250)) { $('#bw').focus(); return toast('Escreva um peso entre 30 e 250 kg.'); }
    Object.assign(hero(), { ref: r, bw: v }); saveHero(); sheet.close(); render(); toast('Rankings atualizados.');
  },
  rankHelp() { open(`<h2>Como funciona o ranking</h2><p>O app pega sua melhor série de trabalho, estima a carga máxima para 1 repetição e compara com a tabela do exercício. Em barra, flexão e paralelas, conta as repetições.</p>${RANKS.map((l, i) => `<div class="row">${badge(i)}<span>${RANK_INFO[i]}</span></div>`).reverse().join('')}<p class="sm dim">As tabelas vêm do Strength Level, com marcas registradas por quem treina e usa o site, então são mais altas que a média da população. O ajuste pelo peso corporal é uma aproximação feita a partir do supino. Exercícios sem tabela confiável ficam sem ranking. Em halteres, registre o peso de um só.</p><p class="sm dim">Não tente a carga máxima só para subir: séries de 5 a 10 repetições bem feitas já contam.</p><button data-act="close">Fechar</button>`); },
  claim(b) { const m = missionsOf(D, list(), hero()).find(m => m.id === b.dataset.id); if (!m || !m.done || m.got) return; const h = hero(), g = MISSIONS[m.k].gold; h.gold += g; h.miss = [...(h.miss || []).filter(x => x.slice(0, 10) >= addDays(today(), -21)), m.id]; saveHero(); render(); toast(`Missão cumprida: +${g} de ouro.`); },
  bestGear() { const g = bestGear(list(), hero(), today()); if (!g) return toast('Você já está com o mais forte.'); hero().gear = g; saveHero(); render(); toast('Vesti o conjunto mais forte que você pode usar.'); },
  addset(b) { const d = getDraft(), it = d.items[b.dataset.i], l = it.sets.at(-1); it.sets.push({ t: l?.t || 't', a: l?.a || '', b: l?.b || '', ok: false, ...(l?.a && hasKg(ex(it.ex).kind) ? { r: 1 } : {}) }); setDraft(d); render(); },
  rmset(b) { const it = at(b), j = it.sets.findLastIndex(s => !s.ok); if (j < 0) return toast('Todas as séries estão feitas. Desmarque o ✓ de uma para tirar.'); it.sets.splice(j, 1); setDraft(getDraft()); render(); },
  fold(b) { const it = at(b); it.open = isShut(getDraft(), it); setDraft(getDraft()); markDraft(); },
  ok(b) {
    const r = b.closest('[data-j]'), it = at(b), s = it.sets[r.dataset.j], k = ex(it.ex).kind;
    if (!s.ok && !setValid({ a: num(s.a), b: num(s.b) }, k)) { r.querySelector(k === 'run' && !num(s.a) ? '[data-f=a]' : '[data-f=b]').focus(); return toast(`Preencha ${k === 'run' ? 'km e minutos' : COLS[k][1]} primeiro.`); }
    const q = !s.ok && oddAt(getDraft(), +r.dataset.i, +r.dataset.j); if (q) return askOdd(+r.dataset.i, +r.dataset.j, q, 'ok');
    s.ok = !s.ok; s.at = s.ok ? Date.now() : 0; getDraft().cur = +r.dataset.i; if (!s.ok) it.open = false; r.classList.toggle('done', s.ok); b.setAttribute('aria-pressed', s.ok); setDraft(getDraft());
    // Primeira vez no exercício: o peso feito já preenche as próximas séries vazias do mesmo tipo
    if (s.ok && s.a && k === 'load') { it.sets.forEach((x, j) => { if (j > r.dataset.j && !x.ok && !x.a && x.t === s.t) { x.a = s.a; x.r = 1; const f = $(`#a${r.dataset.i}-${j}`); f.value = s.a; f.classList.add('old'); } }); setDraft(getDraft()); }
    markDraft();
    if (isShut(getDraft(), it)) { const nx = $('.setrow.next'), q = nx?.getBoundingClientRect(); if (q && (q.top < 90 || q.bottom > innerHeight - 170)) nx.closest('.exs').scrollIntoView({ block: 'start' }); }
    const sec = getRest(it.ex, s.t, it);
    if (s.ok && !getDraft().id && sec && (k !== 'run' && k !== 'min' || hero().rests?.[it.ex])) { setRest(Date.now() + sec * 1000); audio(); }
  },
  finish(b) {
    const d = getDraft();
    for (const [i, it] of d.items.entries()) for (const [j, s] of it.sets.entries()) if (s.ok && setValid(setNums(s), ex(it.ex).kind)) { const q = oddAt(d, i, j); if (q) return askOdd(i, j, q, 'fin'); }
    if (d.auto && !d.dated) d.date = today();
    const items = d.items.map(i => ({ ex: i.ex, sets: i.sets.filter(s => s.ok).map(s => ({ t: s.t, a: num(s.a), b: num(s.b) })).filter(s => setValid(s, ex(i.ex).kind)) })).filter(i => i.sets.length);
    if (!items.length) return toast('Marque ✓ em pelo menos uma série.');
    const left = d.items.reduce((n, i) => n + i.sets.filter(s => !s.ok && num(s.b)).length, 0);
    if (left && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Terminar assim mesmo'; $('#fmsg').textContent = `${plural(left, 'série sem ✓ fica', 'séries sem ✓ ficam')} de fora.`; return; }
    const old = D, w = { id: d.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: d.date, items, note: (d.note || '').trim() };
    const was = d.id && list().find(x => x.id === d.id);
    if (was) for (const k of ['plan', 'planN', 'full', 'rest', 'dur', 'skips']) { if (was[k]) w[k] = was[k]; }
    if (!d.id) {
      const t = d.items.flatMap(i => i.sets.map(s => s.ok && s.at)).filter(Boolean), dur = Math.round((Math.max(...t) - Math.min(...t)) / 60000), rs = pace(d);
      if (rs) w.rest = rs; if (d.skips) w.skips = d.skips; if (dur >= 5 && dur < 300) w.dur = dur;
      if (d.plan) { const p = hero().plans.find(p => p.id === d.plan); w.plan = d.plan; w.planN = d.planN; w.full = !!p && p.items.length > 0 && p.items.every(i => (items.find(x => x.ex === i.ex)?.sets.filter(isWork).length || 0) >= i.sets); }
    }
    if (demo) demo.workouts = [...demo.workouts.filter(x => x.id !== w.id), { ...w, u: Date.now() }]; else Store.saveWorkout(w);
    const paid = d.id ? 0 : payTrain(hero(), w.date); if (paid) saveHero();
    setDraft(null); stopRest(); render(); scrollTo(0, 0); awake();
    if (!window.claude?.use) try { navigator.storage?.persist?.().catch(() => {}); } catch {} // pede ao navegador para não limpar os dados sozinho
    if (d.id) return toast('Treino atualizado.');
    const ups = w.items.map(i => [i.ex, rankOf(i.ex, old.ex[i.ex]?.best, hero())?.r, rankFor(i.ex)?.r]).filter(([i, a, b], n, L) => b !== undefined && (a === undefined || b > a) && L.findIndex(x => x[0] === i) === n);
    const mu = Object.keys(MUSCLES).filter(m => D.mpts[m] - old.mpts[m] >= .1).sort((a, b) => D.mpts[b] - old.mpts[b] - D.mpts[a] + old.mpts[a]), st4 = Object.keys(ATTRS).filter(k => D.pts[k] - old.pts[k] >= .05), cl = Object.keys(CLASSES).filter(c => D.can[c] && !old.can[c]), sk = D.points - old.points, ms = Object.keys(D.mast).filter(i => D.mast[i] > (old.mast[i] || 0)), st = D.states.filter(s => { const o = old.states.find(x => x.k === s.k); return !o || s.left > o.left || s.v > o.v; }), pr = D.prs.filter(p => p.date === w.date && !old.prs.some(o => o.date === p.date && o.ex === p.ex)), feats = D.owned.filter(i => !old.owned.includes(i));
    open(`<h1>${D.level > old.level ? `Nível ${D.level}!` : 'Treino registrado'}</h1><canvas data-hero class="spr" style="margin:auto"></canvas>
      <div class="stats"><div><b>+${nf(D.xp - old.xp)}</b><span>experiência</span></div><div><b>${kgText(workVol(w, hero()))}</b><span>volume</span></div><div><b>${pr.length}</b><span>${pr.length === 1 ? 'recorde' : 'recordes'}</span></div></div>
      <p class="row"><b class="grow">Ouro</b><span>${paid ? `<b class="pos">+${paid}</b>` : 'já recebido neste dia'}</span></p>
      ${st4.length ? `<h2>Status</h2><div class="stack" style="gap:10px">${st4.map(k => { const l = D.base[k], a = pointsFor(l); return `<div class="row">${icon(k, 0, 28)}<div class="grow"><div class="row sp sm"><b>${ATTRS[k].n}</b><span>${l > old.base[k] ? `${old.base[k]} para <b class="pos">${l}</b>` : l}, +${nf(D.pts[k] - old.pts[k])} ${D.pts[k] - old.pts[k] === 1 ? 'ponto' : 'pontos'}</span></div><div class="bar thin"><i style="width:${Math.min(100, (D.pts[k] - a) / (pointsFor(l + 1) - a) * 100)}%;background:${ATTR_COLOR[k]}"></i></div></div></div>`; }).join('')}</div><p class="sm dim">A barra mostra quanto falta para o próximo ponto de cada status.</p>` : ''}
      ${mu.length ? `<h2>Músculos</h2><div class="stack" style="gap:4px">${mu.map(m => `<div class="row sp sm"><span>${MUSCLES[m]}</span><span>${D.mlv[m] > old.mlv[m] ? `nível ${old.mlv[m]} para <b class="pos">${D.mlv[m]}</b>` : `nível ${D.mlv[m]}`}, +${nf(D.mpts[m] - old.mpts[m])}</span></div>`).join('')}</div>` : ''}
      ${pr.map(p => `<p>Recorde em ${esc(ex(p.ex).n)}: ${nf(p.to)} ${METRIC[ex(p.ex).kind][1]}.</p>`).join('')}${feats.map(i => `<p>Conquista: ${ITEMS[i].n}, no seu equipamento.</p>`).join('')}
      ${ups.map(([i, a, b]) => `<div class="row">${badge(b)}<span><b>${esc(ex(i).n)}</b> ${a === undefined ? 'ganhou ranking' : 'subiu para o ranking'} ${RANKS[b]}.</span></div>`).join('')}
      ${ms.map(i => `<p>${esc(ex(i).n)} evoluiu para ${MASTERY_N[D.mast[i]]}.</p>`).join('')}
      ${st.length ? `<h2>Estados ganhos</h2>${st.map(stateRow).join('')}` : ''}
      ${sk > 0 ? `<p>Você ganhou ${plural(sk, 'ponto', 'pontos')} de habilidade. Use em Herói, Habilidades.</p>` : ''}
      ${cl.length ? `<p>Classe liberada: <b>${cl.map(c => CLASSES[c].n).join(', ')}</b>.</p><button class="go" data-act="toCls">Ver classes</button><button data-act="close">Depois</button>` : '<button class="go" data-act="close">Continuar</button>'}${!w.plan && hero().plans.length < 5 ? `<button class="ghost" data-act="toPlan" data-id="${esc(w.id)}">Salvar como ficha</button>` : ''}`);
  },
  toCls() { ui.sub = 'cls'; sheet.close(); go('heroi'); },
  month(b) { const [y, m] = ui.month.split('-').map(Number); ui.month = iso(new Date(y, m - 1 + +b.dataset.n, 1)).slice(0, 7); render(); },
  name() { open(`<h2>Nome do herói</h2><label for="nm">Nome</label><input id="nm" maxlength="20" autocomplete="off" value="${esc(hero().name)}"><button class="go" data-act="saveName">Salvar</button>`); },
  saveName() { hero().name = $('#nm').value.trim(); saveHero(); sheet.close(); render(); },
  cls(b) { hero().cls = b.dataset.id; saveHero(); render(); toast(`Agora você é ${D.clsName}.`); },
  slot(b) { ui.slot = b.dataset.id; render(); },
  learn(b) { const h = hero(), s = SKILLS[b.dataset.id]; if (canLearn(D, s.id)) return; h.skills = [...D.skills, s.id]; if (s.en && D.bar.length < BAR) h.bar = [...D.bar, s.id]; saveHero(); render(); toast(`${s.n}: aprendida${h.bar.includes(s.id) ? ' e pronta para a luta' : ''}.`); },
  bar(b) { if (D.bar.length < BAR) hero().bar = [...D.bar, b.dataset.id]; saveHero(); render(); },
  unbar(b) { hero().bar = D.bar.filter(x => x !== b.dataset.id); saveHero(); render(); },
  respec() { Object.assign(hero(), { skills: [], bar: [] }); saveHero(); render(); toast('Pontos devolvidos.'); },
  miss() { ui.miss = !ui.miss; },
  equip(b) { hero().gear = wearItem(worn(), b.dataset.id, ui.slot); saveHero(); render(); },
  up(b) { upSheet(b.dataset.id); },
  upTry(b) { const id = b.dataset.id, ok = tryUp(hero(), id); if (ok === null) return; saveHero(); render(); upSheet(id, ok); sheet.querySelector('[data-act=upTry]')?.focus(); },
  takeOff(b) { hero().gear = fullGear({ ...worn(), [b.dataset.id]: '' }); saveHero(); render(); },
  equipNow(b) { hero().gear = wearItem(worn(), b.dataset.id); saveHero(); render(); b.textContent = 'Equipado'; b.disabled = true; },
  wear(b) { let g = worn(); for (const id of setPieces(b.dataset.id)) if (D.owned.includes(id) && canWear(ITEMS[id], D.reach)) g = wearItem(g, id); hero().gear = fullGear(g); saveHero(); render(); toast(`Peças de ${CLASSES[b.dataset.id].n} vestidas.`); },
  buy(b) { const i = ITEMS[b.dataset.id], h = hero(); if (h.gold < i.src.gold) return; h.gold -= i.src.gold; h.owned.push(i.id); const ok = canWear(i, D.reach); if (ok) h.gear = wearItem(worn(), i.id, ui.slot); saveHero(); render(); toast(ok ? `${i.n}: comprado e em uso.` : `${i.n}: comprado. Falta nível de músculo para usar.`); },
  stage(b) {
    const i = +b.dataset.id, s = STAGES[i], h = hero();
    if (!gateOk(D, s.r)) return toast('Esta região só abre com treino.');
    if (!stageOpen(h, i)) return toast(`Vença ${STAGES[prevStage(i)].n} primeiro.`);
    const p = chanceOf(i), it = ITEMS[s.drop];
    open(`<div class="row"><canvas data-foe="${i}" class="spr foe1"></canvas><div class="grow"><h1>${s.n}</h1><p>${nf(s.hp)} de vida, ${s.atk} de ataque</p>${s.def ? `<p>${s.def} de defesa, ${s.dodge}% de esquiva</p><p class="sm dim">A defesa segura ${Math.round(armorCut(s.def) * 100)}% do seu dano.</p>` : ''}${bossName(s) ? `<p class="sm">${bossName(s)}${s.tag ? ',' : ''} ${REGIONS[s.r].n}</p>` : ''}</div></div>
      <div><div class="row sp sm"><span>Sua chance de vencer</span><span>${chanceWord(p)}, ${Math.round(p * 100)}%</span></div><div class="bar"><i style="width:${p * 100}%;background:${p > .4 ? 'var(--gain)' : 'var(--hot)'}"></i></div></div>
      ${p < .4 ? '<p class="sm dim">Treine para subir status, aprenda habilidades ou troque classe e equipamento.</p>' : ''}
      ${D.states.length ? `<p class="sm">Estados ajudando: ${D.states.map(s => STATES[s.k].n).join(', ')}.</p>` : ''}
      ${!stageWon(h, i) && trophyOf(i) ? `<p><b>Conquista: ${trophyOf(i).n}</b><br><span class="sm pos">+${trophyOf(i).v} em todos os status na primeira vitória</span></p>` : ''}
      ${!stageWon(h, i) ? `<div class="item">${itemPic(it)}<div><b>${it.n}</b><div class="sm">${itemText(it)}</div>${reqText(it)}</div><span class="sm dim">Prêmio</span></div>` : `<p class="sm">Já vencido. ${setLeft(h, i) ? `Lutar de novo não dá ouro, mas tem ${REDROP}% de chance de dar uma peça de set.` : 'Você já tem todas as peças de set que ele dá, então lutar de novo não rende prêmio.'}</p>`}
      ${stageSets(s.loot ?? i).map(c => { const P = setPieces(c); return `<div><p class="sm">Set ${CLASSES[c].n}: ${P.filter(x => D.owned.includes(x)).length} de 5 peças.</p><div class="setrow5">${P.map(x => `<span class="${D.owned.includes(x) ? 'on' : ''}" title="${ITEMS[x].n}">${itemPic(ITEMS[x])}</span>`).join('')}</div></div>`; }).join('')}
      ${(g => g.length ? `<div><p class="sm">Também vem na primeira vitória:</p>${g.map(x => `<div class="item">${itemPic(ITEMS[x])}<div><b>${ITEMS[x].n}</b><div class="sm">${itemText(ITEMS[x])}</div></div>${D.owned.includes(x) ? '<span class="sm dim">Já é seu</span>' : ''}</div>`).join('')}</div>` : '')(stageWon(h, i) ? [] : stageExtras(i))}
      ${!stageWon(h, i) && setLeft(h, i) ? `<p class="sm">A primeira vitória também dá uma peça de set ${bossName(s) ? 'desta região' : 'deste monstro'}.</p>` : ''}
      <button class="go" data-act="fight" data-id="${i}" >Lutar</button><button data-act="close">Voltar</button>`);
  },
  fight(b) { calc(); sheet.close(); battle = newBattle(D, +b.dataset.id); playing = false; drawFight(); },
  b(b) { turn(b.dataset.id); },
  flee() { battle = null; playing = false; $('#fight').hidden = true; render(); },
  demoOn() { hideRest(); demo = { ...demoData(), draft: null }; demo.hero = cleanHero(demo.hero); go('treino'); },
  demoOff() { demo = null; ui.ex = ''; battle = null; $('#fight').hidden = true; hideRest(); go('treino'); resumeRest(); },
  more() { if (rest) setRest(rest + 30000); }, skip() { // só vale quando ainda faltavam 10 s ou mais
    const d = getDraft(), ok = d && !d.id && rest - Date.now() >= 10000; stopRest(); if (!ok) return;
    d.skips = (d.skips || 0) + 1; setDraft(d); toast(d.skips <= SKIP_MAX ? `Descanso pulado: mais Energia (${d.skips} de ${SKIP_MAX} hoje).` : `Descanso pulado. Só os ${SKIP_MAX} primeiros do dia dão Energia.`);
  },
};

// ---------- Descanso entre séries ----------
// O fim do descanso fica no rascunho, para sobreviver a recarregar a página
let rt;
function hideRest() { rest = null; clearTimeout(rt); $('#rest').hidden = true; }
function stopRest() { hideRest(); const d = getDraft(); if (d?.rest) { delete d.rest; setDraft(d); } }
function setRest(t) { rest = t; const d = getDraft(); if (d) { d.rest = t; setDraft(d); } tick(); }
function resumeRest() {
  const t = getDraft()?.rest, left = t - Date.now(); if (!t) return;
  if (left > 0 && left < 36e5) { rest = t; tick(); } else { stopRest(); if (left > -6e5 && left <= 0) toast('Descanso acabou. Próxima série!'); }
}
// Som do fim do descanso. O navegador só libera som depois de um toque na página
let ac;
function audio() { if (hero().som === false) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch {} }
function beep() {
  if (hero().som === false || ac?.state !== 'running') return;
  [[0, 880], [.18, 880], [.36, 1175]].forEach(([t, f], i) => { const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t, l = i === 2 ? .35 : .12; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.35, a + .01); g.gain.exponentialRampToValueAtTime(.001, a + l); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + l + .02); });
}
// Tela acesa durante o treino, até 15 minutos sem tocar no app
let lock = null, asking = false, lockT;
const unlock = () => { clearTimeout(lockT); lock?.release().catch(() => {}); lock = null; };
async function awake() {
  const d = getDraft(), want = () => { const d = getDraft(); return d && !d.id && hero().tela !== false && document.visibilityState === 'visible'; };
  if (!navigator.wakeLock) return; if (!want()) return unlock();
  clearTimeout(lockT); lockT = setTimeout(unlock, 9e5); if (asking || lock && !lock.released) return;
  asking = true; try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } asking = false;
  if (!want()) unlock();
}
function tick() {
  clearTimeout(rt); if (!rest) return;
  const s = Math.ceil((rest - Date.now()) / 1000), el = $('#rest');
  if (s <= 0) { stopRest(); toast('Descanso acabou. Próxima série!'); if (s > -5) { beep(); try { navigator.vibrate?.([200, 100, 200]); } catch {} } return; }
  if (el.hidden || !el.innerHTML) { el.innerHTML = '<b id="rs"></b><span id="rn"></span><button data-act="more">+30 s</button><button data-act="skip">Pular</button>'; el.hidden = false; }
  $('#rs').textContent = clock(s);
  const d = getDraft(), nx = d && nextSet(d), q = nx && d.items[nx.i].sets[nx.j], k = nx && ex(d.items[nx.i].ex).kind;
  $('#rn').innerHTML = q && num(q.b) ? `Próxima<br>${setText({ t: '', a: num(q.a), b: num(q.b) }, k)}` : 'Descanso';
  rt = setTimeout(tick, 250);
}

// ---------- Desenho e eventos ----------
const mini = {}, heat = e => ({ ...Object.fromEntries(e.s.map(m => [m, '#ffc94d'])), ...Object.fromEntries(e.p.map(m => [m, '#ff6b4a'])) });
function paint() {
  $$('canvas[data-hero]').forEach(c => drawHero(c, bodyPhase(D), D.gear, c.dataset.cut && [14, 0, 96, 134]));
  $$('canvas[data-cls]').forEach(c => drawClass(c, c.dataset.cls));
  $$('canvas[data-item]').forEach(c => drawItem(c, c.dataset.item));
  $$('canvas[data-stage]').forEach(c => drawStage(c, +c.dataset.stage));
  $$('canvas[data-exb]').forEach(c => { const e = ex(c.dataset.exb); drawBody(c, heat(e)); });
  $$('canvas[data-ex]').forEach(c => { const e = ex(c.dataset.ex), key = e.p + '|' + e.s; const src = mini[key] ||= (() => { const m = document.createElement('canvas'); drawBody(m, heat(e), e.p.length && e.p.filter(x => BACK_SIDE.includes(x)).length > e.p.length / 2 - .1 && !(e.p[0] && !BACK_SIDE.includes(e.p[0])) ? 'back' : 'front'); return m; })(); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); });
  $$('canvas[data-week]').forEach(c => drawBody(c, Object.fromEntries(Object.entries(D.week).filter(x => x[1]).map(([k, v]) => [k, v < 6 ? '#a85a5a' : v < 12 ? '#dc6450' : '#ff7a50']))));
  $$('canvas[data-foe]').forEach(c => drawMonster(c, +c.dataset.foe));
  $$('canvas[data-scene]').forEach(c => { if (c.clientWidth) drawScene(c, c.dataset.scene); });
}
function render() {
  calc(); $('#demo').hidden = !demo;
  const y = scrollY; $('#view').innerHTML = VIEW[tab](); scrollTo(0, y);
  const dots = { treino: missionsOf(D, list(), hero()).some(m => m.done && !m.got), heroi: canSpend(), aventura: list().length > 0 && STAGES.some((s, i) => gateOk(D, s.r) && stageOpen(hero(), i) && !stageWon(hero(), i)) };
  $('#tabs').innerHTML = TABS.map(([k, l, i]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${icon(i, k === tab ? 0 || (ATTR_COLOR[i] || '#fff1e4') : '#c99aa2', 24)}${l}${dots[k] ? '<i class="dot"></i>' : ''}</a>`).join('');
  paint(); drawChart();
}
let askT;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  if (b.dataset.ask && !b.dataset.armed) { const old = b.textContent; b.dataset.armed = 1; b.textContent = b.dataset.ask; b.classList.add('warn'); clearTimeout(askT); askT = setTimeout(() => { delete b.dataset.armed; b.textContent = old; b.classList.remove('warn'); }, 3500); return; }
  ACT[b.dataset.act](b); awake();
});
addEventListener('pointerdown', () => { if (rest) audio(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; Store.other(); tick(); awake(); });
let installEvt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; }); addEventListener('appinstalled', () => { installEvt = null; });
// Tocar fora fecha a janela
sheet.addEventListener('click', e => { if (e.target !== sheet) return; const r = sheet.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) sheet.close(); });
document.addEventListener('input', e => {
  const t = e.target, d = getDraft();
  if (t.id === 'q') { $('#hits').innerHTML = pickList(t.value); paint(); }
  if (t.dataset.f) { const r = t.closest('[data-j]'); d.items[r.dataset.i].sets[r.dataset.j][t.dataset.f] = t.value || t.dataset.prev || ''; if (t.dataset.f === 't') r.dataset.t = t.value;
    if ('kg' in t.dataset) { const s = d.items[r.dataset.i].sets[r.dataset.j]; if (t.value) delete s.r; else if (t.dataset.was) s.r = 1; t.classList.toggle('old', !!s.r); }
    setDraft(d); awake(); }
  if (t.id === 'wnote') { d.note = t.value; setDraft(d); }
});
// Tocar no peso limpa o campo para digitar outro. Sair sem digitar devolve o peso que estava lá
document.addEventListener('focusin', e => { const t = e.target; if (!t.dataset || !('kg' in t.dataset) || !t.value) return; t.dataset.prev = t.value; t.dataset.was = t.classList.contains('old') ? 1 : ''; t.value = ''; });
document.addEventListener('focusout', e => { const t = e.target; if (!t.dataset || !('kg' in t.dataset)) return; if (!t.value && t.dataset.prev) t.value = t.dataset.prev; delete t.dataset.prev; delete t.dataset.was; });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'wdate') { const d = getDraft(); if (t.value && t.value >= FIRST_DAY && t.value <= today()) { d.date = t.value; d.dated = true; setDraft(d); } else t.value = d.date; }
  if (t.id === 'goal') { hero().goal = +t.value; saveHero(); render(); }
  if (t.id === 'csom') { hero().som = t.checked; saveHero(); audio(); if (t.checked) setTimeout(beep, 80); }
  if (t.id === 'ctela') { hero().tela = t.checked; saveHero(); awake(); }
  if (t.id === 'dfile' && t.files[0]) { const f = t.files[0]; t.value = ''; f.size > 2e7 ? toast('Esse arquivo é grande demais para ser uma exportação.') : f.text().then(dataLoad, () => toast('Não consegui ler esse arquivo.')); }
  if (t.id === 'exsel') { ui.ex = t.value; render(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nm') ACT.saveName(); if (e.key === 'Enter' && e.target.id === 'pn') ACT.savePlan(); if (e.key === 'Enter' && /^r[ta]$/.test(e.target.id)) $('#sheet .go')?.click(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1).replace('arvore', 'fichas'); if (VIEW[h] && h !== tab) { tab = h; render(); scrollTo(0, 0); } });
let rz, lastW = innerWidth; addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(() => { paint(); drawChart(); }, 120); });

Store.onchange = full => { if (demo) return; if (full && !battle && !getDraft() && !sheet.open) render(); else { calc(); const s = $('#sync'); if (s) s.textContent = syncText(); } };
Store.onfull = () => { if (!Store.col) toast('Este navegador não está guardando seus dados. Exporte uma cópia.'); };
Store.onother = dr => { if (demo) return; if (dr) { hideRest(); if (sheet.open) sheet.close(); } if (battle || sheet.open) return calc(); render(); if (dr) resumeRest(); };
addEventListener('storage', e => { if (e.key === 'rpgt:' + Store.uid && e.newValue) Store.other(); });
function boot(s = {}) {
  Store.load();
  if (s.draft && !Store.draft && !s.demo) Store.draft = s.draft;
  if (s.demo?.hero?.plans) demo = s.demo; if (s.ui) ui = { ...ui, ...s.ui };
  tab = VIEW[location.hash.slice(1)] ? location.hash.slice(1) : s.tab || 'treino';
  render(); if (s.battle && !s.battle.over) { battle = s.battle; drawFight(); }
  if (s.rest > Date.now()) { rest = s.rest; tick(); } else resumeRest();
  awake();
  Store.connect();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ demo, tab, ui, battle, rest, draft: Store.draft }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
