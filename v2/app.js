/* Jarvis — панель, макет v2. Ванильный JS, без библиотек и внешних запросов. */
(() => {
  'use strict';

  const NOW = '2026-12-23T09:12';
  const TODAY = '2026-12-23';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const parts = iso => { const [d, t0] = String(iso).split('T'); const [Y, M, D] = d.split('-').map(Number); const [h, mi] = (t0 || '00:00').split(':').map(Number); return { Y, M, D, h, mi }; };
  const fmtHM = iso => { const p = parts(iso); return pad(p.h) + ':' + pad(p.mi); };
  const fmtDM = iso => { const p = parts(iso); return pad(p.D) + '.' + pad(p.M); };
  const fmtDT = iso => { const p = parts(iso); return pad(p.D) + '.' + pad(p.M) + ', ' + pad(p.h) + ':' + pad(p.mi); };
  const fmtWhen = iso => iso.startsWith(TODAY) ? fmtHM(iso) : fmtDM(iso) + ' · ' + fmtHM(iso);
  const fmtDayMon = iso => { const p = parts(iso); return pad(p.D) + '.' + pad(p.M) + '.' + p.Y; };
  const nnum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const usd = (x, d) => Number(x).toFixed(d == null ? 4 : d).replace('.', ',');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Данные макета ---------------- */
  const PROJECTS = [
    { id: 1, name: 'Личный бренд' },
    { id: 2, name: 'Контент-завод' },
    { id: 3, name: 'Цифровые продукты' },
  ];

  let TASKS = [
    { id: 101, p: 1, title: 'Проверить отчёт по подпискам', due: '2026-12-22T18:00', status: 'open', remind: 'sent' },
    { id: 102, p: 1, title: 'Собрать примеры работ для лендинга', due: '2026-12-23T13:00', status: 'open', remind: 'planned' },
    { id: 103, p: 1, title: 'Ответить редактору про колонку', due: '2026-12-23T18:00', status: 'open', remind: 'planned' },
    { id: 104, p: 1, title: 'Выбрать домен для лендинга', due: '2026-12-23T20:00', status: 'open', remind: 'none' },
    { id: 105, p: 1, title: 'Скинуть структуру статьи', due: '2026-12-22T16:00', status: 'closed', closedAt: '2026-12-22T16:10' },
    { id: 201, p: 2, title: 'Согласовать рубрики на январь', due: '2026-12-23T12:00', status: 'open', remind: 'planned' },
    { id: 202, p: 2, title: 'Набросать пять тем для роликов', due: '2026-12-23T19:00', status: 'open', remind: 'none' },
  ];

  let FACTS = [
    { id: 1, p: 1, text: 'Лендинг делаем на своём домене, примеры — только своей работой.', date: '2026-12-21', src: 'm5', short: 'Лендинг: свой домен', rel: [102, 104] },
    { id: 2, p: 1, text: 'Созвон с редактором — по средам в 14:00.', date: '2026-12-05', src: 'm3', short: 'Созвон: среда 14:00', rel: [103] },
    { id: 3, p: 1, text: 'Стиль текстов: без канцелярита, короткие абзацы.', date: '2026-11-28', src: 'm1', short: 'Стиль текстов', rel: [] },
    { id: 4, p: 1, text: 'Цены на консультации поднимаем с января.', date: '2026-12-22', src: 'm11', short: 'Цены с января', rel: [] },
    { id: 5, p: 2, text: 'Ролики выходят по вторникам и пятницам.', date: '2026-12-10', src: 'm201', short: 'Ролики: вт и пт', rel: [] },
  ];

  let MESSAGES = [
    { id: 'm1', p: 1, role: 'user', ts: '2026-11-28T11:20', text: 'Запомни: в текстах — без канцелярита, короткие абзацы.' },
    { id: 'm2', p: 1, role: 'assistant', ts: '2026-11-28T11:20', text: 'Записал: стиль текстов — без канцелярита, короткие абзацы.', tools: [{ name: 'notes.save', brief: 'стиль текстов', ok: true }], cost: 0.0008, latency: 498 },
    { id: 'm3', p: 1, role: 'user', ts: '2026-12-05T10:02', text: 'Созвон с редактором по средам в 14:00. Запиши.' },
    { id: 'm4', p: 1, role: 'assistant', ts: '2026-12-05T10:02', text: 'Записал: созвон с редактором — по средам в 14:00.', tools: [{ name: 'notes.save', brief: 'созвон с редактором', ok: true }], cost: 0.0009, latency: 520 },
    { id: 'm5', p: 1, role: 'user', ts: '2026-12-21T12:05', text: 'Запомни: лендинг делаем на своём домене, примеры — только своей работой.' },
    { id: 'm6', p: 1, role: 'assistant', ts: '2026-12-21T12:05', text: 'Записал в память проекта и в заметку по лендингу.', tools: [{ name: 'notes.save', brief: 'лендинг: свой домен', ok: true }, { name: 'files.write', brief: 'notes/лендинг.md', ok: true }], cost: 0.0011, latency: 690 },
    { id: 'm7', p: 1, role: 'user', ts: '2026-12-21T12:07', text: 'Поставь задачу проверить отчёт по подпискам до завтра, 18:00.' },
    { id: 'm8', p: 1, role: 'assistant', ts: '2026-12-21T12:07', text: 'Поставил: «Проверить отчёт по подпискам», срок — 22 декабря, 18:00. Напоминание за час.', tools: [{ name: 'tasks.create', brief: 'проверить отчёт по подпискам', ok: true }], cost: 0.0011, latency: 705, task: 101 },
    { id: 'm9', p: 1, role: 'user', ts: '2026-12-22T09:40', text: 'Что у меня просрочено?' },
    { id: 'm10', p: 1, role: 'assistant', ts: '2026-12-22T09:40', text: 'Просрочена одна: «Проверить отчёт по подпискам» — срок вчера, 22 декабря, 18:00. Остальные идут по сроку.', tools: [{ name: 'tasks.list', brief: 'открытые', ok: true }], cost: 0.0009, latency: 512 },
    { id: 'm11', p: 1, role: 'user', ts: '2026-12-22T14:20', text: 'Запиши: цены на консультации поднимаем с января.', voice: '0:14' },
    { id: 'm12', p: 1, role: 'assistant', ts: '2026-12-22T14:20', text: 'Записал: цены на консультации повышаем с января.', tools: [{ name: 'notes.save', brief: 'цены с января', ok: true }], cost: 0.0012, latency: 980 },
    { id: 'm13', p: 1, role: 'user', ts: '2026-12-22T18:05', text: 'Напомни, что мы решили по лендингу' },
    { id: 'm14', p: 1, role: 'assistant', ts: '2026-12-22T18:05', text: 'Лендинг делаем на своём домене, примеры — только своей работой. Записано 21 декабря.', tools: [{ name: 'notes.search', brief: '«лендинг» · 1 факт', ok: true }], cost: 0.0011, latency: 640, facts: [1] },
    { id: 'm15', p: 1, role: 'user', ts: '2026-12-23T09:12', text: 'Что на сегодня?' },
    { id: 'm16', p: 1, role: 'assistant', ts: '2026-12-23T09:12', text: 'На сегодня три задачи: примеры работ — в 13:00, ответ редактору — в 18:00, домен — в 20:00. Плюс висит вчерашняя «Проверить отчёт по подпискам».', tools: [{ name: 'tasks.list', brief: 'на сегодня · 4', ok: true }], cost: 0.0014, latency: 842 },
    { id: 'm201', p: 2, role: 'user', ts: '2026-12-10T10:00', text: 'Ролики выходят по вторникам и пятницам — запомни.' },
    { id: 'm202', p: 2, role: 'assistant', ts: '2026-12-10T10:00', text: 'Записал: ролики выходят по вторникам и пятницам.', tools: [{ name: 'notes.save', brief: 'график роликов', ok: true }], cost: 0.0009, latency: 530 },
  ];

  const FILES = [
    { id: 'file1', p: 1, name: 'notes/лендинг.md', from: 'm6', ts: '2026-12-21' },
  ];

  const RUNS = [
    { ts: '2026-12-23T09:12', p: 1, kind: 'chat', model: 'демо', tin: 7940, tout: 680, cost: 0.0214, ms: 842, steps: 1, tools: 'tasks.list', status: 'ok', err: '' },
    { ts: '2026-12-23T09:00', p: 1, kind: 'report', model: 'демо', tin: 6920, tout: 1120, cost: 0.0246, ms: 1240, steps: 1, tools: 'report.build', status: 'ok', err: '' },
    { ts: '2026-12-23T08:57', p: 1, kind: 'chat', model: 'демо', tin: 3600, tout: 250, cost: 0.0157, ms: 1090, steps: 2, tools: 'notes.search', status: 'ok', err: '' },
    { ts: '2026-12-22T18:05', p: 1, kind: 'chat', model: 'демо', tin: 2140, tout: 310, cost: 0.0102, ms: 640, steps: 3, tools: 'notes.search', status: 'ok', err: '' },
    { ts: '2026-12-22T14:20', p: 1, kind: 'voice', model: 'whisper + демо', tin: 1660, tout: 220, cost: 0.0084, ms: 1980, steps: 2, tools: 'notes.save', status: 'ok', err: '' },
    { ts: '2026-12-22T09:40', p: 1, kind: 'chat', model: 'демо', tin: 1420, tout: 260, cost: 0.0071, ms: 512, steps: 2, tools: 'tasks.list', status: 'ok', err: '' },
    { ts: '2026-12-21T12:07', p: 1, kind: 'chat', model: 'демо', tin: 2020, tout: 340, cost: 0.0096, ms: 705, steps: 3, tools: 'tasks.create', status: 'ok', err: '' },
    { ts: '2026-12-19T08:31', p: 1, kind: 'telegram', model: 'демо', tin: 900, tout: 0, cost: 0, ms: 30000, steps: 0, tools: '', status: 'error', err: 'Модель не ответила за 30 с' },
  ];

  const REPORT = {
    1: {
      meta: '23.12.2026, 09:00 · отправлен в Telegram · 2 240 токенов · 0,0048 $',
      sections: [
        { key: 'done', n: '01', name: 'Вчера закрыто', items: ['Скинуть структуру статьи — закрыта в 16:10'] },
        { key: '', n: '02', name: 'Сегодня по сроку', items: ['Собрать примеры работ для лендинга — 13:00', 'Ответить редактору про колонку — 18:00', 'Выбрать домен для лендинга — 20:00'] },
        { key: 'late', n: '03', name: 'Просрочено', items: ['Проверить отчёт по подпискам — срок 22.12, 18:00, просрочено на 15 часов'] },
        { key: 'decide', n: '04', name: 'Ждёт решения', items: ['Когда называть новые цены на консультации: с января или после праздников'] },
      ],
      money: '0,0617 $ за сегодня (3 запроса) · 1,24 $ за 7 дней · лимит 0,50 $/день, осталось 0,44 $',
    },
    2: {
      meta: '23.12.2026, 09:00 · отправлен в Telegram · 1 120 токенов · 0,0021 $',
      sections: [
        { key: '', n: '01', name: 'Сегодня по сроку', items: ['Согласовать рубрики на январь — 12:00', 'Набросать пять тем для роликов — 19:00'] },
        { key: '', n: '02', name: 'Расход', items: ['0,0021 $ за сегодня · лимит 0,50 $/день'] },
      ],
      money: '',
    },
    3: null,
  };

  const USAGE = {
    1: { today: 0.0617, limit: 0.5, week: 1.24, req: 3, tokens: 20510, latency: '1,1 с', series: [0.19, 0.31, 0.10, 0.22, 0.15, 0.13, 0.1234] },
    2: { today: 0.0042, limit: 0.5, week: 0.18, req: 2, tokens: 3100, latency: 0.7, series: [0.01, 0.02, 0.0, 0.01, 0.02, 0.01, 0.0084] },
    3: { today: 0, limit: 0.5, week: 0, req: 0, tokens: 0, latency: '—', series: [0, 0, 0, 0, 0, 0, 0] },
  };

  const state = { project: 1, view: 'chat', taskFilter: 'open' };

  /* ---------------- Тост ---------------- */
  let toastT = 0, toastH = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastT); clearTimeout(toastH);
    t.classList.add('is-on');
    toastT = setTimeout(() => { t.classList.remove('is-on'); toastH = setTimeout(() => { t.hidden = true; }, 260); }, 2600);
  }

  /* ---------------- Часы и шапка ---------------- */
  const proj = id => PROJECTS.find(p => p.id === id);
  const openTasks = pid => TASKS.filter(t => t.p === pid && t.status === 'open');
  const isLate = t => t.status === 'open' && t.due < NOW;

  function renderProjects() {
    $('#projectList').innerHTML = PROJECTS.map(p => {
      const open = openTasks(p.id).length;
      const late = openTasks(p.id).filter(isLate).length;
      return `<li><button class="proj" type="button" data-p="${p.id}" aria-current="${p.id === state.project}">
        <span class="proj__name">${esc(p.name)}</span>
        <span class="proj__count" title="открытых задач">${open}</span>
        ${late ? `<span class="proj__late">${late === 1 ? '1 просрочена' : late + ' просрочено'}</span>` : ''}
      </button></li>`;
    }).join('');
    $('#projectName').textContent = proj(state.project).name;
  }

  /* ---------------- Вкладки ---------------- */
  const VIEWS = {
    chat: ['viewChat', 'tabChat'],
    tasks: ['viewTasks', 'tabTasks'],
    journal: ['viewJournal', 'tabJournal'],
    report: ['viewReport', 'tabReport'],
    memory: ['viewMemory', 'tabMemory'],
  };

  function moveIndicator() {
    const tab = $('#tabs .tab[aria-selected="true"]');
    const ind = $('#tabInd');
    if (!tab || !ind) return;
    const w = Math.max(18, tab.offsetWidth - 28);
    ind.style.transform = `translateX(${tab.offsetLeft + 14}px) scaleX(${(w / 100).toFixed(3)})`;
  }

  function showView(name) {
    if (!VIEWS[name]) name = 'chat';
    state.view = name;
    Object.entries(VIEWS).forEach(([key, [vid, tid]]) => {
      const v = $('#' + vid), t = $('#' + tid);
      const on = key === name;
      v.hidden = !on;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && !reduceMotion) { v.classList.remove('is-entering'); void v.offsetWidth; v.classList.add('is-entering'); }
    });
    document.body.dataset.view = name;
    closePanels(false);
    document.body.classList.toggle('no-side', name === 'memory');
    try { history.replaceState(null, '', '#' + name); } catch (e) {}
    moveIndicator();
    if (name === 'memory') memoryShown();
    if (name === 'chat') scrollThread();
  }

  $$('#tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => showView(tab.id.replace('tab', '').toLowerCase()));
    tab.addEventListener('keydown', e => {
      const tabs = $$('#tabs .tab');
      const i = tabs.indexOf(tab);
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j >= 0) { e.preventDefault(); tabs[j].focus(); tabs[j].click(); }
    });
  });

  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').replace('#', '');
    const scr = $('#settingsScreen');
    if (h === 'settings') { openSettings(); return; }
    hideSettingsScr();
    if (VIEWS[h] && h !== state.view) showView(h);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('#settingsScreen').hidden) { closeSettings(); return; }
      if (document.body.classList.contains('rail-open') || document.body.classList.contains('side-open')) { closePanels(true); return; }
      if ($('#nodeCard')) { clearSelection(); }
    }
  });

  /* ---------------- Чат ---------------- */
  function memQuote(fid) {
    const f = FACTS.find(x => x.id === fid);
    if (!f) return '';
    return `<blockquote class="mem"><span>Из памяти: ${esc(f.text)}</span><span class="mem__date">${fmtDayMon(f.date)}</span></blockquote>`;
  }

  function msgHtml(m, pending) {
    const mine = m.role === 'user';
    const toolHtml = (m.tools || []).map((t, i) => `<span class="tool${t.ok ? '' : ' tool--fail'}"${reduceMotion ? '' : ` style="animation-delay:${i * 45}ms"`} title="${esc(t.brief || t.name)}"><span class="tool__name">${esc(t.name)}</span>${t.brief ? `<span class="tool__brief">${esc(t.brief)}</span>` : ''}<span class="tool__state">${t.ok ? '✓' : '✗'}</span></span>`).join('');
    let meta = '';
    if (m.role === 'user' && m.voice) meta = `<span class="msg__meta">голосовое ${esc(m.voice)}</span>`;
    if (!mine && m.cost != null) meta = `<span class="msg__meta">${usd(m.cost)} $ · ${m.latency} мс</span>`;
    const foot = mine ? '' : `<div class="msg__foot">${toolHtml}${pending ? '' : `<span class="msg__actions"><button class="linkbtn" type="button" data-speak="${esc(m.id || 'tmp')}">Озвучить</button></span>`}</div>${(m.facts || []).map(memQuote).join('')}`;
    const text = pending ? `${esc(m.text)}<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>` : esc(m.text);
    return `<article class="msg ${mine ? 'msg--user' : 'msg--jarvis'}${pending ? ' msg--pending' : ''}" data-mid="${esc(m.id || '')}">
      <div class="msg__rail" aria-hidden="true"><span class="msg__dot"></span></div>
      <div class="msg__body">
        <div class="msg__head"><span class="msg__who">${mine ? 'ВЫ' : 'JARVIS'}</span><span class="msg__time">${fmtWhen(m.ts)}</span>${meta}</div>
        <p class="msg__text">${text}</p>
        ${foot}
      </div>
    </article>`;
  }

  function renderThread() {
    const list = MESSAGES.filter(m => m.p === state.project);
    const box = $('#threadInner');
    if (!list.length) {
      box.innerHTML = `<div class="empty"><span class="eyebrow">${esc(proj(state.project).name)}</span><p>Пока пусто. Напишите первое сообщение — Jarvis ответит и запомнит, что важно.</p></div>`;
      return;
    }
    box.innerHTML = list.map(m => msgHtml(m)).join('');
    scrollThread();
  }

  function scrollThread() {
    const th = $('#thread');
    if (th) th.scrollTop = th.scrollHeight;
  }

  function fakeReply(text) {
    const t = text.toLowerCase();
    if (t.includes('просроч')) return { text: 'Просрочена одна задача: «Проверить отчёт по подпискам» — срок был вчера, 22 декабря, 18:00. Остальные идут по сроку.', tools: [{ name: 'tasks.list', brief: 'открытые', ok: true }], cost: 0.0009, latency: 510 };
    if (t.includes('лендинг') || t.includes('решили') || t.includes('помн')) return { text: 'Лендинг делаем на своём домене, примеры — только своей работой. Записано 21 декабря.', tools: [{ name: 'notes.search', brief: '«лендинг» · 1 факт', ok: true }], cost: 0.0011, latency: 640, facts: [1] };
    if (t.includes('сегодня') || t.includes('задач')) return { text: 'На сегодня три задачи: примеры работ — в 13:00, ответ редактору — в 18:00, домен — в 20:00. Плюс висит вчерашняя «Проверить отчёт по подпискам».', tools: [{ name: 'tasks.list', brief: 'на сегодня · 4', ok: true }], cost: 0.0014, latency: 842 };
    return { text: 'Записал. Если нужно — поставлю напоминание или добавлю это в задачи.', tools: [{ name: 'notes.save', brief: 'в память проекта', ok: true }], cost: 0.0010, latency: 590 };
  }

  let busy = false;
  $('#chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#chatInput');
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    input.value = ''; input.style.height = 'auto';
    const ts = NOW;
    const um = { id: 'tmp-u', p: state.project, role: 'user', ts, text };
    MESSAGES.push(um);
    const box = $('#threadInner');
    if ($('.empty', box)) box.innerHTML = '';
    box.insertAdjacentHTML('beforeend', msgHtml(um));
    const pid = 'tmp-a';
    const rep = fakeReply(text);
    const am = Object.assign({ id: pid, p: state.project, role: 'assistant', ts }, rep);
    MESSAGES.push(am);
    box.insertAdjacentHTML('beforeend', msgHtml(am, true));
    scrollThread();
    const st = $('#chatStatus');
    st.className = ''; st.textContent = 'Jarvis думает…';
    setTimeout(() => {
      const el = box.querySelector(`[data-mid="${pid}"]`);
      if (el) {
        el.classList.remove('msg--pending');
        el.querySelector('.msg__text').innerHTML = esc(am.text);
        el.querySelector('.msg__body').insertAdjacentHTML('beforeend',
          `<div class="msg__foot">${(am.tools || []).map((t, i) => `<span class="tool" style="animation-delay:${i * 45}ms"><span class="tool__name">${esc(t.name)}</span><span class="tool__brief">${esc(t.brief || '')}</span><span class="tool__state">✓</span></span>`).join('')}<span class="msg__actions"><button class="linkbtn" type="button" data-speak="${pid}">Озвучить</button></span></div>${(am.facts || []).map(memQuote).join('')}`);
      }
      st.className = ''; st.textContent = '';
      busy = false;
      scrollThread();
      // запись в журнал
      RUNS.unshift({ ts, p: state.project, kind: 'chat', model: 'демо', tin: 2100, tout: 180, cost: rep.cost, ms: rep.latency, steps: (rep.tools || []).length, tools: (rep.tools || []).map(t => t.name).join(', '), status: 'ok', err: '' });
      renderJournal();
      renderUsage();
    }, 820);
  });

  $('#chatInput').addEventListener('input', e => {
    const t = e.target; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 112) + 'px';
  });
  $('#chatInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chatForm').requestSubmit(); }
  });

  // Озвучка
  let speakT = 0;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-speak]');
    if (!b) return;
    if (b.dataset.on === '1') return;
    b.dataset.on = '1';
    b.innerHTML = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr">Озвучивается</span>';
    clearTimeout(speakT);
    speakT = setTimeout(() => { b.dataset.on = ''; b.textContent = 'Озвучить'; }, 2400);
  });

  // Голос: запись, отмена, распознавание
  let recT = 0, recStart = 0, recStatus = '';
  function stopRec(apply) {
    clearInterval(recT);
    const btn = $('#micBtn');
    btn.classList.remove('is-rec'); btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Записать голосовое');
    $('#micCancel').hidden = true;
    const st = $('#chatStatus');
    if (!apply) { st.className = ''; st.textContent = 'Запись отменена.'; return; }
    st.className = ''; st.textContent = 'Распознаю…';
    setTimeout(() => {
      st.className = 'is-ok'; st.textContent = 'Распознано · 0:04. Проверьте и отправьте.';
      const inp = $('#chatInput');
      inp.value = 'Что у меня просрочено?';
      inp.focus(); inp.dispatchEvent(new Event('input'));
    }, 700);
  }
  $('#micBtn').addEventListener('click', () => {
    const btn = $('#micBtn');
    if (btn.classList.contains('is-rec')) { stopRec(true); return; }
    btn.classList.add('is-rec'); btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', 'Остановить запись');
    $('#micCancel').hidden = false;
    recStart = Date.now();
    const st = $('#chatStatus'); st.className = 'is-err';
    const paint = () => { st.textContent = 'Идёт запись… ' + '0:' + pad(Math.min(59, Math.floor((Date.now() - recStart) / 1000))); };
    paint(); recT = setInterval(paint, 500);
  });
  $('#micCancel').addEventListener('click', () => stopRec(false));

  /* ---------------- Задачи ---------------- */
  function remindLabel(t) {
    if (t.status === 'closed' || t.remind === 'none' || !t.remind) return '';
    const d = new Date(new Date(t.due).getTime() - 60 * 60000);
    const hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (t.remind === 'sent') return `<span class="task__remind is-sent">напоминал ${t.due.slice(0, 10) === TODAY ? hm : fmtDM(t.due.slice(0, 10) + 'T' + hm)}</span>`;
    if (t.due < NOW) return `<span class="task__remind is-warn">напоминание ${hm} · не доставлено</span>`;
    return `<span class="task__remind">напоминание ${hm}</span>`;
  }

  function renderTasks() {
    const pid = state.project;
    const all = TASKS.filter(t => t.p === pid);
    const open = all.filter(t => t.status === 'open').sort((a, b) => a.due < b.due ? -1 : 1);
    const closed = all.filter(t => t.status === 'closed').sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
    const late = open.filter(isLate), today = open.filter(t => !isLate(t));
    const f = state.taskFilter;
    const counts = { open: open.length, closed: closed.length, all: all.length };
    $$('#taskFilters .chip').forEach(c => { const k = c.dataset.filter; $('b', c).textContent = counts[k]; c.setAttribute('aria-pressed', String(k === f)); });
    $('#tasksCount').textContent = open.length;

    const row = (t, done) => {
      const lateCls = isLate(t) ? ' task--late' : '';
      return `<li class="task${done ? ' task--closed task--done' : ''}${lateCls}" data-id="${t.id}">
        <button class="task__tick" type="button" aria-label="${done ? 'Вернуть задачу в работу' : 'Закрыть задачу'}" title="${done ? 'Вернуть' : 'Закрыть'}">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <span class="task__title">${esc(t.title)}</span>
        <span class="task__meta">
          ${done ? `<span class="task__closed">закрыта ${fmtDT(t.closedAt || t.due)}</span>` : `<span class="${isLate(t) ? 'task__late' : ''}">срок ${fmtDT(t.due)}${isLate(t) ? ' · просрочена' : ''}</span>${remindLabel(t)}`}
        </span>
        <span class="task__acts">${done ? `<button class="linkbtn" type="button" data-act="reopen">Вернуть</button>` : `<button class="linkbtn" type="button" data-act="edit">Изменить</button>`}</span>
      </li>`;
    };

    let html = '';
    const want = k => f === 'all' || f === k;
    if (want('open')) {
      if (late.length) html += `<div class="tgroup"><div class="tgroup__t"><span class="late">Просрочено</span><span>${late.length}</span></div><ul class="tlist">${late.map(t => row(t, false)).join('')}</ul></div>`;
      html += `<div class="tgroup"><div class="tgroup__t"><span>${f === 'closed' ? 'Закрытые' : 'На сегодня и дальше'}</span><span>${today.length}</span></div>${today.length ? `<ul class="tlist">${today.map(t => row(t, false)).join('')}</ul>` : '<div class="noteline">Открытых задач на сегодня нет.</div>'}</div>`;
    }
    if (want('closed')) {
      html += `<div class="tgroup"><div class="tgroup__t"><span>Закрытые</span><span>${closed.length}</span></div>${closed.length ? `<ul class="tlist">${closed.map(t => row(t, true)).join('')}</ul>` : '<div class="noteline">Закрытых задач пока нет.</div>'}</div>`;
    }
    if (!all.length) html = '<div class="empty"><p>В этом проекте пока нет задач. Добавьте первую — или попросите Jarvis в чате.</p></div>';
    $('#taskList').innerHTML = html;
  }

  $$('#taskFilters .chip').forEach(c => c.addEventListener('click', () => { state.taskFilter = c.dataset.filter; renderTasks(); }));

  $('#taskList').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const li = btn.closest('.task');
    const id = Number(li.dataset.id);
    const t = TASKS.find(x => x.id === id);
    if (!t) return;
    if (btn.classList.contains('task__tick')) {
      if (t.status === 'open') {
        li.classList.add('is-leaving');
        setTimeout(() => { t.status = 'closed'; t.closedAt = NOW; t.remind = 'sent'; renderTasks(); renderProjects(); toast('Задача закрыта: ' + t.title); }, reduceMotion ? 0 : 180);
      } else {
        t.status = 'open'; delete t.closedAt; t.remind = t.due < NOW ? 'sent' : 'planned'; renderTasks(); renderProjects(); toast('Задача возвращена в работу.');
      }
      renderSide(); renderReport(); rebuildGraph();
    } else if (btn.dataset.act === 'reopen') {
      t.status = 'open'; delete t.closedAt; t.remind = t.due < NOW ? 'sent' : 'planned'; renderTasks(); renderProjects(); renderSide(); rebuildGraph(); toast('Задача возвращена в работу.');
    } else if (btn.dataset.act === 'edit') {
      $('#taskAddBtn').setAttribute('aria-expanded', 'true');
      $('#taskForm').hidden = false;
      $('#taskTitle').value = t.title; $('#taskDue').value = t.due;
      $('#taskSubmit').textContent = 'Сохранить'; $('#taskSubmit').dataset.id = String(t.id);
      $('#taskTitle').focus();
    }
  });

  $('#taskAddBtn').addEventListener('click', () => {
    const f = $('#taskForm');
    f.hidden = !f.hidden;
    $('#taskAddBtn').setAttribute('aria-expanded', String(!f.hidden));
    delete $('#taskSubmit').dataset.id;
    $('#taskForm').reset();
    if (!f.hidden) $('#taskTitle').focus();
  });
  $('#taskCancel').addEventListener('click', () => { $('#taskForm').hidden = true; $('#taskAddBtn').setAttribute('aria-expanded', 'false'); });
  $('#taskForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('#taskTitle').value.trim();
    const due = $('#taskDue').value;
    const note = $('#tasksNote');
    if (title.length < 3) { note.innerHTML = '<span class="is-err">Напишите, что сделать, — хотя бы три буквы.</span>'; $('#taskTitle').focus(); return; }
    const id = $('#taskSubmit').dataset.id;
    if (id) {
      const t = TASKS.find(x => x.id === Number(id));
      t.title = title; if (due) t.due = due.slice(0, 16);
      note.innerHTML = '<span class="is-ok">Задача изменена.</span>';
    } else {
      TASKS.push({ id: Date.now() % 100000 + 300, p: state.project, title, due: due ? due.slice(0, 16) : '2026-12-24T12:00', status: 'open', remind: 'planned' });
      note.innerHTML = '<span class="is-ok">Задача добавлена.</span>';
    }
    $('#taskForm').hidden = true; $('#taskAddBtn').setAttribute('aria-expanded', 'false');
    renderTasks(); renderProjects(); renderSide(); rebuildGraph();
    setTimeout(() => { note.textContent = ''; }, 2500);
  });

  /* ---------------- Журнал ---------------- */
  const KIND_RU = { chat: 'чат', voice: 'голос', report: 'отчёт', telegram: 'telegram' };
  const STATUS_RU = { ok: 'ok', error: 'ошибка', limit: 'лимит', timeout: 'таймаут' };
  const STATUS_CLS = { ok: 'st--ok', error: 'st--err', limit: 'st--limit', timeout: 'st--timeout' };

  function renderJournal() {
    const pj = $('#journalProject');
    if (pj.options.length !== PROJECTS.length) {
      pj.innerHTML = '<option value="">Все проекты</option>' + PROJECTS.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
      pj.value = String(state.project);
    }
    const fP = pj.value, fT = $('#journalType').value, fS = $('#journalStatus').value;
    const rows = RUNS.filter(r => (!fP || String(r.p) === fP) && (!fT || r.kind === fT) && (!fS || r.status === fS));
    $('#journalBody').innerHTML = rows.map(r => `<tr>
      <td data-label="Время"><span class="mono">${fmtWhen(r.ts)}</span></td>
      <td data-label="Проект">${esc(proj(r.p).name)}</td>
      <td data-label="Тип">${KIND_RU[r.kind] || r.kind}</td>
      <td data-label="Модель"><span class="mono">${esc(r.model)}</span></td>
      <td data-label="Токены" class="num">${nnum(r.tin)} / ${nnum(r.tout)}</td>
      <td data-label="Стоимость" class="num">${r.cost ? usd(r.cost) + ' $' : '—'}</td>
      <td data-label="Задержка" class="num">${r.ms >= 1000 ? (r.ms / 1000).toFixed(1).replace('.', ',') + ' с' : r.ms + ' мс'}</td>
      <td data-label="Ход">${r.steps}${r.tools ? ' · ' + esc(r.tools) : ''}</td>
      <td data-label="Статус"><span class="st ${STATUS_CLS[r.status] || ''}"><i></i>${STATUS_RU[r.status] || r.status}</span></td>
      <td data-label="Ошибка">${r.err ? `<span class="jerr">${esc(r.err)}</span>` : '<span class="mono">—</span>'}</td>
    </tr>`).join('') || '<tr><td colspan="10">По этим фильтрам записей нет.</td></tr>';

    const today = RUNS.filter(r => r.p === state.project && r.ts.startsWith(TODAY));
    const tin = today.reduce((s, r) => s + r.tin, 0), tout = today.reduce((s, r) => s + r.tout, 0);
    const cost = today.reduce((s, r) => s + r.cost, 0);
    const lat = today.filter(r => r.ms).map(r => r.ms);
    const avg = lat.length ? Math.round(lat.reduce((s, x) => s + x, 0) / lat.length) : 0;
    const fails = RUNS.filter(r => r.p === state.project && r.status !== 'ok').length;
    $('#journalReadouts').innerHTML = `
      <div class="readout"><span class="eyebrow">Запросов сегодня</span><span class="readout__v">${today.length}</span></div>
      <div class="readout"><span class="eyebrow">Токенов сегодня</span><span class="readout__v">${nnum(tin + tout)}</span></div>
      <div class="readout"><span class="eyebrow">Расход сегодня</span><span class="readout__v">${usd(cost)} <small>$</small></span></div>
      <div class="readout${fails ? ' readout--warn' : ''}"><span class="eyebrow">Сбоев в истории</span><span class="readout__v">${fails} <small>· ср. ${avg} мс</small></span></div>`;
  }
  ['journalProject', 'journalType', 'journalStatus'].forEach(id => $('#' + id).addEventListener('change', renderJournal));

  let journalDeep = false;
  $('#journalMore').addEventListener('click', () => {
    if (journalDeep) return;
    journalDeep = true;
    const kinds = ['chat', 'chat', 'voice', 'telegram', 'report'];
    for (let i = 0; i < 50; i++) {
      const d = new Date(Date.UTC(2026, 11, 15, 8, 0) - i * 3600000 * 3);
      const ds = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
      RUNS.push({ ts: ds, p: 1 + (i % 2), kind: kinds[i % 5], model: 'демо', tin: 1200 + (i * 137) % 3000, tout: 180 + (i * 53) % 400, cost: 0.002 + (i % 7) * 0.001, ms: 500 + (i * 97) % 1400, steps: 1 + (i % 3), tools: i % 3 ? 'tasks.list' : 'notes.search', status: i % 17 === 0 ? 'error' : 'ok', err: i % 17 === 0 ? 'Модель не ответила за 30 с' : '' });
    }
    renderJournal();
    $('#journalMore').hidden = true;
    $('#journalUpdated').textContent = 'обновлено 09:12 · показано 58';
    toast('Загружены записи за неделю.');
  });
  $('#journalRefresh').addEventListener('click', () => {
    const b = $('#journalRefresh'); b.disabled = true; b.textContent = 'Обновляю…';
    setTimeout(() => { b.disabled = false; b.textContent = 'Обновить'; renderJournal(); toast('Журнал обновлён.'); }, 420);
  });

  /* ---------------- Отчёт ---------------- */
  function renderReport() {
    const r = REPORT[state.project];
    if (!r) {
      $('#reportBody').innerHTML = '<div class="empty"><p>Утренний отчёт по этому проекту ещё не приходил. Он появится здесь после 09:00 по времени из настроек.</p></div>';
      return;
    }
    const html = `<div class="report__meta">${esc(r.meta)}</div>
      ${r.sections.map(s => `<section class="rsec${s.key ? ' rsec--' + s.key : ''}">
        <h3 class="rsec__t"><span class="rsec__n">${s.n}</span><span class="rsec__name">${esc(s.name)}</span></h3>
        <ul>${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}
      ${r.money ? `<section class="rsec rsec--money"><span class="eyebrow">05 / Расход</span><span class="mono" style="font-size:12px;color:var(--tx2)">${esc(r.money)}</span></section>` : ''}
      <div class="report__acts"><span class="mono" id="reportStatus" role="status" style="font-size:11.5px;color:var(--tx3)"></span></div>`;
    $('#reportBody').innerHTML = html;
  }
  $('#reportSend').addEventListener('click', () => {
    const st = $('#reportStatus');
    st.textContent = 'Отправляю в Telegram…';
    setTimeout(() => { st.textContent = 'Отправлен в Telegram в 09:14.'; toast('Отчёт отправлен в Telegram.'); }, 600);
  });
  $('#reportRefresh').addEventListener('click', () => {
    const st = $('#reportStatus'); st.textContent = 'Запрашиваю свежий отчёт…';
    setTimeout(() => { st.textContent = 'Отчёт за 23.12.2026, 09:00 — последний.'; toast('Отчёт обновлён.'); }, 500);
  });
  $('#reportTeaserOpen').addEventListener('click', () => showView('report'));
  $('#sideMemOpen').addEventListener('click', () => showView('memory'));

  /* ---------------- Правая колонка ---------------- */
  function renderSide() {
    const u = USAGE[state.project];
    const tasks = TASKS.filter(t => t.p === state.project && t.status === 'open').sort((a, b) => a.due < b.due ? -1 : 1);
    $('#todayList').innerHTML = tasks.length ? tasks.slice(0, 6).map(t => {
      const late = isLate(t);
      const time = late ? 'вчера' : (t.due.slice(0, 10) === TODAY ? fmtHM(t.due) : fmtDM(t.due));
      const meta = late ? 'просрочена · напоминание отправлено' : (t.remind === 'planned' ? `напоминание в ${pad(parts(t.due).h)}:${pad(parts(t.due).mi)}` : 'без напоминания');
      return `<li class="tl${late ? ' tl--late' : ''}"><span class="tl__time">${time}</span><span class="tl__mark" aria-hidden="true"></span><span><span class="tl__title">${esc(t.title)}</span><span class="tl__meta" style="display:block">${meta}</span></span></li>`;
    }).join('') : '<li class="tl"><span class="tl__time">—</span><span class="tl__mark" aria-hidden="true"></span><span class="tl__title" style="color:var(--tx3)">На сегодня задач нет</span></li>';

    $('#usageSum').textContent = usd(u.today);
    $('#usageLimit').innerHTML = u.limit ? (u.today >= u.limit ? '<b>лимит на сегодня исчерпан</b>' : `из ${usd(u.limit, 2)} $ в день · осталось <b>${usd(Math.max(0, u.limit - u.today), 2)} $</b>`) : 'лимит не задан';
    const ratio = u.limit ? clamp(u.today / u.limit, 0, 1) : 0;
    $('#usageFill').style.transform = `scaleX(${ratio.toFixed(4)})`;
    $('#usageMeter').classList.toggle('meter--warn', ratio >= 0.9);
    $('#weekBars').innerHTML = u.series.map((v, i) => `<div class="${i === 6 ? 'is-today' : ''}"><i style="transform:scaleY(${Math.max(0.08, v).toFixed(3)})"></i><span>${['чт', 'пт', 'сб', 'вс', 'пн', 'вт', 'ср'][i]}</span></div>`).join('');
    $('#usageLine').textContent = u.req ? `${u.req} ${u.req === 1 ? 'запрос' : 'запроса'} · ${nnum(u.tokens)} токенов · за 7 дней ${usd(u.week, 2)} $` : 'Запросов ещё не было';

    const pf = FACTS.filter(f => f.p === state.project);
    const linked = pf.filter(f => (f.rel || []).length).length;
    const mm = MESSAGES.filter(m => m.p === state.project).length;
    $('#sideFactCount').textContent = pf.length;
    $('#sideTaskLinkCount').textContent = linked;
    $('#sideMsgCount').textContent = mm;
    $('#sideMemText').textContent = pf.length ? `Последний факт: «${pf[pf.length - 1].text}»` : 'По этому проекту Jarvis пока ничего не запомнил.';
  }
  function renderUsage() { renderSide(); }

  /* ---------------- Память: граф ---------------- */
  const G = {
    pid: 1, nodes: [], edges: [], alpha: 0, raf: 0, loop: false,
    cam: { x: 0, y: 0, k: 1 }, sel: null, hover: null, search: '',
    types: { fact: true, task: true, message: true, file: true }, listMode: false,
    born: 0, tween: null, W: 0, H: 0, dpr: 1, inited: false,
  };
  const K = { amber: '#e9a13b', amber2: '#f3b96a', teal: '#5cc8bf', err: '#e5706a', ok: '#5ec28d', tx1: '#e9eff4', tx2: '#a7b3c0', tx3: '#8b97a5', msgU: '#a9b8c7', msgA: '#5f6f80' };
  const EDGE_REST = { about: 118, source: 82, created: 88, related: 92, wrote: 86 };
  const EDGE_STYLE = {
    about: { c: 'rgba(255,255,255,.10)', w: 1, dash: null },
    source: { c: 'rgba(92,200,191,.55)', w: 1.2, dash: [4, 4] },
    created: { c: 'rgba(233,161,59,.58)', w: 1.2, dash: [5, 3] },
    related: { c: 'rgba(255,255,255,.2)', w: 1, dash: null },
    wrote: { c: 'rgba(92,200,191,.42)', w: 1.1, dash: null },
  };

  function buildGraphData(pid) {
    const nodes = [], edges = [], byId = {};
    const add = n => { n.vx = 0; n.vy = 0; n.fx = 0; n.fy = 0; n.vis = true; n.pin = false; n.r = n.r || 8; nodes.push(n); byId[n.id] = n; return n; };
    const RINGS = { fact: 132, task: 132, message: 212, file: 152 };
    const pr = proj(pid);
    add({ id: 'p:' + pid, type: 'project', label: pr.name, text: pr.name, r: 24, pin: true, x: 0, y: 0, ring: 0, ang: 0 });

    const facts = FACTS.filter(f => f.p === pid);
    const tasks = TASKS.filter(t => t.p === pid);
    const msgs = MESSAGES.filter(m => m.p === pid);
    const files = FILES.filter(f => f.p === pid);
    const creator = {};
    msgs.forEach(m => { if (m.task) creator[m.task] = m.id; });

    // 1) диалоги — внешним кольцом, равномерно
    msgs.forEach((m, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(1, msgs.length);
      add({ id: m.id, type: 'message', ref: m, label: m.role === 'user' ? 'Вы: ' + m.text : 'Jarvis: ' + m.text, text: m.text, ts: m.ts, r: 5.5, ang: a, ring: RINGS.message, x: Math.cos(a) * RINGS.message, y: Math.sin(a) * RINGS.message });
    });
    const angOf = id => { const n = byId[id]; return n ? n.ang : null; };

    // 2) факты — на луче своего сообщения-источника
    facts.forEach((f, i) => {
      const src = f.src && angOf(f.src) != null ? angOf(f.src) : -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / Math.max(1, facts.length);
      add({ id: 'f:' + f.id, type: 'fact', ref: f, label: f.short, text: f.text, ts: f.date, r: 8.5, ang: src, ring: RINGS.fact, x: Math.cos(src) * RINGS.fact, y: Math.sin(src) * RINGS.fact });
    });

    // 3) задачи — у создавшего сообщения или рядом со связанным фактом
    tasks.forEach((t, i) => {
      let a = null;
      if (creator[t.id] && angOf(creator[t.id]) != null) a = angOf(creator[t.id]) + 0.1;
      if (a == null) {
        const rel = facts.find(f => (f.rel || []).includes(t.id));
        if (rel) a = angOf('f:' + rel.id) + (i % 2 ? 0.26 : -0.26);
      }
      if (a == null) a = -Math.PI / 2 + (i + 0.35) * 2 * Math.PI / Math.max(1, tasks.length);
      add({ id: 't:' + t.id, type: 'task', ref: t, label: t.title, text: t.title, ts: t.due, r: 7.5, ang: a, ring: RINGS.task, x: Math.cos(a) * RINGS.task, y: Math.sin(a) * RINGS.task });
    });

    // 4) файлы — рядом с сообщением, которое в них писало
    files.forEach((f, i) => {
      const a = angOf(f.from) != null ? angOf(f.from) - 0.12 : -Math.PI / 2 + i * 2 * Math.PI / Math.max(1, files.length);
      add({ id: f.id, type: 'file', ref: f, label: f.name, text: f.name, ts: f.ts, r: 7, ang: a, ring: RINGS.file, x: Math.cos(a) * RINGS.file, y: Math.sin(a) * RINGS.file });
    });

    const sp = (a, b, kind, rest, k) => { if (byId[a] && byId[b]) edges.push({ a, b, kind, na: byId[a], nb: byId[b], rest, k }); };
    facts.forEach(f => { sp('p:' + pid, 'f:' + f.id, 'about', RINGS.fact, 0.02); if (f.src) sp('f:' + f.id, f.src, 'source', 74, 0.02); (f.rel || []).forEach(tid => sp('f:' + f.id, 't:' + tid, 'related', 56, 0.003)); });
    tasks.forEach(t => { sp('p:' + pid, 't:' + t.id, 'about', RINGS.task, 0.02); });
    msgs.forEach(m => { sp('p:' + pid, m.id, 'about', RINGS.message, 0.01); if (m.task) sp('t:' + m.task, m.id, 'created', 66, 0.02); });
    files.forEach(f => { sp(f.id, f.from, 'wrote', 74, 0.02); sp('p:' + pid, f.id, 'about', RINGS.file, 0.01); });

    nodes.forEach((n, i) => { n.delay = i * 14; });
    return { nodes, edges };
  }

  function tick(alpha) {
    const n = G.nodes;
    for (const a of n) { a.fx = -a.x * 0.0036 * alpha; a.fy = -a.y * 0.0036 * alpha; }
    for (let i = 0; i < n.length; i++) {
      for (let j = i + 1; j < n.length; j++) {
        const a = n[i], b = n[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy; if (d2 < 1) { d2 = 1; dx = 1; }
        const d = Math.sqrt(d2);
        if (d > 320) continue;
        const ux = dx / d, uy = dy / d;
        const rep = Math.min(760 / Math.max(d2, 120), 5) * alpha;
        a.fx -= ux * rep; a.fy -= uy * rep; b.fx += ux * rep; b.fy += uy * rep;
        const md = a.r + b.r + 24;
        if (d < md) { const push = (md - d) * 0.1 * alpha; a.fx -= ux * push; a.fy -= uy * push; b.fx += ux * push; b.fy += uy * push; }
      }
    }
    for (const e of G.edges) {
      const a = e.na, b = e.nb;
      if (!a || !b) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - e.rest) * e.k * alpha;
      const ux = dx / d, uy = dy / d;
      a.fx += ux * f; a.fy += uy * f; b.fx -= ux * f; b.fy -= uy * f;
    }
    for (const a of n) {
      if (a.pin) continue;
      a.vx = (a.vx + a.fx) * 0.85; a.vy = (a.vy + a.fy) * 0.85;
      a.x += a.vx; a.y += a.vy;
    }
  }

  function visible(n) { return !n.gone && G.types[n.type] !== false && n.type !== 'project'; }
  function neighbors(n) {
    const s = new Set();
    G.edges.forEach(e => { if (e.a === n.id) s.add(e.b); if (e.b === n.id) s.add(e.a); });
    return s;
  }
  function matches(n) {
    if (!G.search) return true;
    return ((n.text || '') + ' ' + (n.label || '')).toLowerCase().includes(G.search);
  }

  function fitGraph(animate) {
    const vis = G.nodes.filter(n => !n.gone && (n.type === 'project' || G.types[n.type] !== false));
    if (!vis.length) return;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    vis.forEach(n => { minX = Math.min(minX, n.x - n.r); maxX = Math.max(maxX, n.x + n.r); minY = Math.min(minY, n.y - n.r - 6); maxY = Math.max(maxY, n.y + n.r + 22); });
    const bw = Math.max(120, maxX - minX), bh = Math.max(120, maxY - minY);
    const small = G.W < 520;
    const k = clamp(Math.min((G.W - (small ? 44 : 120)) / bw, (G.H - (small ? 86 : 110)) / bh), 0.42, 1.7);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    setCamera(-cx * k, -cy * k, k, animate);
  }

  function setCamera(x, y, k, animate) {
    if (animate && !reduceMotion) {
      G.tween = { fx: G.cam.x, fy: G.cam.y, fk: G.cam.k, tx: x, ty: y, tk: k, t0: performance.now(), dur: 320 };
      kick();
    } else {
      G.cam.x = x; G.cam.y = y; G.cam.k = k; G.tween = null;
      kick();
    }
  }

  function focusNode(n) {
    const k = Math.max(G.cam.k, 1.15);
    setCamera(-n.x * k, -n.y * k, k, true);
  }

  function toScreen(n) { return { x: G.W / 2 + G.cam.x + n.x * G.cam.k, y: G.H / 2 + G.cam.y + n.y * G.cam.k }; }
  function toWorld(sx, sy) { return { x: (sx - G.W / 2 - G.cam.x) / G.cam.k, y: (sy - G.H / 2 - G.cam.y) / G.cam.k }; }

  function pick(sx, sy) {
    const w = toWorld(sx, sy);
    for (let i = G.nodes.length - 1; i >= 0; i--) {
      const n = G.nodes[i];
      if (n.gone || (n.type !== 'project' && G.types[n.type] === false)) continue;
      const dx = w.x - n.x, dy = w.y - n.y;
      const hit = n.type === 'fact' ? (Math.abs(dx) + Math.abs(dy) <= n.r + 11) : (Math.hypot(dx, dy) <= n.r + 11);
      if (hit) return n;
    }
    return null;
  }

  function trunc(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

  function draw(now) {
    const cv = $('#graph'), ctx = cv.getContext('2d');
    const { W, H } = G;
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!G.nodes.length) {
      ctx.fillStyle = K.tx3; ctx.font = '13px system-ui, "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Jarvis пока ничего не запомнил по этому проекту.', W / 2, H / 2 - 10);
      ctx.fillStyle = K.tx3; ctx.font = '11px "Cascadia Mono", Consolas, monospace';
      ctx.fillText('Попросите его запомнить решение — узел появится здесь.', W / 2, H / 2 + 14);
      return;
    }
    const k = G.cam.k, ox = W / 2 + G.cam.x, oy = H / 2 + G.cam.y;
    const SMALL = W < 520;
    const T = x => ox + x * k, U = y => oy + y * k;
    const focus = G.sel ? G.sel : G.hover;
    let hl = null;
    if (focus) { hl = neighbors(focus); hl.add(focus.id); }

    // рёбра
    for (const e of G.edges) {
      if (!e.na || !e.nb) continue;
      if (e.na.gone || e.nb.gone) continue;
      if ((e.na.type !== 'project' && G.types[e.na.type] === false) || (e.nb.type !== 'project' && G.types[e.nb.type] === false)) continue;
      const st = EDGE_STYLE[e.kind] || EDGE_STYLE.about;
      let a = 1;
      if (hl) a = (hl.has(e.a) && hl.has(e.b)) ? 1 : 0.1;
      if (G.search) { const mm = matches(e.na) || matches(e.nb); if (!mm) a *= 0.15; }
      ctx.beginPath();
      ctx.moveTo(T(e.na.x), U(e.na.y)); ctx.lineTo(T(e.nb.x), U(e.nb.y));
      ctx.strokeStyle = st.c; ctx.globalAlpha = a;
      ctx.lineWidth = (hl && hl.has(e.a) && hl.has(e.b) ? st.w + 0.4 : st.w) / k;
      ctx.setLineDash(st.dash ? st.dash.map(d => d / k) : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // узлы
    for (const n of G.nodes) {
      if (n.gone || (n.type !== 'project' && G.types[n.type] === false)) continue;
      const sx = T(n.x), sy = U(n.y);
      if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) continue;
      let p = 1;
      if (!reduceMotion && now < G.born + 900) p = easeOut(clamp((now - G.born - (n.delay || 0)) / 260, 0, 1));
      if (p <= 0) continue;
      let a = p;
      if (hl && !hl.has(n.id)) a *= 0.22;
      if (G.search && !matches(n)) a *= 0.2;
      const isSel = G.sel && G.sel.id === n.id, isHov = G.hover && G.hover.id === n.id;
      const rr = Math.max(2, n.r * k * (0.65 + 0.35 * p));
      ctx.globalAlpha = a;
      ctx.lineWidth = 1.5 / Math.max(k, 0.8) * 1;

      if (n.type === 'project') {
        if (isSel || isHov) { ctx.beginPath(); ctx.arc(sx, sy, rr + 10, 0, 6.2832); ctx.strokeStyle = 'rgba(233,161,59,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 6.2832); ctx.fillStyle = 'rgba(233,161,59,.1)'; ctx.fill(); ctx.strokeStyle = K.amber; ctx.lineWidth = 2 / k; ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, sy, 4 * k, 0, 6.2832); ctx.fillStyle = K.amber; ctx.fill();
      } else if (n.type === 'fact') {
        if (isSel || isHov) { ctx.beginPath(); ctx.arc(sx, sy, rr + 9, 0, 6.2832); ctx.strokeStyle = 'rgba(92,200,191,.4)'; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.beginPath();
        ctx.moveTo(sx, sy - rr * 1.15); ctx.lineTo(sx + rr * 1.15, sy); ctx.lineTo(sx, sy + rr * 1.15); ctx.lineTo(sx - rr * 1.15, sy); ctx.closePath();
        ctx.fillStyle = 'rgba(92,200,191,.22)'; ctx.fill(); ctx.strokeStyle = K.teal; ctx.lineWidth = 1.5 / Math.max(k, 0.9); ctx.stroke();
      } else if (n.type === 'task') {
        const t = n.ref, late = isLate(t), closed = t.status === 'closed';
        if (isSel || isHov) { ctx.beginPath(); ctx.arc(sx, sy, rr + 9, 0, 6.2832); ctx.strokeStyle = late ? 'rgba(229,112,106,.45)' : 'rgba(233,161,59,.45)'; ctx.lineWidth = 1; ctx.stroke(); }
        const s = rr * 1.05;
        roundRect(ctx, sx - s, sy - s, s * 2, s * 2, 3);
        if (closed) { ctx.fillStyle = 'rgba(94,194,141,.25)'; ctx.fill(); ctx.strokeStyle = K.ok; }
        else if (late) { ctx.fillStyle = 'rgba(229,112,106,.18)'; ctx.fill(); ctx.strokeStyle = K.err; }
        else { ctx.fillStyle = 'rgba(233,161,59,.18)'; ctx.fill(); ctx.strokeStyle = K.amber; }
        ctx.lineWidth = 1.6 / Math.max(k, 0.9); ctx.stroke();
      } else if (n.type === 'message') {
        const mine = n.ref.role === 'user';
        if (isSel || isHov) { ctx.beginPath(); ctx.arc(sx, sy, rr + 7, 0, 6.2832); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(2.5, rr), 0, 6.2832);
        ctx.fillStyle = mine ? K.msgU : K.msgA; ctx.fill();
        if (n.ref.voice) { ctx.strokeStyle = K.amber; ctx.lineWidth = 1.4 / Math.max(k, 0.9); ctx.beginPath(); ctx.arc(sx, sy, Math.max(2.5, rr) + 3, 0, 6.2832); ctx.stroke(); }
      } else if (n.type === 'file') {
        const s = rr * 1.1;
        roundRect(ctx, sx - s * 0.8, sy - s, s * 1.6, s * 2, 2);
        ctx.fillStyle = 'rgba(92,200,191,.1)'; ctx.fill(); ctx.strokeStyle = K.teal; ctx.lineWidth = 1.3 / Math.max(k, 0.9); ctx.stroke();
      }

      // подписи
      const lw = hl && hl.has(n.id);
      let show = false, txt = '';
      if (G.search) { if (matches(n)) { show = true; txt = trunc(n.label, 28); } }
      else if (n.type === 'project') { show = true; txt = n.label; }
      else if (n.type === 'fact') { if (k > (SMALL ? 0.5 : 0.72) || lw || isSel || isHov) { show = true; txt = trunc(n.label, SMALL ? 16 : 22); } }
      else if (isSel || isHov || lw) { show = true; txt = trunc(n.type === 'message' ? n.ref.text : n.label, 26); }
      if (show) {
        ctx.globalAlpha = a * (isSel || isHov ? 1 : 0.92);
        ctx.font = n.type === 'project' ? '600 12.5px system-ui, "Segoe UI", sans-serif' : '11px system-ui, "Segoe UI", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = n.type === 'project' ? K.tx1 : (lw || isSel || isHov ? K.tx1 : K.tx2);
        const ty = sy + rr * 1.25 + (n.type === 'project' ? 8 : 6);
        if (n.type === 'project') { ctx.shadowColor = 'rgba(10,14,19,.9)'; ctx.shadowBlur = 6; }
        ctx.fillText(txt, sx, ty);
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function loop(now) {
    G.loop = false;
    if (state.view !== 'memory' || G.listMode) return;
    let more = false;
    if (G.alpha > 0.02) { tick(G.alpha); G.alpha *= 0.982; more = true; }
    if (G.tween) {
      const tw = G.tween; const t = clamp((now - tw.t0) / tw.dur, 0, 1); const e = easeOut(t);
      G.cam.x = tw.fx + (tw.tx - tw.fx) * e; G.cam.y = tw.fy + (tw.ty - tw.fy) * e; G.cam.k = tw.fk + (tw.tk - tw.fk) * e;
      if (t >= 1) G.tween = null; else more = true;
    }
    if (!reduceMotion && now < G.born + 900 + G.nodes.length * 14) more = true;
    draw(now);
    if (more) kick();
  }
  function kick() { if (G.loop) return; G.loop = true; requestAnimationFrame(loop); }

  function resizeGraph() {
    const wrap = $('#graphWrap'), cv = $('#graph');
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (G.W !== w || G.H !== h || G.dpr !== dpr) {
      G.W = w; G.H = h; G.dpr = dpr;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    return true;
  }

  function rebuildGraph(keepCam) {
    const d = buildGraphData(state.project);
    G.nodes = d.nodes; G.edges = d.edges;
    G.sel = null; G.hover = null; G.alpha = 0;
    const byId = {}; d.nodes.forEach(n => byId[n.id] = n); G.byId = byId;
    for (let i = 0; i < 420; i++) tick(1);
    G.born = performance.now();
    removeCard();
    if (resizeGraph()) { if (!keepCam) fitGraph(false); }
    renderMemChrome();
    renderMemList();
    if (!G.listMode) kick();
  }

  function renderMemChrome() {
    const counts = { fact: 0, task: 0, message: 0, file: 0 };
    G.nodes.forEach(n => { if (n.gone) return; if (counts[n.type] != null && n.type !== 'project') counts[n.type]++; });
    $$('#memFilters .chip').forEach(c => {
      c.setAttribute('aria-pressed', String(G.types[c.dataset.type] !== false));
      $('b', c).textContent = counts[c.dataset.type];
    });
    const cv = $('#graph');
    cv.setAttribute('aria-label', `Граф памяти проекта «${proj(state.project).name}»: ${counts.fact} фактов, ${counts.task} задач, ${counts.message} сообщений, ${counts.file} файлов`);
    $('#graphLegend').hidden = G.listMode;
    $('#graphHint').hidden = G.listMode;
  }

  function typeLabel(t) { return { project: 'Проект', fact: 'Факт · память', task: 'Задача', message: 'Сообщение', file: 'Файл' }[t] || t; }
  function nodeTypeLabel(n) {
    if (n.type === 'message') return n.ref.role === 'user' ? (n.ref.voice ? 'Голосовое · вы' : 'Сообщение · вы') : 'Ответ Jarvis';
    return typeLabel(n.type);
  }
  function nodeTitle(n) { return n.type === 'message' ? n.ref.text : (n.type === 'file' ? n.label : (n.text || n.label)); }
  function nodeMeta(n) {
    if (n.type === 'fact') return `Записано ${fmtDayMon(n.ref.date)} · источник — сообщение`;
    if (n.type === 'task') { const t = n.ref; return t.status === 'closed' ? `Закрыта ${fmtDT(t.closedAt || t.due)}` : `Срок ${fmtDT(t.due)}${isLate(t) ? ' · просрочена' : ''}`; }
    if (n.type === 'message') return `${fmtWhen(n.ref.ts)}${n.ref.voice ? ' · голосовое ' + n.ref.voice : ''}${n.ref.cost != null ? ' · ' + usd(n.ref.cost) + ' $ · ' + n.ref.latency + ' мс' : ''}`;
    if (n.type === 'file') return `Заметка проекта · ${fmtDayMon(n.ref.ts)}`;
    return 'Корень графа проекта';
  }

  function openCard(n) {
    removeCard();
    const links = [];
    G.edges.forEach(e => {
      const o = e.a === n.id ? e.nb : (e.b === n.id ? e.na : null);
      if (!o || o.type === 'project') return;
      links.push({ o, kind: e.kind });
    });
    const KIND_RU = { about: 'связь', source: 'источник', created: 'создано из', related: 'связано', wrote: 'записано в' };
    const card = document.createElement('aside');
    card.className = 'nodecard'; card.id = 'nodeCard'; card.setAttribute('aria-label', 'Узел памяти: ' + nodeTypeLabel(n));
    let acts = '';
    if (n.type === 'fact') acts += '<button class="btn btn--sm" data-card="delfact" type="button">Удалить факт</button>';
    if (n.type === 'task') { acts += '<button class="btn btn--sm" data-card="gototasks" type="button">Открыть в задачах</button>'; if (n.ref.status === 'open') acts += '<button class="btn btn--sm btn--ghost" data-card="closetask" type="button">Закрыть задачу</button>'; }
    if (n.type === 'message') acts += '<button class="btn btn--sm" data-card="gotochat" type="button">Открыть в чате</button>';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <span class="nodecard__type t-${n.type}">${esc(nodeTypeLabel(n))}</span>
        <button class="ibtn" data-card="close" type="button" aria-label="Закрыть" style="width:30px;height:30px;margin:-4px -4px 0 0"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </div>
      <p class="nodecard__title">${esc(nodeTitle(n))}</p>
      <p class="nodecard__meta">${esc(nodeMeta(n))}</p>
      ${links.length ? `<div class="nodecard__links"><span class="eyebrow">Связи · ${links.length}</span>${links.map(l => `<button class="nlink nlink--${l.o.type}" type="button" data-goto="${esc(l.o.id)}"><i aria-hidden="true"></i><span>${esc(trunc(nodeTitle(l.o), 64))}</span></button>`).join('')}</div>` : ''}
      ${acts ? `<div class="nodecard__acts">${acts}</div>` : ''}`;
    card.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.goto) { selectNode(G.byId[b.dataset.goto], true); return; }
      const act = b.dataset.card;
      if (act === 'close') clearSelection();
      if (act === 'gototasks') { clearSelection(); showView('tasks'); }
      if (act === 'gotochat') { const mid = n.id; clearSelection(); showView('chat'); const el = $(`#threadInner [data-mid="${mid}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); }
      if (act === 'delfact') { FACTS = FACTS.filter(f => f.id !== n.ref.id); toast('Факт удалён из памяти проекта.'); rebuildGraph(); renderSettings(); }
      if (act === 'closetask') { n.ref.status = 'closed'; n.ref.closedAt = NOW; renderTasks(); renderProjects(); renderSide(); renderReport(); toast('Задача закрыта.'); rebuildGraph(); }
    });
    $('#graphWrap').appendChild(card);
  }
  function removeCard() { const c = $('#nodeCard'); if (c) c.remove(); }

  function selectNode(n, focus) {
    if (!n) { clearSelection(); return; }
    G.sel = n;
    openCard(n);
    if (focus !== false) focusNode(n);
    kick();
  }
  function clearSelection() { G.sel = null; removeCard(); kick(); }

  function renderMemList() {
    const wrap = $('#memList');
    if (!G.listMode) { wrap.hidden = true; return; }
    wrap.hidden = false;
    const groups = [['fact', 'Факты — что Jarvis помнит'], ['task', 'Задачи'], ['message', 'Диалоги'], ['file', 'Файлы']];
    let html = '';
    for (const [type, title] of groups) {
      if (G.types[type] === false) continue;
      const items = G.nodes.filter(n => n.type === type && !n.gone && matches(n));
      if (!items.length) continue;
      html += `<div><h3><span>${title}</span><span>${items.length}</span></h3><ul>`;
      for (const n of items) {
        if (type === 'fact') html += `<li class="mrow"><span class="mrow__t">${esc(n.text)}</span><button class="linkbtn" type="button" data-del="${n.ref.id}">Удалить</button><span class="mrow__m">${fmtDayMon(n.ref.date)}</span></li>`;
        else if (type === 'task') html += `<li class="mrow"><span class="mrow__t">${esc(n.text)}</span><button class="linkbtn" type="button" data-goto="${esc(n.id)}">В графе</button><span class="mrow__m">${esc(nodeMeta(n))}</span></li>`;
        else if (type === 'message') html += `<li class="mrow"><span class="mrow__t">${esc(n.type === 'message' && n.ref.role === 'user' ? 'Вы: ' : 'Jarvis: ')}${esc(n.ref.text)}</span><button class="linkbtn" type="button" data-goto="${esc(n.id)}">В графе</button><span class="mrow__m">${fmtWhen(n.ref.ts)}</span></li>`;
        else html += `<li class="mrow"><span class="mrow__t">${esc(n.label)}</span><span class="mrow__m">${esc(nodeMeta(n))}</span></li>`;
      }
      html += '</ul></div>';
    }
    if (!html) html = '<div class="empty"><p>По этому проекту памяти пока нет — или всё скрыто фильтрами.</p></div>';
    wrap.innerHTML = html;
  }

  $('#memList').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.del) { FACTS = FACTS.filter(f => f.id !== Number(b.dataset.del)); toast('Факт удалён из памяти проекта.'); rebuildGraph(); renderSettings(); return; }
    if (b.dataset.goto) {
      setListMode(false);
      const n = G.byId[b.dataset.goto];
      if (n) selectNode(n, true);
    }
  });

  function setListMode(on) {
    G.listMode = on;
    $('#memGraphBtn').setAttribute('aria-pressed', String(!on));
    $('#memListBtn').setAttribute('aria-pressed', String(on));
    $('#graph').hidden = on;
    renderMemChrome();
    renderMemList();
    if (on) { clearSelection(); } else { resizeGraph(); kick(); }
  }
  $('#memGraphBtn').addEventListener('click', () => setListMode(false));
  $('#memListBtn').addEventListener('click', () => setListMode(true));

  $$('#memFilters .chip').forEach(c => c.addEventListener('click', () => {
    const t = c.dataset.type;
    G.types[t] = G.types[t] === false;
    renderMemChrome(); renderMemList();
    if (!G.listMode) { if (G.sel && G.sel.type === t && G.types[t] === false) clearSelection(); kick(); }
  }));
  $('#memSearch').addEventListener('input', e => {
    G.search = e.target.value.trim().toLowerCase();
    renderMemList();
    if (!G.listMode) kick();
  });

  $('#zoomIn').addEventListener('click', () => { G.cam.k = clamp(G.cam.k * 1.22, 0.35, 3); G.tween = null; kick(); });
  $('#zoomOut').addEventListener('click', () => { G.cam.k = clamp(G.cam.k / 1.22, 0.35, 3); G.tween = null; kick(); });
  $('#zoomFit').addEventListener('click', () => fitGraph(true));

  /* Указатель: перетаскивание узлов, панорама, зум, пинч */
  const pointers = new Map();
  let drag = null, pan = null, pinch = null, moved = 0;
  const cvEl = $('#graph');
  function localXY(e) { const r = cvEl.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  cvEl.addEventListener('pointerdown', e => {
    cvEl.setPointerCapture(e.pointerId);
    const p = localXY(e); pointers.set(e.pointerId, p);
    moved = 0;
    if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: G.cam.k, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: G.cam.x, cy: G.cam.y };
      drag = null; pan = null; return;
    }
    const n = G.sel ? null : null;
    const hit = pick(p.x, p.y);
    if (hit) {
      const w = toWorld(p.x, p.y);
      drag = { n: hit, dx: hit.x - w.x, dy: hit.y - w.y };
      drag.n.pin = hit.type === 'project';
      G.alpha = Math.max(G.alpha, 0.5);
    } else {
      pan = { x: e.clientX, y: e.clientY, cx: G.cam.x, cy: G.cam.y };
      cvEl.classList.add('is-panning');
    }
  });
  cvEl.addEventListener('pointermove', e => {
    const p = localXY(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (pinch && pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const k = clamp(pinch.k * d / pinch.d, 0.35, 3);
      setCameraRawFromZoom(pinch, k);
      return;
    }
    if (drag) {
      const w = toWorld(p.x, p.y);
      drag.n.x = w.x + drag.dx; drag.n.y = w.y + drag.dy; drag.n.vx = 0; drag.n.vy = 0;
      moved += 1; G.alpha = Math.max(G.alpha, 0.45); kick(); return;
    }
    if (pan) {
      G.cam.x = pan.cx + (e.clientX - pan.x); G.cam.y = pan.cy + (e.clientY - pan.y);
      moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
      kick(); return;
    }
    const hit = pick(p.x, p.y);
    if (hit !== G.hover) { G.hover = hit; kick(); }
    cvEl.style.cursor = hit ? 'pointer' : 'grab';
  });
  function endPointer(e) {
    const p = pointers.get(e.pointerId) || localXY(e);
    pointers.delete(e.pointerId);
    if (pinch) { if (pointers.size < 2) pinch = null; return; }
    if (drag) {
      const wasDrag = moved > 4;
      const dn = drag.n;
      dn.pin = dn.type === 'project';
      drag = null;
      if (!wasDrag) selectNode(dn); else kick();
      return;
    }
    if (pan) {
      const wasPan = Math.abs(e.clientX - pan.x) + Math.abs(e.clientY - pan.y) > 5;
      pan = null; cvEl.classList.remove('is-panning');
      if (!wasPan) clearSelection();
      return;
    }
  }
  cvEl.addEventListener('pointerup', endPointer);
  cvEl.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); pinch = null; drag = null; pan = null; cvEl.classList.remove('is-panning'); });
  cvEl.addEventListener('pointerleave', () => { if (!drag && !pan) { G.hover = null; kick(); } });

  function setCameraRawFromZoom(base, k) {
    // масштаб вокруг средней точки жеста
    const wx = (base.mx - G.W / 2 - base.cx) / base.k, wy = (base.my - G.H / 2 - base.cy) / base.k;
    G.cam.k = k; G.cam.x = base.mx - G.W / 2 - wx * k; G.cam.y = base.my - G.H / 2 - wy * k;
    kick();
  }

  cvEl.addEventListener('wheel', e => {
    e.preventDefault();
    const p = localXY(e);
    const w = toWorld(p.x, p.y);
    const k = clamp(G.cam.k * Math.exp(-e.deltaY * 0.0014), 0.35, 3);
    G.cam.k = k;
    G.cam.x = p.x - G.W / 2 - (w.x) * k; G.cam.y = p.y - G.H / 2 - (w.y) * k;
    G.tween = null; kick();
  }, { passive: false });

  window.addEventListener('resize', () => { moveIndicator(); if (state.view === 'memory' && resizeGraph()) kick(); });

  function memoryShown() {
    if (!G.inited) { G.inited = true; rebuildGraph(); }
    if (G.listMode) { renderMemList(); return; }
    requestAnimationFrame(() => { if (resizeGraph()) { fitGraph(false); kick(); } });
  }

  /* ---------------- Настройки ---------------- */
  function renderSettings() {
    const facts = FACTS.filter(f => f.p === state.project);
    $('#factsList').innerHTML = facts.length ? facts.map(f => `<div class="factrow"><span class="factrow__t">${esc(f.text)}</span><button class="linkbtn" type="button" data-del="${f.id}">Удалить</button><span class="factrow__d">${fmtDayMon(f.date)}</span></div>`).join('') : '<div class="noteline">По этому проекту Jarvis пока ничего не запомнил.</div>';
    $('#settingsProjects').innerHTML = PROJECTS.map(p => `<div class="prow"><span>${esc(p.name)}</span><small>${openTasks(p.id).length} откр. · ${FACTS.filter(f => f.p === p.id).length} факта</small></div>`).join('');
  }
  $('#factsList').addEventListener('click', e => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    FACTS = FACTS.filter(f => f.id !== Number(b.dataset.del));
    renderSettings(); rebuildGraph(); toast('Факт удалён из памяти проекта.');
  });
  function openSettings() { renderSettings(); $('#app').hidden = true; $('#settingsScreen').hidden = false; try { history.replaceState(null, '', '#settings'); } catch (e) {} $('#settingsBack').focus(); }
  function hideSettingsScr() { $('#settingsScreen').hidden = true; $('#app').hidden = false; }
  $('#btnSettings').addEventListener('click', openSettings);
  function closeSettings() { hideSettingsScr(); try { history.replaceState(null, '', '#' + state.view); } catch (e) {} $('#btnSettings').focus(); }
  $('#settingsBack').addEventListener('click', closeSettings);
  $('#settingsLogout').addEventListener('click', () => toast('В демо-макете выход не выполняется.'));
  $('#btnLogout').addEventListener('click', () => toast('В демо-макете выход не выполняется.'));
  $('#tokenChange').addEventListener('click', () => toast('В демо-макете токен не меняется.'));
  ['setAutoSpeak', 'setReportEnabled', 'setReportTg', 'setReminderEnabled'].forEach(id => $('#' + id).addEventListener('change', e => toast(e.target.checked ? 'Включено. Сохранено.' : 'Выключено. Сохранено.')));

  /* ---------------- Мобильные панели: проекты и «Сегодня» (≤900) ---------------- */
  function setExpanded() {
    const r = document.body.classList.contains('rail-open');
    const s = document.body.classList.contains('side-open');
    $('#railOpen').setAttribute('aria-expanded', r ? 'true' : 'false');
    $('#todayOpen').setAttribute('aria-expanded', s ? 'true' : 'false');
    $('#scrim').hidden = !(r || s);
  }
  function openPanel(kind) {
    const isRail = kind === 'rail';
    const open = !document.body.classList.contains(isRail ? 'rail-open' : 'side-open');
    document.body.classList.remove(isRail ? 'side-open' : 'rail-open');
    document.body.classList.toggle(isRail ? 'rail-open' : 'side-open', open);
    setExpanded();
    if (open) {
      if (isRail) { const cur = $('#rail').querySelector('.proj[aria-current="true"]') || $('#railClose'); cur.focus(); }
      else { $('#todaySide').scrollTop = 0; $('#sideClose').focus(); }
    } else $(isRail ? '#railOpen' : '#todayOpen').focus();
  }
  function closePanels(restoreFocus) {
    const wasRail = document.body.classList.contains('rail-open');
    const wasSide = document.body.classList.contains('side-open');
    if (!wasRail && !wasSide) return;
    document.body.classList.remove('rail-open', 'side-open');
    setExpanded();
    if (restoreFocus) $(wasRail ? '#railOpen' : '#todayOpen').focus();
  }
  $('#railOpen').addEventListener('click', () => openPanel('rail'));
  $('#todayOpen').addEventListener('click', () => openPanel('side'));
  $('#railClose').addEventListener('click', () => closePanels(true));
  $('#sideClose').addEventListener('click', () => closePanels(true));
  $('#scrim').addEventListener('click', () => closePanels(true));
  window.addEventListener('resize', () => { if (window.innerWidth > 900) closePanels(false); });

  /* ---------------- Старт ---------------- */
  $('#projectList').addEventListener('click', e => {
    const b = e.target.closest('.proj');
    if (!b) return;
    const id = Number(b.dataset.p);
    if (id === state.project) return;
    state.project = id;
    closePanels(true);
    G.listMode = G.listMode; // вид памяти сохраняется
    renderProjects(); renderThread(); renderTasks(); renderJournal(); renderReport(); renderSide(); renderSettings();
    rebuildGraph();
    if (state.view === 'memory') memoryShown();
  });
  $('#projectNew').addEventListener('click', () => toast('В демо-макете проекты не создаются.'));

  renderProjects(); renderThread(); renderTasks(); renderJournal(); renderReport(); renderSide(); renderSettings();
  const bootHash = (location.hash || '').replace('#', '');
  showView(VIEWS[bootHash] ? bootHash : 'chat');
  if (bootHash === 'settings') { openSettings(); }
  requestAnimationFrame(moveIndicator);
  // стартовое состояние графа (данные готовы, канвас инициализируется при первом открытии вкладки)
  G.pid = state.project;
  const initG = buildGraphData(state.project); G.nodes = initG.nodes; G.edges = initG.edges; G.byId = {}; initG.nodes.forEach(n => G.byId[n.id] = n);
  for (let i = 0; i < 420; i++) tick(1);
  renderMemChrome();
})();
