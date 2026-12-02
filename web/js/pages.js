window.RCU_PAGES = {};
RCU_PAGES['login'] = function () {
(function () {
  'use strict';
  const { api, $, esc, S } = window.RCU;
  const show = (msg, cls) => { const el = $('#loginAlert'); el.className = 'alert ' + (cls || 'alert-danger') + ' mt-2'; el.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i><span>${esc(msg)}</span>`; };
  let msg = null;
  try { msg = sessionStorage.getItem('rcu_login_msg'); sessionStorage.removeItem('rcu_login_msg'); } catch (e) { /* ignore */ }
  if (msg && msg !== 'Please sign in') show(msg, 'alert-warning');

  api('/auth/me', { noRedirect: true }).then(() => location.replace('#/home')).catch(() => {});

  const colors = { ADMIN: 'danger', MANAGER: 'purple', EXECUTIVE: 'primary' };
  const notes = {
    ADMIN: 'Full administrative access: users, L1 managers, branches, SLA rules, all Pan-India cases',
    MANAGER: 'Pan-India reviewer access: Pan-India cases, cross-state assign, close, audit & reports',
    EXECUTIVE: 'State-scoped + cross-state assigned cases, upload evidence, escalate'
  };
  $('#personas').innerHTML = window.RCU_MOCK.users().filter((u, i, all) => all.findIndex((x) => x.role === u.role) === i || u.emp_id === 'EXE002')
    .map((u) => `<button class="card flex" data-emp="${esc(u.emp_id)}" style="padding:.7rem .9rem;text-align:left;width:100%">
      <span class="avatar sm" style="background:var(--${colors[u.role]})">${esc(u.name.split(' ').map((p) => p[0]).join(''))}</span>
      <span><b>${esc(u.name)}</b> <span class="badge">${esc(S.ROLES[u.role])}${u.role === 'EXECUTIVE' && u.state ? ' · ' + esc(u.state) : ''}</span>
        <div class="cell-sub">${esc(u.emp_id)} · ${notes[u.role]}</div></span>
      <span class="spacer"></span><i class="fa-solid fa-arrow-right muted"></i></button>`).join('');

  async function login(empId) {
    try { await api('/auth/login', { method: 'POST', body: { empId }, noRedirect: true }); location.replace('#/home'); } catch (err) { show(err.message); }
  }
  $('#personas').addEventListener('click', (e) => { const b = e.target.closest('[data-emp]'); if (b) login(b.dataset.emp); });
  $('#loginForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#empId').value.trim(); if (v) login(v); else show('Enter an Employee ID'); });
  $('#resetDemo').addEventListener('click', () => { window.RCU_MOCK.reset(); location.reload(); });
})();
};

RCU_PAGES['home'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const user = await R.init({ page: 'home', title: 'Home' });
  const hr = new Date().getHours();
  R.$('#welcome').textContent = `${hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'}, ${user.name.split(' ')[0]} 👋`;

  const quick = [
    ['#/investigation-new', 'fa-file-circle-plus', 'Create Investigation', 'primary'],
    ['#/investigations', 'fa-folder-tree', 'Search Cases', 'secondary'],
    ['#/analytics', 'fa-chart-line', 'Risk Trend & Hotspots', 'danger'],
    ['#/emails', 'fa-envelope-open-text', 'Email & Escalation Log', 'warning'],
    ['#/activities', 'fa-layer-group', 'Training / Seeding / Audit / Hygiene', 'success'],
    ...(user.role !== 'EXECUTIVE' ? [['#/reports', 'fa-file-excel', 'Reports & MIS', 'purple'], ['#/investigations?status=Under%20Review', 'fa-clipboard-check', 'Cases Awaiting Review', 'purple']] : [])
  ];
  R.$('#quick').innerHTML = quick.map(([h, i, l, c]) => `<a href="${h}" class="flex" style="padding:.6rem .7rem;border-radius:10px;border:1px solid var(--border-color);color:var(--text-primary)">
    <span class="kpi-icon" style="--accent:var(--${c});--accent-bg:var(--${c}-light);width:32px;height:32px"><i class="fa-solid ${i}"></i></span><b style="font-weight:600">${l}</b>
    <span class="spacer"></span><i class="fa-solid fa-chevron-right muted"></i></a>`).join('');

  R.$('#myKpis').innerHTML = R.loading();
  R.$('#queue').innerHTML = R.loading();
  try {
    const d = await R.api('/dashboard');
    const mine = await R.api('/investigations?' + R.qs({ assignedTo: 'me', pageSize: 1 }));
    const s = mine.summary;
    const kpi = (label, value, icon, accent, href, foot) => `<a href="${href}" class="card kpi-card clickable accent-${accent}" style="color:inherit">
      <div class="kpi-head"><span class="kpi-label">${label}</span><span class="kpi-icon"><i class="fa-solid ${icon}"></i></span></div>
      <div class="kpi-value">${R.num(value)}</div><div class="kpi-foot">${foot}</div></a>`;
    R.$('#myKpis').innerHTML =
      kpi('Assigned To Me', s.n, 'fa-user-check', 'primary', '#/investigations?assignedTo=me', 'All my cases') +
      kpi('My Open', s.open, 'fa-folder-open', 'warning', '#/investigations?assignedTo=me&status=Open', 'Work in progress') +
      kpi('Under Review', s.review, 'fa-clipboard-check', 'purple', '#/investigations?assignedTo=me&status=Under%20Review', 'Waiting for Central Reviewer') +
      kpi('My High Risk', s.high_risk, 'fa-fire', 'danger', '#/investigations?assignedTo=me&risk=High%2B&status=Pending', 'High / Critical, not closed') +
      (user.role !== 'EXECUTIVE' ? kpi('Pan-India Pending > 30d', d.kpis.overdue, 'fa-hourglass-half', 'secondary', '#/investigations?status=Pending&minAge=30', 'Across all states') : kpi(`${user.state} + Assigned`, d.kpis.total, 'fa-map-pin', 'secondary', '#/investigations', 'Your visible scope'));

    R.$('#queue').innerHTML = d.myQueue.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Case</th><th>Customer / Subject</th><th>Risk</th><th>Status</th><th class="num">Age</th></tr></thead><tbody>
      ${d.myQueue.map((c) => `<tr class="clickable" data-href="#/investigation?id=${c.id}"><td><span class="case-link">${R.esc(c.case_no)}</span><div class="cell-sub">${R.typeLabel(c.inv_type)}</div></td>
      <td><div class="cell-main">${R.esc(c.subject_name)}</div><div class="cell-sub">${R.esc(c.branch || '-')}</div></td><td>${R.riskBadge(c.risk_level)}</td>
      <td>${R.statusBadge(c.status)}</td><td class="num">${c.age_days}d</td></tr>`).join('')}</tbody></table></div>`
      : R.empty('Queue is clear', 'No pending cases are assigned to you.', 'fa-mug-hot');

    R.$('#recentScope').textContent = d.scope === 'all' ? 'Pan-India' : `${user.state} & your actions`;
    R.$('#recent').innerHTML = d.recent.length ? `<div class="timeline">${d.recent.map((a) => `<div class="tl-item" style="--tl:var(--${a.action === 'CLOSE' ? 'success' : a.action === 'CREATE' ? 'primary' : 'warning'})">
      <div class="tl-head"><b>${R.esc(a.user_name || 'System')}</b> · ${R.esc(a.summary || a.action)}</div>
      <div class="tl-time">${R.dateTime(a.created_at)}${a.entity === 'investigation' ? ` · <a href="#/investigation?id=${a.entity_id}">Open case</a>` : ''}</div></div>`).join('')}</div>`
      : R.empty('No activity yet', '');
  } catch (e) { R.$('#myKpis').innerHTML = ''; R.$('#queue').innerHTML = R.errorBox(e); }
  document.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-href]'); if (tr) location.href = tr.dataset.href; });
})();
};

RCU_PAGES['dashboard'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const user = await R.init({ page: 'dashboard', title: 'Dashboard' });
  const charts = {};
  let gran = 'month';
  let data = null;

  Object.values(S.INVESTIGATION_TYPES).forEach((t) => R.$('#fType').insertAdjacentHTML('beforeend', `<option value="${t.code}">${R.esc(t.label)}</option>`));
  R.getMasters().then((m) => m.states.forEach((s) => R.$('#fState').insertAdjacentHTML('beforeend', `<option>${R.esc(s)}</option>`)));
  const filt = () => ({ type: R.$('#fType').value, state: R.$('#fState').value, from: R.$('#fFrom').value, to: R.$('#fTo').value });
  const listLink = (extra) => '#/investigations?' + R.qs({ ...filt(), ...extra });

  function draw(id, cfg) {
    if (charts[id]) charts[id].destroy();
    const th = R.chartTheme();
    Chart.defaults.color = th.text;
    Chart.defaults.borderColor = th.grid;
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { boxWidth: 12, usePointStyle: true } } } }, cfg.options || {});
    charts[id] = new Chart(document.getElementById(id), cfg);
  }

  function render() {
    const d = data;
    const th = R.chartTheme();
    const k = d.kpis;
    const kpi = (label, value, icon, accent, extra, foot) => `<div class="card kpi-card clickable accent-${accent}" data-href="${listLink(extra)}">
      <div class="kpi-head"><span class="kpi-label">${label}</span><span class="kpi-icon"><i class="fa-solid ${icon}"></i></span></div>
      <div class="kpi-value">${value}</div><div class="kpi-foot">${foot}</div></div>`;
    R.$('#kpis').innerHTML =
      kpi('Total Cases', R.num(k.total), 'fa-folder-tree', 'primary', {}, `Avg closure TAT ${k.avg_tat != null ? k.avg_tat + ' days' : '-'}`) +
      kpi('Open Cases', R.num(k.open), 'fa-folder-open', 'warning', { status: 'Open' }, `${R.num(k.overdue)} pending over 30 days`) +
      kpi('Under Review', R.num(k.review), 'fa-clipboard-check', 'purple', { status: 'Under Review' }, 'Awaiting Central Reviewer') +
      kpi('Closed Cases', R.num(k.closed), 'fa-circle-check', 'success', { status: 'Closed' }, `${k.total ? Math.round(100 * k.closed / k.total) : 0}% closure rate`) +
      kpi('High Risk (Active)', R.num(k.high_risk), 'fa-fire', 'danger', { risk: 'High+', status: 'Pending' }, `${R.num(k.escalated)} escalated`) +
      kpi('Exposure / Loss', R.moneyShort(k.exposure), 'fa-indian-rupee-sign', 'secondary', {}, `Loss ${R.moneyShort(k.loss)}`);

    draw('cTrend', { type: 'line', data: { labels: d.trend.rows.map((r) => r.label), datasets: [
      { label: 'New cases', data: d.trend.rows.map((r) => r.opened), borderColor: th.palette[0], backgroundColor: 'rgba(37,99,235,.15)', fill: true, tension: .35 },
      { label: 'Closed', data: d.trend.rows.map((r) => r.closed), borderColor: th.palette[1], backgroundColor: 'rgba(13,148,136,.1)', fill: true, tension: .35 }] },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, interaction: { mode: 'index', intersect: false } } });
    draw('cType', { type: 'doughnut', data: { labels: d.byType.map((r) => r.label), datasets: [{ data: d.byType.map((r) => r.n), backgroundColor: th.palette, borderWidth: 0 }] },
      options: { cutout: '62%', plugins: { legend: { position: 'bottom' } }, onClick: (e, el) => { if (el[0]) location.href = listLink({ type: d.byType[el[0].index].k }); } } });
    draw('cState', { type: 'bar', data: { labels: d.byState.map((r) => r.k), datasets: [
      { label: 'Total', data: d.byState.map((r) => r.n), backgroundColor: th.palette[0], borderRadius: 6 },
      { label: 'Pending', data: d.byState.map((r) => r.open), backgroundColor: th.palette[2], borderRadius: 6 }] },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, onClick: (e, el) => { if (el[0]) location.href = listLink({ state: d.byState[el[0].index].k }); } } });
    draw('cBranch', { type: 'bar', data: { labels: d.byBranch.map((r) => r.k), datasets: [
      { label: 'Total', data: d.byBranch.map((r) => r.n), backgroundColor: th.palette[4], borderRadius: 6 },
      { label: 'Pending', data: d.byBranch.map((r) => r.open), backgroundColor: th.palette[3], borderRadius: 6 }] },
      options: { indexAxis: 'y', scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }, onClick: (e, el) => { if (el[0]) location.href = listLink({ branch: d.byBranch[el[0].index].k }); } } });
    draw('cFraud', { type: 'bar', data: { labels: d.byFraud.map((r) => r.k), datasets: [{ label: 'Cases', data: d.byFraud.map((r) => r.n), backgroundColor: th.palette, borderRadius: 6 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
        onClick: (e, el) => { if (el[0]) location.href = listLink({ fraudType: d.byFraud[el[0].index].k }); } } });
    draw('cAgeing', { type: 'bar', data: { labels: d.ageing.map((r) => r.k), datasets: [{ label: 'Pending cases', data: d.ageing.map((r) => r.n),
      backgroundColor: ['#059669', '#0d9488', '#d97706', '#ea580c', '#e11d48'], borderRadius: 6 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
    draw('cRisk', { type: 'doughnut', data: { labels: d.byRisk.map((r) => r.k), datasets: [{ data: d.byRisk.map((r) => r.n), backgroundColor: ['#0d9488', '#2563eb', '#d97706', '#e11d48'], borderWidth: 0 }] },
      options: { cutout: '60%', plugins: { legend: { position: 'bottom' } } } });

    const ACT = S.ACTIVITY_TYPES;
    R.$('#acts').innerHTML = d.activities.map((a) => `<a href="#/activities?type=${a.k}" class="card tile accent-${ACT[a.k].color}" style="color:inherit;padding:1rem">
      <span class="kpi-icon"><i class="fa-solid ${ACT[a.k].icon}"></i></span><h3>${R.esc(a.label)}</h3>
      <div class="tile-stats"><span><b>${a.total}</b>Total</span><span><b>${a.done}</b>Done</span><span><b class="${a.overdue ? 'text-danger' : ''}">${a.overdue}</b>Overdue</span></div></a>`).join('');
    R.$('#recent').innerHTML = d.recent.length ? `<div class="timeline">${d.recent.map((a) => `<div class="tl-item" style="--tl:var(--${a.action === 'CLOSE' ? 'success' : a.action === 'CREATE' ? 'primary' : 'warning'})">
      <div class="tl-head"><b>${R.esc(a.user_name || 'System')}</b> · ${R.esc(a.summary || a.action)}</div><div class="tl-time">${R.ago(a.created_at)}</div></div>`).join('')}</div>` : R.empty('No recent activity', '');
  }

  async function load() {
    R.$('#kpis').innerHTML = R.loading('Loading dashboard…');
    try {
      data = await R.api('/dashboard?' + R.qs({ ...filt(), granularity: gran }));
      R.$('#dashScope').textContent = data.scope === 'all' ? 'Pan-India real-time view of all investigations, risk and RCU activities.' : `Scoped to ${user.state} cases plus cross-state cases assigned to you.`;
      render();
    } catch (e) { R.$('#kpis').innerHTML = R.errorBox(e); }
  }

  ['#fType', '#fState', '#fFrom', '#fTo'].forEach((s) => R.$(s).addEventListener('change', load));
  R.$('#fReset').addEventListener('click', () => { ['#fType', '#fState', '#fFrom', '#fTo'].forEach((s) => { R.$(s).value = ''; }); load(); });
  R.$('#granChips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-g]'); if (!c) return;
    gran = c.dataset.g; R.$$('#granChips .chip').forEach((x) => x.classList.toggle('active', x === c)); load();
  });
  R.$('#kpis').addEventListener('click', (e) => { const c = e.target.closest('[data-href]'); if (c) location.href = c.dataset.href; });
  R.$('#printBtn').addEventListener('click', () => window.print());
  document.addEventListener('themechange', () => data && render());
  load();
})();
};

RCU_PAGES['analytics'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const user = await R.init({ page: 'analytics', title: 'Trend & Analytics' });
  const charts = {};
  let data = null;

  Object.values(S.INVESTIGATION_TYPES).forEach((t) => R.$('#anType').insertAdjacentHTML('beforeend', `<option value="${t.code}">${R.esc(t.label)}</option>`));
  R.getMasters().then((m) => m.states.forEach((s) => R.$('#anState').insertAdjacentHTML('beforeend', `<option>${R.esc(s)}</option>`)));
  const filt = () => ({ type: R.$('#anType').value, state: R.$('#anState').value, risk: R.$('#anRisk').value, from: R.$('#anFrom').value, to: R.$('#anTo').value });

  function draw(id, cfg) {
    if (charts[id]) charts[id].destroy();
    const th = R.chartTheme();
    Chart.defaults.color = th.text; Chart.defaults.borderColor = th.grid;
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { boxWidth: 12, usePointStyle: true } } } }, cfg.options || {});
    charts[id] = new Chart(document.getElementById(id), cfg);
  }

  function rankTable(el, rows, colLabel, filterKey) {
    if (!rows.length) { el.innerHTML = R.empty('No data', 'Adjust filters to see rankings.'); return; }
    el.innerHTML = `<div class="table-wrap" style="max-height:360px"><table class="data"><thead><tr>
      <th>#</th><th>${colLabel}</th><th class="num">Total</th><th class="num">Pending</th><th class="num">High/Crit</th><th class="num">SLA Breach</th><th class="num">Exposure</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="clickable" data-href="#/investigations?${R.qs({ ...filt(), [filterKey]: r.name })}">
        <td><b>${i + 1}</b></td>
        <td><div class="cell-main">${R.esc(r.name)}</div>${r.state ? `<div class="cell-sub">${R.esc(r.state)}</div>` : ''}</td>
        <td class="num"><b>${R.num(r.total)}</b></td>
        <td class="num">${R.num(r.open)}</td>
        <td class="num"><span class="${r.high_critical ? 'text-danger' : ''}">${R.num(r.high_critical)}</span></td>
        <td class="num"><span class="${r.sla_breached ? 'text-danger' : ''}">${R.num(r.sla_breached)}</span></td>
        <td class="num">${R.moneyShort(r.exposure)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  function render() {
    const d = data;
    const th = R.chartTheme();
    const h = d.hotspots;
    const card = (title, obj, cls, filterKey) => `<a href="#/investigations?${obj ? R.qs({ ...filt(), [filterKey]: obj.name }) : ''}" class="card hotspot-card ${cls}" style="color:inherit">
      <div class="hotspot-rank">${title}</div>
      <div class="hotspot-name">${obj ? R.esc(obj.name) : 'No data'}</div>
      <div class="hotspot-meta">${obj ? `<span><b>${obj.total}</b> cases</span><span><b>${obj.high_critical}</b> High/Crit</span><span><b>${R.moneyShort(obj.exposure)}</b> exp</span>` : '<span>-</span>'}</div></a>`;
    R.$('#anHotspots').innerHTML =
      card('Highest Occurring State', h.topState, 'danger', 'state') +
      card('Highest Occurring Branch', h.topBranch, 'warning', 'branch') +
      card('Highest Occurring DSA / Vendor', h.topDsa, 'purple', 'dsa') +
      card('Top Fraud Classification', h.topFraud, 'secondary', 'fraudType');

    draw('anTrendChart', {
      type: 'line',
      data: {
        labels: d.monthlyTrend.map((r) => r.label),
        datasets: [
          { label: 'Total Cases', data: d.monthlyTrend.map((r) => r.total), borderColor: th.palette[0], backgroundColor: 'rgba(37,99,235,.12)', fill: true, tension: .35 },
          { label: 'High / Critical Risk', data: d.monthlyTrend.map((r) => r.high_critical), borderColor: '#d97706', backgroundColor: 'rgba(217,119,6,.1)', fill: true, tension: .35 },
          { label: 'Escalated', data: d.monthlyTrend.map((r) => r.escalated), borderColor: '#e11d48', tension: .35 }
        ]
      },
      options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, interaction: { mode: 'index', intersect: false } }
    });

    const dsas = d.byDsa.slice(0, 10);
    draw('anDsaChart', {
      type: 'bar',
      data: { labels: dsas.map((r) => r.name), datasets: [
        { label: 'Total Cases', data: dsas.map((r) => r.total), backgroundColor: th.palette[4], borderRadius: 6 },
        { label: 'High / Critical', data: dsas.map((r) => r.high_critical), backgroundColor: th.palette[3], borderRadius: 6 }
      ] },
      options: { indexAxis: 'y', scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
        onClick: (e, el) => { if (el[0]) location.href = '#/investigations?' + R.qs({ ...filt(), dsa: dsas[el[0].index].name }); } }
    });

    const sts = d.byState.slice(0, 10);
    draw('anStateRiskChart', {
      type: 'bar',
      data: { labels: sts.map((r) => r.name), datasets: [
        { label: 'Critical', data: sts.map((r) => r.critical), backgroundColor: '#e11d48' },
        { label: 'High', data: sts.map((r) => r.high), backgroundColor: '#d97706' },
        { label: 'Medium', data: sts.map((r) => r.medium), backgroundColor: '#2563eb' },
        { label: 'Low', data: sts.map((r) => r.low), backgroundColor: '#0d9488' }
      ] },
      options: { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } }
    });

    const brExp = d.byBranch.slice().sort((a, b) => b.exposure - a.exposure).slice(0, 10);
    draw('anBranchExpChart', {
      type: 'bar',
      data: { labels: brExp.map((r) => r.name), datasets: [{ label: 'Exposure (₹)', data: brExp.map((r) => r.exposure), backgroundColor: th.palette[1], borderRadius: 6 }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
    });

    rankTable(R.$('#anStateTable'), d.byState, 'State', 'state');
    rankTable(R.$('#anBranchTable'), d.byBranch, 'Branch', 'branch');
    rankTable(R.$('#anDsaTable'), d.byDsa, 'DSA / Vendor', 'dsa');
    rankTable(R.$('#anFraudTable'), d.byFraud, 'Fraud Classification', 'fraudType');
  }

  async function load() {
    R.$('#anHotspots').innerHTML = R.loading('Computing risk hotspots…');
    try {
      data = await R.api('/analytics?' + R.qs(filt()));
      R.$('#anScope').textContent = data.scope === 'all'
        ? `Pan-India Risk Hotspot Analytics across ${R.num(data.totalCases)} cases.`
        : `Risk Hotspot Analytics scoped to ${user.state} + your assigned cases (${R.num(data.totalCases)} cases).`;
      render();
    } catch (e) { R.$('#anHotspots').innerHTML = R.errorBox(e); }
  }

  ['#anType', '#anState', '#anRisk', '#anFrom', '#anTo'].forEach((s) => R.$(s).addEventListener('change', load));
  R.$('#anReset').addEventListener('click', () => { ['#anType', '#anState', '#anRisk', '#anFrom', '#anTo'].forEach((s) => { R.$(s).value = ''; }); load(); });
  R.$('#anPrint').addEventListener('click', () => window.print());
  R.$('#anExport').addEventListener('click', (e) => R.download('/analytics?' + R.qs({ ...filt(), format: 'xlsx' }), e.currentTarget));
  document.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-href]'); if (tr) location.href = tr.dataset.href; });
  document.addEventListener('themechange', () => data && render());
  load();
})();
};

RCU_PAGES['investigations'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const user = await R.init({ page: 'investigations', title: 'Case Management' });
  if (user.role === 'EXECUTIVE') R.$('#scopeNote').textContent = `Showing all ${user.state} cases plus cross-state cases assigned to you.`;
  else R.$('#scopeNote').textContent = 'Pan-India Case Repository: search, filter, assign cross-state, escalate and track every investigation.';

  const FIELDS = ['q', 'type', 'risk', 'branch', 'state', 'assignedTo', 'from', 'to'];
  const state = Object.assign({ status: '', sort: 'created_at', dir: 'desc', page: 1 }, R.params());
  state.page = Number(state.page) || 1;

  Object.values(S.INVESTIGATION_TYPES).forEach((t) => R.$('#type').insertAdjacentHTML('beforeend', `<option value="${t.code}">${R.esc(t.short)}</option>`));
  S.RISK_LEVELS.forEach((r) => R.$('#risk').insertAdjacentHTML('beforeend', `<option>${r}</option>`));
  const [m, users] = await Promise.all([R.getMasters(), R.api('/users/lookup').catch(() => [])]);
  m.branches.forEach((b) => R.$('#branch').insertAdjacentHTML('beforeend', `<option>${R.esc(b.name)}</option>`));
  m.states.forEach((s) => R.$('#state').insertAdjacentHTML('beforeend', `<option>${R.esc(s)}</option>`));
  users.forEach((u) => R.$('#assignedTo').insertAdjacentHTML('beforeend', `<option value="${u.id}">${R.esc(u.name)} (${R.esc(u.state || S.ROLES[u.role])})</option>`));
  FIELDS.forEach((f) => { if (state[f]) R.$('#' + f).value = state[f]; });

  const query = (extra) => R.qs({ ...Object.fromEntries(FIELDS.map((f) => [f, state[f] || ''])), status: state.status, fraudType: state.fraudType || '',
    dsa: state.dsa || '', minAge: state.minAge || '', escalated: state.escalated || '', sort: state.sort, dir: state.dir, ...extra });

  function renderExtra() {
    const tags = [];
    if (state.fraudType) tags.push(['fraudType', 'Fraud type: ' + state.fraudType]);
    if (state.dsa) tags.push(['dsa', 'DSA/Vendor: ' + state.dsa]);
    if (state.minAge) tags.push(['minAge', `Older than ${state.minAge} days`]);
    if (state.escalated) tags.push(['escalated', 'Escalated only']);
    R.$('#activeExtra').innerHTML = tags.map(([k, l]) => `<span class="chip active" data-clear="${k}">${R.esc(l)} <i class="fa-solid fa-xmark"></i></span>`).join(' ');
    R.$('#activeExtra').classList.toggle('hidden', !tags.length);
  }
  R.$('#activeExtra').addEventListener('click', (e) => { const c = e.target.closest('[data-clear]'); if (c) { delete state[c.dataset.clear]; state.page = 1; load(); } });

  const th = (key, label, cls) => `<th class="${key ? 'sortable' : ''} ${cls || ''}" ${key ? `data-sort="${key}"` : ''}>${label}${state.sort === key ? ` <i class="fa-solid fa-arrow-${state.dir === 'asc' ? 'up' : 'down'}-short"></i>` : ''}</th>`;

  async function load() {
    RCU.setQuery(query({ page: state.page }));
    renderExtra();
    R.$('#list').innerHTML = R.loading('Loading cases…');
    try {
      const d = await R.api('/investigations?' + query({ page: state.page, pageSize: 25 }));
      const sm = d.summary;
      const chips = [['', 'All', sm.n], ['Pending', 'Pending', sm.open + sm.review], ['Open', 'Open', sm.open], ['Under Review', 'Under Review', sm.review], ['Closed', 'Closed', sm.closed]];
      R.$('#statusChips').innerHTML = chips.map(([v, l, n]) => `<span class="chip ${state.status === v ? 'active' : ''}" data-status="${v}">${l}<span class="n">${R.num(n)}</span></span>`).join('') +
        `<span class="chip" style="border-color:var(--danger);color:var(--danger)" data-risk="High+"><i class="fa-solid fa-fire"></i> High risk active <span class="n">${R.num(sm.high_risk)}</span></span>`;
      if (!d.rows.length) { R.$('#list').innerHTML = R.empty('No cases found', 'Try changing the filters or search text.', 'fa-folder-open'); R.$('#pager').innerHTML = ''; return; }
      R.$('#list').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr>
        ${th('case_no', 'Case No')}${th('', 'Type')}${th('subject_name', 'Customer / Subject')}${th('branch', 'Branch')}${th('', 'Fraud Type')}
        ${th('risk_level', 'Risk / SLA')}${th('', 'Exposure', 'num')}${th('status', 'Status')}${th('', 'Assigned To')}${th('created_at', 'Created')}${th('age_days', 'Age', 'num')}</tr></thead><tbody>
        ${d.rows.map((c) => `<tr class="clickable" data-id="${c.id}">
          <td><a class="case-link" href="#/investigation?id=${c.id}">${R.esc(c.case_no)}</a>${c.escalated ? ' <i class="fa-solid fa-flag text-danger" title="Escalated"></i>' : ''}
            ${c.cross_state ? '<div><span class="badge badge-cross" title="Cross-state assignment"><i class="fa-solid fa-globe"></i> Cross-State</span></div>' : ''}</td>
          <td class="nowrap">${R.esc(R.typeLabel(c.inv_type))}</td>
          <td><div class="cell-main">${R.esc(c.subject_name)}</div><div class="cell-sub">${R.esc(c.lan || '')}${c.dsa_vendor ? ' · ' + R.esc(c.dsa_vendor) : ''}</div></td>
          <td><div>${R.esc(c.branch || '-')}</div><div class="cell-sub">${R.esc(c.state || '')}</div></td>
          <td>${R.esc(c.fraud_type || '-')}</td><td>${R.riskBadge(c.risk_level)}<div class="mt-1">${c.status !== 'Closed' ? R.slaBadge(c.sla_status) : ''}</div></td>
          <td class="num">${c.exposure_amount != null ? R.moneyShort(c.exposure_amount) : '-'}</td>
          <td>${R.statusBadge(c.status)}</td><td>${c.assigned_name ? R.esc(c.assigned_name) : '<span class="badge">Unassigned</span>'}</td>
          <td class="nowrap">${R.date(c.created_at)}</td>
          <td class="num"><span class="${c.status !== 'Closed' && c.age_days > 30 ? 'text-danger' : ''}">${c.age_days}d</span></td></tr>`).join('')}
        </tbody></table></div>`;
      R.pager(R.$('#pager'), { page: d.page, pageSize: d.pageSize, total: d.total }, (p) => { state.page = p; load(); });
    } catch (e) { R.$('#list').innerHTML = R.errorBox(e); }
  }

  R.$('#statusChips').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    if (c.dataset.risk) { state.risk = 'High+'; state.status = 'Pending'; R.$('#risk').value = 'High+'; } else state.status = c.dataset.status;
    state.page = 1; load();
  });
  R.$('#list').addEventListener('click', (e) => {
    const s = e.target.closest('th[data-sort]');
    if (s) { state.dir = state.sort === s.dataset.sort && state.dir === 'desc' ? 'asc' : 'desc'; state.sort = s.dataset.sort; return load(); }
    const tr = e.target.closest('tr[data-id]'); if (tr && !e.target.closest('a')) location.href = '#/investigation?id=' + tr.dataset.id;
  });
  FIELDS.filter((f) => f !== 'q').forEach((f) => R.$('#' + f).addEventListener('change', (e) => { state[f] = e.target.value; state.page = 1; load(); }));
  R.$('#q').addEventListener('input', R.debounce((e) => { state.q = e.target.value.trim(); state.page = 1; load(); }, 350));
  R.$('#reset').addEventListener('click', () => { location.href = '#/investigations'; });
  R.$('#exportBtn').addEventListener('click', (e) => R.download('/investigations?' + query({ format: 'xlsx' }), e.currentTarget));
  load();
})();
};

RCU_PAGES['investigation-new'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const user = await R.init({ page: 'new-case', title: 'New Investigation' });
  const masters = await R.getMasters();
  const TYPES = S.INVESTIGATION_TYPES;
  const colors = { PRE: 'primary', POST: 'secondary', EMP: 'purple', CC: 'warning', WB: 'danger' };
  let type = null;
  let ctl = null;
  const draftKey = () => `rcu_draft_${user.id}_${type}`;

  R.$('#typeTiles').innerHTML = Object.values(TYPES).map((t) => `<div class="card tile accent-${colors[t.code]}" data-type="${t.code}">
    <span class="kpi-icon"><i class="fa-solid ${t.icon}"></i></span><h3>${R.esc(t.label)}</h3><p>${R.esc(t.desc)}</p>
    ${t.confidential ? '<span class="badge badge-danger"><i class="fa-solid fa-lock"></i> Confidential</span>' : ''}</div>`).join('');

  if (user.role !== 'EXECUTIVE') {
    const users = await R.api('/users/lookup');
    R.$('#assignTo').innerHTML = users.map((u) => `<option value="${u.id}" ${u.id === user.id ? 'selected' : ''}>${R.esc(u.name)} (${R.esc(u.emp_id)} · ${R.esc(u.state || S.ROLES[u.role])})</option>`).join('');
    R.$('#assignWrap').classList.remove('hidden');
  }

  function loadDraft() { try { return JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch (e) { return null; } }
  const saveDraft = R.debounce(() => { try { localStorage.setItem(draftKey(), JSON.stringify(ctl.getValues())); } catch (e) { /* ignore */ } }, 600);

  function pick(code) {
    type = code;
    const t = TYPES[code];
    R.$$('#typeTiles .tile').forEach((el) => el.classList.toggle('selected', el.dataset.type === code));
    R.$('#typeIcon').className = `kpi-icon accent-${colors[code]}`;
    R.$('#typeIcon').innerHTML = `<i class="fa-solid ${t.icon}"></i>`;
    R.$('#typeTitle').textContent = t.label;
    R.$('#typeDesc').textContent = t.desc;
    const draft = loadDraft();
    ctl = RCUForms.renderForm(R.$('#invForm'), t, { values: draft || { detection_date: S.todayISO() }, branches: masters.branches, stepper: true, onChange: saveDraft });
    R.$('#draftNote').innerHTML = draft ? '<i class="fa-solid fa-clock-rotate-left"></i> Restored your unsaved draft' : '<i class="fa-solid fa-floppy-disk"></i> Draft auto-saved on this computer';
    R.$('#formArea').classList.remove('hidden');
    R.$('#alertBox').classList.add('hidden');
    RCU.setQuery('type=' + code);
    R.$('#formArea').scrollIntoView({ behavior: 'smooth' });
  }

  R.$('#typeTiles').addEventListener('click', (e) => { const t = e.target.closest('[data-type]'); if (t) pick(t.dataset.type); });
  R.$('#cancelBtn').addEventListener('click', () => { location.href = '#/investigations'; });
  R.$('#discardBtn').addEventListener('click', async () => {
    if (!(await R.confirmDialog({ title: 'Discard draft?', message: 'All values entered on this form will be cleared.', confirmText: 'Discard', danger: true }))) return;
    try { localStorage.removeItem(draftKey()); } catch (e) { /* ignore */ }
    pick(type);
  });

  R.$('#saveBtn').addEventListener('click', async () => {
    const box = R.$('#alertBox');
    box.classList.add('hidden');
    if (!ctl.validate('save')) { box.textContent = 'Please fill the highlighted fields.'; box.classList.remove('hidden'); return ctl.focusFirstError(); }
    const btn = R.$('#saveBtn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Saving…';
    try {
      const body = { type, values: ctl.getValues() };
      if (user.role !== 'EXECUTIVE') body.assignedTo = Number(R.$('#assignTo').value);
      const r = await R.api('/investigations', { method: 'POST', body });
      try { localStorage.removeItem(draftKey()); } catch (e) { /* ignore */ }
      R.toast('Case created', r.caseNo, 'success');
      setTimeout(() => { location.href = '#/investigation?id=' + r.id + '&created=1'; }, 500);
    } catch (e) {
      if (e.body && e.body.errors) { ctl.setErrors(e.body.errors); ctl.focusFirstError(); }
      box.textContent = e.message; box.classList.remove('hidden');
      btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Create Case';
    }
  });

  const pre = R.params().type;
  if (pre && TYPES[pre]) pick(pre);
})();
};

RCU_PAGES['investigation'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const user = await R.init({ page: 'investigations', title: 'Case' });
  const id = Number(R.params().id);
  const masters = await R.getMasters();
  let data = null;
  let editCtl = null;

  if (!id) { R.$('#caseBody').innerHTML = R.empty('No case selected', 'Open a case from Case Management.'); return; }

  async function load() {
    try {
      data = await R.api('/investigations/' + id);
    } catch (e) { R.$('#caseTitle').textContent = 'Case unavailable'; R.$('#caseBody').innerHTML = R.errorBox(e); R.$('#actions').innerHTML = ''; return; }
    render();
  }

  function render() {
    const c = data.case;
    const p = data.permissions;
    const t = S.INVESTIGATION_TYPES[c.inv_type];
    document.title = c.case_no + ' · AegisRCU';
    R.$('#crumb').textContent = c.case_no;
    R.$('#caseTitle').innerHTML = `${R.esc(c.case_no)} <span class="badge" style="vertical-align:middle"><i class="fa-solid ${t.icon}"></i> ${R.esc(t.short)}</span>
      ${t.confidential ? '<span class="badge badge-danger" style="vertical-align:middle"><i class="fa-solid fa-lock"></i> Confidential</span>' : ''}`;
    R.$('#caseSub').textContent = `${c.subject_name}${c.lan ? ' · ' + c.lan : ''}${c.dsa_vendor ? ' · ' + c.dsa_vendor : ''}`;

    const btn = (show, id2, cls, icon, label) => show ? `<button class="btn ${cls}" id="${id2}"><i class="fa-solid ${icon}"></i> ${label}</button>` : '';
    R.$('#actions').innerHTML = [
      btn(true, 'aPrint', 'btn-secondary', 'fa-print', 'Print'),
      btn(p.canEscalate, 'aEscalate', 'btn-danger', 'fa-flag', 'Escalate & Email'),
      btn(p.canAssign, 'aAssign', 'btn-secondary', 'fa-user-pen', 'Assign'),
      btn(p.canEdit, 'aEdit', 'btn-secondary', 'fa-pen-to-square', 'Edit'),
      btn(p.canSendBack, 'aSendBack', 'btn-warning', 'fa-rotate-left', 'Send Back'),
      btn(p.canSubmit, 'aSubmit', 'btn-primary', 'fa-paper-plane', 'Submit for Review'),
      btn(p.canClose, 'aClose', 'btn-success', 'fa-circle-check', 'Close Case'),
      btn(p.canReopen, 'aReopen', 'btn-warning', 'fa-folder-open', 'Reopen'),
      btn(p.canDelete, 'aDelete', 'btn-ghost text-danger', 'fa-trash', '')
    ].join('');

    const steps = ['Open', 'Under Review', 'Closed'];
    const cur = steps.indexOf(c.status);
    R.$('#banner').innerHTML = `<div class="case-banner">
      <div class="flex flex-wrap">${R.statusBadge(c.status)} ${R.riskBadge(c.risk_level)} ${c.status !== 'Closed' ? R.slaBadge(c.sla_status) : ''}
        ${c.escalated ? '<span class="badge badge-solid"><i class="fa-solid fa-flag"></i> Escalated</span>' : ''}
        ${c.cross_state ? '<span class="badge badge-cross"><i class="fa-solid fa-globe"></i> Cross-State Assigned</span>' : ''}</div>
      <div class="workflow">${steps.map((s, i) => `<div class="wf-step ${i < cur || c.status === 'Closed' ? 'done' : i === cur ? 'current' : ''}"><span class="dot">${i < cur || c.status === 'Closed' ? '<i class="fa-solid fa-check"></i>' : i + 1}</span>${s}</div>${i < 2 ? '<span class="wf-line"></span>' : ''}`).join('')}</div>
      </div>
      <div class="case-banner mt-2"><div class="meta">
        <span>Branch / State<b>${R.esc(c.branch || '-')}${c.state ? ', ' + R.esc(c.state) : ''}</b></span>
        <span>Fraud Type<b>${R.esc(c.fraud_type || '-')}</b></span>
        <span>Assigned To<b>${c.assigned_name ? R.esc(c.assigned_name) + (c.assigned_state ? ` (${R.esc(c.assigned_state)})` : '') : '<span class="text-danger">Unassigned</span>'}</b></span>
        <span>Created<b>${R.date(c.created_at)} · ${R.esc(c.created_name)}</b></span>
        <span>Age / SLA<b class="${c.sla_status === 'Breached' ? 'text-danger' : ''}">${c.age_days}d / ${c.sla_days}d</b></span>
        <span>Exposure<b>${R.money(c.exposure_amount)}</b></span>
        <span>Loss<b>${R.money(c.loss_amount)}</b></span>
        <span>Last Updated<b>${R.ago(c.updated_at)}${c.updated_name ? ' · ' + R.esc(c.updated_name) : ''}</b></span>
      </div></div>`;

    R.$('#closureBox').innerHTML = c.status === 'Closed' ? `<div class="alert alert-info"><i class="fa-solid fa-lock"></i><div><b>Closed on ${R.date(c.closed_at)} by ${R.esc(c.closed_by_name || '-')}</b>
      <div style="white-space:pre-wrap">${R.esc(c.closure_remarks || '')}</div></div></div>` : '';

    const { errors } = S.validate(t, c.details, 'close');
    const missing = Object.keys(errors).map((k) => S.allFields(t).find((f) => f.k === k).label);
    R.$('#readiness').innerHTML = c.status !== 'Closed' && missing.length
      ? `<div class="alert alert-warning"><i class="fa-solid fa-list-check"></i><div><b>${missing.length} field(s) needed before this case can be submitted or closed:</b> ${missing.map(R.esc).join(', ')}</div></div>`
      : c.status === 'Open' ? '<div class="alert alert-info"><i class="fa-solid fa-circle-check"></i><div>All closure fields are complete. You can submit this case for Central RCU Reviewer review.</div></div>' : '';

    R.$('#detailView').innerHTML = RCUForms.renderDetails(t, c.details);
    renderEvidence();
    R.$('#uploadCard').classList.toggle('hidden', !p.canUploadEvidence);
  }

  R.$('#evCat').innerHTML = '<option value="">Select category</option>' + S.EVIDENCE_CATEGORIES.map((c) => `<option>${R.esc(c)}</option>`).join('');
  function renderEvidence() {
    const ev = data.evidence;
    R.$('#evCount').textContent = ev.length;
    const icon = (n) => /\.pdf$/i.test(n) ? 'fa-file-pdf' : /\.(jpe?g|png|gif|webp)$/i.test(n) ? 'fa-file-image' : /\.(xlsx?|csv)$/i.test(n) ? 'fa-file-excel'
      : /\.(docx?)$/i.test(n) ? 'fa-file-word' : /\.(mp3|wav|m4a)$/i.test(n) ? 'fa-file-audio' : /\.(mp4|mov)$/i.test(n) ? 'fa-file-video' : 'fa-file';
    const size = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
    R.$('#evList').innerHTML = ev.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Document</th><th>Category</th><th>File</th><th>Uploaded</th><th></th></tr></thead><tbody>
      ${ev.map((e) => `<tr><td><div class="flex"><span class="file-icon"><i class="fa-solid ${icon(e.original_name)}"></i></span><b>${R.esc(e.doc_name)}</b></div></td>
        <td><span class="badge">${R.esc(e.category)}</span></td><td><div>${R.esc(e.original_name)}</div><div class="cell-sub">${size(e.size_bytes)}</div></td>
        <td><div>${R.esc(e.uploaded_by)}</div><div class="cell-sub">${R.dateTime(e.created_at)}</div></td>
        <td class="nowrap"><button class="icon-btn" title="Download" data-dl="${e.id}"><i class="fa-solid fa-download"></i></button>
        ${data.case.status !== 'Closed' && (user.role !== 'EXECUTIVE' || e.created_by === user.id) ? `<button class="icon-btn" title="Remove" data-rm="${e.id}"><i class="fa-solid fa-trash text-danger"></i></button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>` : R.empty('No evidence uploaded yet', 'KYC, application forms, reports, photos, recordings and emails can be added here.', 'fa-paperclip');
  }
  const fileInput = R.$('#evFile');
  const drop = R.$('#drop');
  fileInput.addEventListener('change', () => { R.$('#dropText').textContent = fileInput.files[0] ? fileInput.files[0].name : 'Choose or drop a file'; });
  ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drag'); }));
  drop.addEventListener('drop', (e) => { if (e.dataTransfer.files[0]) { fileInput.files = e.dataTransfer.files; fileInput.dispatchEvent(new Event('change')); } });
  R.$('#evUpload').addEventListener('click', async (e) => {
    const name = R.$('#evName').value.trim(), cat = R.$('#evCat').value, file = fileInput.files[0];
    if (!name || !cat || !file) return R.toast('Missing details', 'Document name, category and file are required', 'warning');
    const fd = new FormData();
    fd.append('docName', name); fd.append('category', cat); fd.append('file', file);
    const b = e.currentTarget; b.disabled = true; b.innerHTML = '<span class="spinner"></span> Uploading…';
    try {
      await R.api(`/investigations/${id}/evidence`, { method: 'POST', body: fd });
      R.toast('Evidence uploaded', name, 'success');
      R.$('#evName').value = ''; R.$('#evCat').value = ''; fileInput.value = ''; R.$('#dropText').textContent = 'Choose or drop a file';
      await load(); showTab('evidence');
    } catch (err) { R.errorToast(err, 'Upload failed'); } finally { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-upload"></i> Upload'; }
  });
  R.$('#evList').addEventListener('click', async (e) => {
    const dl = e.target.closest('[data-dl]');
    if (dl) { try { R.saveFile(await R.api(`/investigations/${id}/evidence/${dl.dataset.dl}/download`)); } catch (err) { R.errorToast(err, 'Download failed'); } return; }
    const b = e.target.closest('[data-rm]'); if (!b) return;
    if (!(await R.confirmDialog({ title: 'Remove evidence?', message: 'The document will be hidden from this case. The removal is recorded in the audit trail.', confirmText: 'Remove', danger: true }))) return;
    try { await R.api(`/investigations/${id}/evidence/${b.dataset.rm}`, { method: 'DELETE', body: {} }); R.toast('Evidence removed', '', 'success'); await load(); showTab('evidence'); } catch (err) { R.errorToast(err); }
  });

  const ACTION_COLOR = { CREATE: 'primary', CLOSE: 'success', REOPEN: 'warning', SENT_BACK: 'warning', ESCALATE: 'danger', EMAIL_SENT: 'danger', ASSIGN: 'secondary',
    SUBMIT_FOR_REVIEW: 'purple', EVIDENCE_UPLOAD: 'secondary', EVIDENCE_REMOVED: 'danger', DELETE: 'danger' };
  async function loadTimeline() {
    R.$('#timeline').innerHTML = R.loading();
    try {
      const d = await R.api(`/investigations/${id}/timeline`);
      const t = S.INVESTIGATION_TYPES[data.case.inv_type];
      const label = (k) => (S.allFields(t).find((f) => f.k === k) || { label: k }).label;
      const short = (v) => { const s = v == null ? '—' : String(v); return s.length > 80 ? s.slice(0, 80) + '…' : s; };
      R.$('#timeline').innerHTML = d.rows.length ? `<div class="timeline">${d.rows.map((a) => {
        const ch = a.details && a.details.changes ? Object.entries(a.details.changes) : [];
        const extra = a.details && (a.details.remarks || a.details.reason);
        return `<div class="tl-item" style="--tl:var(--${ACTION_COLOR[a.action] || 'primary'})">
          <div class="tl-head"><b>${R.esc(a.user_name || 'System')}</b> · ${R.esc(a.summary || a.action)}</div>
          <div class="tl-time">${R.dateTime(a.created_at)} · ${R.esc(a.action.replace(/_/g, ' '))}</div>
          ${ch.length ? `<div class="tl-detail">${ch.map(([k, v]) => `<div><b>${R.esc(label(k))}:</b> ${R.esc(short(v.from))} → ${R.esc(short(v.to))}</div>`).join('')}</div>` : ''}
          ${extra && !ch.length ? `<div class="tl-detail">${R.esc(extra)}</div>` : ''}</div>`;
      }).join('')}</div>` : R.empty('No history', '');
    } catch (e) { R.$('#timeline').innerHTML = R.errorBox(e); }
  }

  function showTab(name) {
    R.$$('#tabs .tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    R.$$('[data-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== name));
    if (name === 'timeline') loadTimeline();
  }
  R.$('#tabs').addEventListener('click', (e) => { const t = e.target.closest('.tab'); if (t) showTab(t.dataset.tab); });

  function startEdit() {
    const c = data.case;
    showTab('details');
    R.$('#detailView').classList.add('hidden'); R.$('#readiness').classList.add('hidden');
    R.$('#editArea').classList.remove('hidden'); R.$('#editAlert').classList.add('hidden');
    editCtl = RCUForms.renderForm(R.$('#editForm'), S.INVESTIGATION_TYPES[c.inv_type], { values: c.details, branches: masters.branches, stepper: true });
    R.$('#editArea').scrollIntoView({ behavior: 'smooth' });
  }
  function stopEdit() { R.$('#detailView').classList.remove('hidden'); R.$('#readiness').classList.remove('hidden'); R.$('#editArea').classList.add('hidden'); }
  R.$('#cancelEdit').addEventListener('click', stopEdit);
  R.$('#saveEdit').addEventListener('click', async () => {
    const al = R.$('#editAlert');
    al.classList.add('hidden');
    if (!editCtl.validate('save')) { al.textContent = 'Please fill the highlighted fields.'; al.classList.remove('hidden'); return editCtl.focusFirstError(); }
    const b = R.$('#saveEdit'); b.disabled = true;
    try {
      await R.api('/investigations/' + id, { method: 'PUT', body: { values: editCtl.getValues(), updatedAt: data.case.updated_at } });
      R.toast('Case updated', data.case.case_no, 'success');
      stopEdit(); await load();
    } catch (e) {
      if (e.body && e.body.errors) { editCtl.setErrors(e.body.errors); editCtl.focusFirstError(); }
      al.textContent = e.message; al.classList.remove('hidden');
    } finally { b.disabled = false; }
  });

  async function act(path, body, okMsg) {
    try {
      const res = await R.api(`/investigations/${id}/${path}`, { method: 'POST', body: body || {} });
      if (path === 'escalate' && res.emailSentTo) {
        R.toast('Escalated & Email Sent', `To: ${res.emailSentTo.join(', ')} | CC: ${res.emailCc.join(', ')}`, 'warning');
      } else {
        R.toast(okMsg, data.case.case_no, 'success');
      }
      await load();
    } catch (e) { R.errorToast(e); if (e.body && e.body.errors) startEdit(), editCtl.setErrors(e.body.errors), editCtl.focusFirstError(); }
  }
  R.$('#actions').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const c = data.case;
    switch (b.id) {
      case 'aPrint': window.print(); break;
      case 'aEdit': startEdit(); break;
      case 'aSubmit':
        if (await R.confirmDialog({ title: 'Submit for review?', message: 'The case will move to Under Review and Central RCU Reviewers will be notified.', confirmText: 'Submit' })) act('submit', {}, 'Submitted for review');
        break;
      case 'aSendBack': { const r = await R.confirmDialog({ title: 'Send back to investigator', message: 'The case returns to Open and an email notification is sent with L1 Manager in CC.', input: true, inputLabel: 'What needs to be done?', confirmText: 'Send Back' }); if (r) act('send-back', { remarks: r }, 'Case sent back'); break; }
      case 'aClose': { const r = await R.confirmDialog({ title: 'Close this case', message: 'Closing locks the case and sends a closure email to the investigator with L1 Manager in CC.', input: true, inputLabel: 'Closure remarks', confirmText: 'Close Case' }); if (r) act('close', { remarks: r }, 'Case closed'); break; }
      case 'aReopen': { const r = await R.confirmDialog({ title: 'Reopen case', message: 'The case returns to Open.', input: true, inputLabel: 'Reason for reopening', confirmText: 'Reopen' }); if (r) act('reopen', { reason: r }, 'Case reopened'); break; }
      case 'aEscalate': { const r = await R.confirmDialog({ title: 'Escalate Case & Trigger Email', message: `An escalation email will be sent to ${c.assigned_name || 'the case creator'} with CC to Central RCU Reviewers and their L1 Reporting Manager.`, input: true, inputLabel: 'Reason for escalation', confirmText: 'Escalate & Send Email', danger: true }); if (r) act('escalate', { reason: r }, 'Case escalated'); break; }
      case 'aDelete': { const r = await R.confirmDialog({ title: 'Delete case', message: 'The case will be hidden from all users. It stays in the database and audit log.', input: true, inputLabel: 'Reason for deletion', confirmText: 'Delete', danger: true });
        if (r) { try { await R.api('/investigations/' + id, { method: 'DELETE', body: { reason: r } }); location.href = '#/investigations'; } catch (err) { R.errorToast(err); } } break; }
      case 'aAssign': {
        const users = await R.api('/users/lookup');
        const m = R.modal({ title: 'Assign / Reassign Investigator', icon: 'fa-user-pen',
          body: `<p class="text-secondary mb-2">Case State: <b>${R.esc(c.state || '-')}</b>. Assigning an RCU User from another state grants them cross-state access and triggers an assignment email (CC: L1 Manager &amp; Reviewers).</p>
            <div class="field"><label>Investigator</label><select id="asSel">${users.map((u) => `<option value="${u.id}" ${u.id === c.assigned_to ? 'selected' : ''}>${R.esc(u.name)} (${R.esc(u.emp_id)} · ${R.esc(u.state || '-')} · ${R.esc(S.ROLES[u.role])})</option>`).join('')}</select></div>`,
          foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" id="asOk">Assign</button>' });
        m.$('#asOk').addEventListener('click', () => { const v = Number(m.$('#asSel').value); m.close(); act('assign', { userId: v }, 'Investigator assigned'); });
        break;
      }
      default:
    }
  });

  await load();
  if (R.params().created) R.toast('Next step', 'Upload evidence and complete findings / RCA, then submit for review.', 'info');
})();
};

RCU_PAGES['activities'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const user = await R.init({ page: 'activities', title: 'Activity Management' });
  const masters = await R.getMasters();
  const TYPES = S.ACTIVITY_TYPES;
  const st = { type: R.params().type || '', page: 1 };

  S.ACTIVITY_STATUSES.forEach((s) => R.$('#status').insertAdjacentHTML('beforeend', `<option>${s}</option>`));
  masters.branches.forEach((b) => R.$('#branch').insertAdjacentHTML('beforeend', `<option>${R.esc(b.name)}</option>`));

  async function loadHub() {
    let sum = {};
    try { sum = await R.api('/activities/summary'); } catch (e) { R.errorToast(e); }
    R.$('#hub').innerHTML = `<a href="#/investigations" class="card tile accent-danger" style="color:inherit"><span class="kpi-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
        <h3>Investigation</h3><p>Fraud case management - opens Case Management.</p><div class="tile-stats"><span><b><i class="fa-solid fa-arrow-right"></i></b>Open</span></div></a>` +
      Object.values(TYPES).map((t) => { const s = sum[t.code] || {}; return `<div class="card tile accent-${t.color} ${st.type === t.code ? 'selected' : ''}" data-type="${t.code}">
        <span class="kpi-icon"><i class="fa-solid ${t.icon}"></i></span><h3>${R.esc(t.label)}</h3><p>${R.esc(t.desc)}</p>
        <div class="tile-stats"><span><b>${s.total || 0}</b>Total</span><span><b>${(s.Planned || 0) + (s['In Progress'] || 0)}</b>Pending</span>
        <span><b class="${s.overdue ? 'text-danger' : ''}">${s.overdue || 0}</b>Overdue</span></div></div>`; }).join('') +
      `<div class="card tile disabled accent-purple"><span class="kpi-icon"><i class="fa-solid fa-coins"></i></span><h3>Costing</h3><p>Planned for Phase 2.</p>
        <div class="tile-stats"><span class="badge">Coming soon</span></div></div>`;
  }

  function selectType(code) {
    st.type = code; st.page = 1;
    R.$$('#hub [data-type]').forEach((el) => el.classList.toggle('selected', el.dataset.type === code));
    const t = TYPES[code];
    R.$('#listTitle').innerHTML = `<i class="fa-solid ${t.icon}"></i>${R.esc(t.label)} Register`;
    R.$('#newBtn').innerHTML = `<i class="fa-solid fa-plus"></i> New ${R.esc(t.label)}`;
    R.$('#listCard').classList.remove('hidden');
    RCU.setQuery('type=' + code);
    loadList();
    R.$('#listCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const query = (extra) => R.qs({ type: st.type, q: R.$('#q').value.trim(), status: R.$('#status').value, branch: R.$('#branch').value,
    from: R.$('#from').value, to: R.$('#to').value, overdue: R.$('#overdue').checked ? 'true' : '', ...extra });

  const EXTRA = {
    TRAINING: [['trainer', 'Trainer'], ['participants_attended', 'Attended']],
    SEEDING: [['seed_type', 'Seed Type'], ['result', 'Result']],
    AUDIT: [['total_observations', 'Obs.'], ['critical_observations', 'Critical']],
    HYGIENE: [['exceptions_found', 'Exceptions'], ['compliance_score', 'Score %']]
  };

  async function loadList() {
    R.$('#list').innerHTML = R.loading();
    try {
      const d = await R.api('/activities?' + query({ page: st.page, pageSize: 20 }));
      if (!d.rows.length) { R.$('#list').innerHTML = R.empty('Nothing recorded yet', `Click "New ${TYPES[st.type].label}" to add the first entry.`, TYPES[st.type].icon); R.$('#pager').innerHTML = ''; return; }
      const ex = EXTRA[st.type];
      R.$('#list').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>Number</th><th>Title</th><th>Branch</th><th>Date</th><th>Due</th>
        ${ex.map((x) => `<th>${x[1]}</th>`).join('')}<th>Status</th><th>Owner</th></tr></thead><tbody>
        ${d.rows.map((a) => `<tr class="clickable" data-id="${a.id}"><td><span class="case-link">${R.esc(a.activity_no)}</span></td>
          <td class="cell-main">${R.esc(a.title)}</td><td>${R.esc(a.branch || '-')}<div class="cell-sub">${R.esc(a.state || '')}</div></td>
          <td class="nowrap">${R.date(a.activity_date)}</td><td class="nowrap ${a.overdue ? 'text-danger' : ''}">${a.due_date ? R.date(a.due_date) : '-'}${a.overdue ? ' <i class="fa-solid fa-triangle-exclamation"></i>' : ''}</td>
          ${ex.map((x) => `<td>${R.esc(a.details[x[0]] != null ? a.details[x[0]] : '-')}</td>`).join('')}
          <td>${R.statusBadge(a.status)}</td><td>${R.esc(a.owner_name || '-')}</td></tr>`).join('')}</tbody></table></div>`;
      R.pager(R.$('#pager'), d, (p) => { st.page = p; loadList(); });
    } catch (e) { R.$('#list').innerHTML = R.errorBox(e); }
  }

  function openForm(existing) {
    const type = existing ? existing.activity.activity_type : st.type;
    const t = TYPES[type];
    const a = existing && existing.activity;
    const perms = existing ? existing.permissions : { canEdit: true, canDelete: false };
    let mode = existing ? 'view' : 'edit';
    const m = R.modal({ title: a ? `${a.activity_no} · ${t.label}` : `New ${t.label}`, icon: t.icon, size: 'lg', body: '<div id="mBody"></div>',
      foot: '<div id="mFoot" class="flex" style="width:100%"></div>' });
    let ctl;
    const draw = () => {
      if (mode === 'view') {
        m.$('#mBody').innerHTML = `<div class="flex flex-wrap mb-2">${R.statusBadge(a.status)}<span class="muted">Owner: ${R.esc(a.owner_name || '-')} · Created ${R.date(a.created_at)} · Last updated ${R.ago(a.updated_at)}${a.updated_name ? ' by ' + R.esc(a.updated_name) : ''}</span></div>` +
          RCUForms.renderDetails(t, a.details) +
          `<div class="card"><h3 class="card-title mb-2"><i class="fa-solid fa-clock-rotate-left"></i>History</h3><div class="timeline">${existing.timeline.map((h) => `<div class="tl-item"><div class="tl-head"><b>${R.esc(h.user_name || '')}</b> · ${R.esc(h.summary)}</div><div class="tl-time">${R.dateTime(h.created_at)}</div></div>`).join('')}</div></div>`;
        m.$('#mFoot').innerHTML = `${perms.canDelete ? '<button class="btn btn-ghost text-danger" id="mDel"><i class="fa-solid fa-trash"></i> Delete</button>' : ''}<span class="spacer"></span>
          <button class="btn btn-secondary" data-close>Close</button>${perms.canEdit ? '<button class="btn btn-primary" id="mEdit"><i class="fa-solid fa-pen"></i> Edit / Update Status</button>' : ''}`;
      } else {
        m.$('#mBody').innerHTML = `<div class="field mb-2" style="max-width:260px"><label>Status</label><select id="mStatus">${S.ACTIVITY_STATUSES.map((s) => `<option ${(a ? a.status : 'Planned') === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <span class="hint">Fields marked <span style="color:var(--warning)">● at closure</span> are required for Completed / Closed.</span></div>
          <div id="mAlert" class="alert alert-danger mb-2 hidden"></div><form id="mForm" novalidate></form>`;
        ctl = RCUForms.renderForm(m.$('#mForm'), t, { values: a ? a.details : {}, branches: masters.branches, compact: true });
        m.$('#mFoot').innerHTML = `<span class="spacer"></span><button class="btn btn-secondary" ${a ? 'id="mBack"' : 'data-close'}>Cancel</button>
          <button class="btn btn-primary" id="mSave"><i class="fa-solid fa-floppy-disk"></i> ${a ? 'Save Changes' : 'Create'}</button>`;
      }
    };
    m.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'mEdit') { mode = 'edit'; draw(); }
      if (b.id === 'mBack') { mode = 'view'; draw(); }
      if (b.id === 'mDel') {
        m.close();
        if (await R.confirmDialog({ title: 'Delete activity?', message: `${a.activity_no} will be removed from the register (kept in audit log).`, confirmText: 'Delete', danger: true })) {
          try { await R.api('/activities/' + a.id, { method: 'DELETE', body: {} }); R.toast('Deleted', a.activity_no, 'success'); loadList(); loadHub(); } catch (err) { R.errorToast(err); }
        }
      }
      if (b.id === 'mSave') {
        const status = m.$('#mStatus').value;
        const stage = status === 'Completed' || status === 'Closed' ? 'close' : 'save';
        const al = m.$('#mAlert'); al.classList.add('hidden');
        if (!ctl.validate(stage)) { al.textContent = 'Please fill the highlighted fields.'; al.classList.remove('hidden'); return ctl.focusFirstError(); }
        b.disabled = true;
        try {
          if (a) await R.api('/activities/' + a.id, { method: 'PUT', body: { values: ctl.getValues(), status, updatedAt: a.updated_at } });
          else await R.api('/activities', { method: 'POST', body: { type, values: ctl.getValues(), status } });
          R.toast(a ? 'Activity updated' : 'Activity created', '', 'success');
          m.close(); loadList(); loadHub();
        } catch (err) {
          if (err.body && err.body.errors) { ctl.setErrors(err.body.errors); ctl.focusFirstError(); }
          al.textContent = err.message; al.classList.remove('hidden'); b.disabled = false;
        }
      }
    });
    draw();
  }

  R.$('#hub').addEventListener('click', (e) => { const t = e.target.closest('[data-type]'); if (t) selectType(t.dataset.type); });
  R.$('#newBtn').addEventListener('click', () => openForm(null));
  R.$('#list').addEventListener('click', async (e) => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    try { openForm(await R.api('/activities/' + tr.dataset.id)); } catch (err) { R.errorToast(err); }
  });
  ['#status', '#branch', '#from', '#to', '#overdue'].forEach((s) => R.$(s).addEventListener('change', () => { st.page = 1; loadList(); }));
  R.$('#q').addEventListener('input', R.debounce(() => { st.page = 1; loadList(); }, 350));
  R.$('#exportBtn').addEventListener('click', (e) => R.download('/activities?' + query({ format: 'xlsx' }), e.currentTarget));

  await loadHub();
  if (TYPES[st.type]) selectType(st.type);
  void user;
})();
};

RCU_PAGES['emails'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const user = await R.init({ page: 'emails', title: 'Email & Escalations' });
  let page = 1;

  if (user.role !== 'EXECUTIVE') R.$('#runSlaBtn').classList.remove('hidden');

  const TRIG_BADGE = {
    ESCALATION: ['badge-critical', 'Case Escalation'],
    SLA_BREACHED: ['badge-critical', 'SLA Breached'],
    SLA_APPROACHING: ['badge-open', 'SLA Approaching'],
    HIGH_RISK_CREATED: ['badge-high', 'High Risk Alert'],
    CROSS_STATE_ASSIGNED: ['badge-cross', 'Cross-State Assign'],
    CASE_ASSIGNED: ['badge-medium', 'Case Assigned'],
    SENT_BACK: ['badge-open', 'Sent Back'],
    CASE_CLOSED: ['badge-closed', 'Case Closed']
  };

  const filt = () => ({ q: R.$('#emQ').value.trim(), trigger: R.$('#emTrigger').value, from: R.$('#emFrom').value, to: R.$('#emTo').value });

  async function load() {
    R.$('#emList').innerHTML = R.loading();
    try {
      const d = await R.api('/emails?' + R.qs({ ...filt(), page, pageSize: 15 }));
      const s = d.summary;
      const kpi = (label, val, ic, acc) => `<div class="card kpi-card accent-${acc}"><div class="kpi-head"><span class="kpi-label">${label}</span><span class="kpi-icon"><i class="fa-solid ${ic}"></i></span></div><div class="kpi-value">${R.num(val)}</div></div>`;
      R.$('#emKpis').innerHTML =
        kpi('Total Emails Dispatched', s.total, 'fa-envelope', 'primary') +
        kpi('Case Escalations', s.escalations, 'fa-flag', 'danger') +
        kpi('SLA Breach / Approaching', s.sla, 'fa-stopwatch', 'warning') +
        kpi('High Risk Alerts', s.high_risk, 'fa-fire', 'purple');

      if (!d.rows.length) { R.$('#emList').innerHTML = R.empty('No emails dispatched yet', 'Escalate a case, run an SLA check, or assign a case to see email triggers.', 'fa-envelope-open'); R.$('#emPager').innerHTML = ''; return; }
      R.$('#emList').innerHTML = d.rows.map((e) => {
        const [cls, lbl] = TRIG_BADGE[e.trigger_type] || ['badge', e.trigger_type];
        const toStr = e.to.map((x) => `${x.name} <${x.email}>`).join(', ') || '-';
        const ccStr = e.cc.map((x) => `${x.name} (${x.role || 'CC'}) <${x.email}>`).join(', ') || 'None';
        return `<div class="email-card">
          <div class="flex flex-wrap"><span class="badge ${cls}">${R.esc(lbl)}</span>
            <a class="case-link" href="#/investigation?id=${e.case_id}">${R.esc(e.case_no)}</a>
            <b>${R.esc(e.subject)}</b><span class="spacer"></span><span class="muted" style="font-size:.78rem">${R.dateTime(e.created_at)}</span></div>
          <div class="email-meta"><span><b>To:</b> ${R.esc(toStr)}</span><span><b>CC:</b> ${R.esc(ccStr)}</span><span><b>Triggered By:</b> ${R.esc(e.triggered_by)}</span></div>
          <details><summary class="cell-sub" style="cursor:pointer">View full email body</summary><pre class="email-body-pre">${R.esc(e.body)}</pre></details>
        </div>`;
      }).join('');
      R.pager(R.$('#emPager'), d, (p) => { page = p; load(); });
    } catch (e) { R.$('#emList').innerHTML = R.errorBox(e); }
  }

  R.$('#runSlaBtn').addEventListener('click', async () => {
    try {
      const r = await R.api('/emails/sla-check', { method: 'POST', body: {} });
      R.toast('SLA Check Complete', `${r.breached} breached, ${r.approaching} approaching emails dispatched (CC: L1 Manager & Reviewers).`, r.totalSent ? 'warning' : 'success');
      load();
    } catch (e) { R.errorToast(e); }
  });
  ['#emTrigger', '#emFrom', '#emTo'].forEach((s) => R.$(s).addEventListener('change', () => { page = 1; load(); }));
  R.$('#emQ').addEventListener('input', R.debounce(() => { page = 1; load(); }, 300));
  R.$('#emExport').addEventListener('click', (e) => R.download('/emails?' + R.qs({ ...filt(), format: 'xlsx' }), e.currentTarget));
  load();
})();
};

RCU_PAGES['reports'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  await R.init({ page: 'reports', title: 'Reports & MIS', roles: ['MANAGER', 'ADMIN'] });
  if (window.innerWidth < 992) R.$('#repGrid').style.gridTemplateColumns = '1fr';
  Object.values(S.INVESTIGATION_TYPES).forEach((t) => R.$('#type').insertAdjacentHTML('beforeend', `<option value="${t.code}">${R.esc(t.short)}</option>`));
  const ICONS = { 'investigation-summary': 'fa-list-check', 'branch-wise': 'fa-code-branch', 'state-wise': 'fa-map', 'fraud-type': 'fa-masks-theater',
    'investigator-performance': 'fa-user-clock', 'monthly-mis': 'fa-calendar-days', ageing: 'fa-hourglass-half', 'ageing-detail': 'fa-list-ol', 'activity-summary': 'fa-layer-group' };
  let reports = [];
  let current = R.params().report || 'investigation-summary';
  let chart = null;

  const filt = () => ({ from: R.$('#from').value, to: R.$('#to').value, type: R.$('#type').value });

  function drawList() {
    R.$('#repList').innerHTML = reports.map((r) => `<a href="#" class="menu-item ${r.key === current ? 'active' : ''}" data-key="${r.key}"><i class="fa-solid ${ICONS[r.key] || 'fa-file'}"></i><span class="menu-label">${R.esc(r.title)}</span></a>`).join('');
  }

  async function run() {
    drawList();
    RCU.setQuery('report=' + current);
    R.$('#repTable').innerHTML = R.loading('Running report…');
    try {
      const d = await R.api(`/reports/${current}?` + R.qs(filt()));
      R.$('#repTitle').innerHTML = `<i class="fa-solid ${ICONS[current]}"></i>${R.esc(d.title)}`;
      R.$('#repDesc').textContent = d.desc;
      R.$('#repPeriod').textContent = d.period;
      R.$('#type').disabled = current === 'activity-summary';
      if (!d.rows.length) { R.$('#repTable').innerHTML = R.empty('No data for this period', 'Change the dates or type.', 'fa-chart-simple'); R.$('#chartWrap').classList.add('hidden'); return; }
      const cols = d.columns;
      const numeric = cols.filter((c) => c.type === 'number' || c.type === 'money');
      const fmt = (c, v) => c.type === 'money' ? R.money(v) : c.type === 'number' ? (v == null ? '-' : R.num(v)) : c.type === 'date' ? R.date(v) : R.esc(v == null ? '-' : v);
      const sumable = (c) => (c.type === 'money' || c.type === 'number') && !/avg|rate|oldest|age|branches/i.test(c.key);
      const totals = cols.map((c, i) => i === 0 ? '<td>Total</td>' : sumable(c) && current !== 'ageing-detail' ? `<td class="num">${fmt(c, d.rows.reduce((s, r) => s + Number(r[c.key] || 0), 0))}</td>` : '<td></td>');
      R.$('#repTable').innerHTML = `<div class="table-wrap" style="max-height:560px"><table class="data"><thead><tr>${cols.map((c) => `<th class="${numeric.includes(c) ? 'num' : ''}">${R.esc(c.label)}</th>`).join('')}</tr></thead>
        <tbody>${d.rows.map((r) => `<tr>${cols.map((c) => `<td class="${numeric.includes(c) ? 'num' : ''}">${fmt(c, r[c.key])}</td>`).join('')}</tr>`).join('')}</tbody>
        ${current !== 'ageing-detail' && current !== 'monthly-mis' ? `<tfoot><tr>${totals.join('')}</tr></tfoot>` : ''}</table></div>`;

      const counts = numeric.filter((c) => c.type === 'number' && !/avg|rate|oldest|age|branches|emp/i.test(c.key)).slice(0, current === 'ageing' ? 5 : 2);
      const showChart = current !== 'ageing-detail' && counts.length;
      R.$('#chartWrap').classList.toggle('hidden', !showChart);
      if (chart) chart.destroy();
      if (showChart) {
        const th = R.chartTheme();
        Chart.defaults.color = th.text; Chart.defaults.borderColor = th.grid;
        const rows = d.rows.slice(0, 15);
        chart = new Chart(R.$('#repChart'), { type: current === 'monthly-mis' ? 'line' : 'bar',
          data: { labels: rows.map((r) => r[cols[0].key]), datasets: counts.map((c, i) => ({ label: c.label, data: rows.map((r) => r[c.key]),
            backgroundColor: th.palette[i], borderColor: th.palette[i], borderRadius: 6, tension: .35 })) },
          options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: current === 'ageing' }, y: { stacked: current === 'ageing', beginAtZero: true, ticks: { precision: 0 } } } } });
      }
    } catch (e) { R.$('#repTable').innerHTML = R.errorBox(e); }
  }

  R.$('#repList').addEventListener('click', (e) => { const a = e.target.closest('[data-key]'); if (a) { e.preventDefault(); current = a.dataset.key; run(); } });
  ['#from', '#to', '#type'].forEach((s) => R.$(s).addEventListener('change', run));
  document.querySelector('.chips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-range]'); if (!c) return;
    const now = new Date(); const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    let from = '';
    if (c.dataset.range === 'm') from = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    if (c.dataset.range === 'q') from = iso(new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1));
    if (c.dataset.range === 'fy') from = iso(new Date(now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1, 3, 1));
    R.$('#from').value = from; R.$('#to').value = c.dataset.range ? iso(now) : '';
    R.$$('.chips .chip').forEach((x) => x.classList.toggle('active', x === c));
    run();
  });
  R.$('#exportBtn').addEventListener('click', (e) => R.download(`/reports/${current}?` + R.qs({ ...filt(), format: 'xlsx' }), e.currentTarget));
  document.addEventListener('themechange', run);

  try { reports = await R.api('/reports'); } catch (e) { R.$('#repTable').innerHTML = R.errorBox(e); return; }
  if (!reports.find((r) => r.key === current)) current = reports[0].key;
  run();
})();
};

RCU_PAGES['users'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const S = R.S;
  const me = await R.init({ page: 'users', title: 'User & System Admin', roles: ['ADMIN'] });
  let users = [];
  let masters = await R.getMasters();
  Object.entries(S.ROLES).forEach(([k, v]) => R.$('#urole').insertAdjacentHTML('beforeend', `<option value="${k}">${v}</option>`));

  async function loadUsers() {
    R.$('#userList').innerHTML = R.loading();
    try { users = await R.api('/users'); drawUsers(); } catch (e) { R.$('#userList').innerHTML = R.errorBox(e); }
  }
  function drawUsers() {
    const q = R.$('#uq').value.toLowerCase(), role = R.$('#urole').value, status = R.$('#ustatus').value;
    const rows = users.filter((u) => (!q || [u.name, u.emp_id, u.email, u.reporting_manager_name].join(' ').toLowerCase().includes(q)) && (!role || u.role === role) && (!status || u.status === status));
    R.$('#userList').innerHTML = rows.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>User</th><th>Emp ID</th><th>Role</th><th>Branch / State</th><th>Reporting Manager (L1)</th><th>Status</th><th>Last Login</th><th></th></tr></thead><tbody>
      ${rows.map((u) => `<tr><td><div class="flex"><span class="avatar sm">${R.esc(R.initials(u.name))}</span><div><div class="cell-main">${R.esc(u.name)}</div><div class="cell-sub">${R.esc(u.email)}</div></div></div></td>
        <td><span class="case-link">${R.esc(u.emp_id)}</span></td><td><span class="badge ${u.role === 'ADMIN' ? 'badge-critical' : u.role === 'MANAGER' ? 'badge-review' : 'badge-medium'}">${R.esc(S.ROLES[u.role])}</span><div class="cell-sub">${R.esc(u.designation || '')}</div></td>
        <td>${R.esc(u.branch || '-')}<div class="cell-sub">${R.esc(u.state || '')}</div></td>
        <td><div class="cell-main">${R.esc(u.reporting_manager_name || '-')}</div><div class="cell-sub">${R.esc(u.reporting_manager_email || '')}</div></td>
        <td>${u.status === 'Active' ? '<span class="badge badge-closed">Active</span>' : '<span class="badge">Inactive</span>'}${u.must_change_password ? ' <span class="badge badge-open">Temp password</span>' : ''}</td>
        <td>${u.last_login_at ? R.ago(u.last_login_at) : '<span class="muted">Never</span>'}</td>
        <td class="nowrap"><button class="btn btn-ghost btn-sm" data-edit="${u.id}"><i class="fa-solid fa-pen"></i> Edit</button>
          <button class="btn btn-ghost btn-sm" data-reset="${u.id}"><i class="fa-solid fa-key"></i> Reset</button></td></tr>`).join('')}</tbody></table></div>`
      : R.empty('No users match', '');
  }

  function userForm(u) {
    const l1Choices = users.filter((x) => x.status === 'Active' && (!u || x.id !== u.id));
    const m = R.modal({ title: u ? 'Edit User' : 'Add User', icon: u ? 'fa-user-pen' : 'fa-user-plus', size: 'md',
      body: `<div id="uAlert" class="alert alert-danger mb-2 hidden"></div><div class="form-grid">
        <div class="field" data-field="empId"><label>Employee ID <span class="req">*</span></label><input id="u_empId" value="${R.esc(u ? u.emp_id : '')}" ${u ? 'readonly' : ''} /><span class="error"></span></div>
        <div class="field" data-field="name"><label>Full Name <span class="req">*</span></label><input id="u_name" value="${R.esc(u ? u.name : '')}" /><span class="error"></span></div>
        <div class="field" data-field="email"><label>Email <span class="req">*</span></label><input id="u_email" type="email" value="${R.esc(u ? u.email : '')}" /><span class="error"></span></div>
        <div class="field" data-field="role"><label>Role <span class="req">*</span></label><select id="u_role">${Object.entries(S.ROLES).map(([k, v]) => `<option value="${k}" ${u && u.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select><span class="error"></span></div>
        <div class="field"><label>Designation</label><input id="u_designation" value="${R.esc(u ? u.designation || '' : '')}" /></div>
        <div class="field" data-field="branch"><label>Branch</label><select id="u_branch"><option value="">-</option>${masters.branches.map((b) => `<option ${u && u.branch === b.name ? 'selected' : ''}>${R.esc(b.name)}</option>`).join('')}</select><span class="error"></span></div>
        <div class="field"><label>L1 Reporting Manager (Portal User)</label><select id="u_reportingManagerId"><option value="">-- Custom / External L1 --</option>${l1Choices.map((x) => `<option value="${x.id}" ${u && u.reporting_manager_id === x.id ? 'selected' : ''}>${R.esc(x.name)} (${R.esc(S.ROLES[x.role])})</option>`).join('')}</select></div>
        <div class="field"><label>L1 Manager Name (if custom)</label><input id="u_reportingManagerName" value="${R.esc(u && !u.reporting_manager_id ? u.reporting_manager_name || '' : '')}" placeholder="e.g. Chief Risk Officer" /></div>
        <div class="field" data-field="reportingManagerEmail"><label>L1 Manager Email (if custom)</label><input id="u_reportingManagerEmail" type="email" value="${R.esc(u && !u.reporting_manager_id ? u.reporting_manager_email || '' : '')}" placeholder="l1@rcu-demo.local" /><span class="error"></span></div>
        <div class="field"><label>Status</label><select id="u_status"><option ${!u || u.status === 'Active' ? 'selected' : ''}>Active</option><option ${u && u.status === 'Inactive' ? 'selected' : ''}>Inactive</option></select>
          <span class="hint">Deactivating signs the user out immediately.</span></div></div>`,
      foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" id="uSave">Save</button>' });
    m.$('#uSave').addEventListener('click', async () => {
      const body = Object.fromEntries(['empId', 'name', 'email', 'role', 'designation', 'branch', 'reportingManagerId', 'reportingManagerName', 'reportingManagerEmail', 'status'].map((k) => [k, m.$('#u_' + k).value]));
      m.el.querySelectorAll('.has-error').forEach((x) => x.classList.remove('has-error'));
      try {
        const r = await R.api(u ? '/users/' + u.id : '/users', { method: u ? 'PUT' : 'POST', body });
        m.close();
        if (r.tempPassword) showTemp(body.name, r.tempPassword); else R.toast('User updated', body.name, 'success');
        loadUsers();
      } catch (e) {
        Object.entries((e.body && e.body.errors) || {}).forEach(([k, v]) => { const f = m.el.querySelector(`[data-field="${k}"]`); if (f) { f.classList.add('has-error'); f.querySelector('.error').textContent = v; } });
        m.$('#uAlert').textContent = e.message; m.$('#uAlert').classList.remove('hidden');
      }
    });
  }
  function showTemp(name, pw) {
    const m = R.modal({ title: 'Temporary password', icon: 'fa-key',
      body: `<p>Share this temporary password with <b>${R.esc(name)}</b> through a secure channel. It is shown only once.</p>
        <div class="flex mt-2"><input id="tmpPw" value="${R.esc(pw)}" readonly style="font-family:monospace;font-size:1.1rem" /><button class="btn btn-secondary" id="copyPw"><i class="fa-regular fa-copy"></i> Copy</button></div>`,
      foot: '<button class="btn btn-primary" data-close>Done</button>' });
    m.$('#copyPw').addEventListener('click', () => { m.$('#tmpPw').select(); navigator.clipboard.writeText(pw).then(() => R.toast('Copied', '', 'success')).catch(() => document.execCommand('copy')); });
  }

  R.$('#userList').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-edit]'); const rs = e.target.closest('[data-reset]');
    if (ed) userForm(users.find((u) => u.id === Number(ed.dataset.edit)));
    if (rs) {
      const u = users.find((x) => x.id === Number(rs.dataset.reset));
      if (!(await R.confirmDialog({ title: 'Reset password?', message: `A new temporary password will be generated for ${u.name}.`, confirmText: 'Reset' }))) return;
      try { const r = await R.api(`/users/${u.id}/reset-password`, { method: 'POST', body: {} }); showTemp(u.name, r.tempPassword); loadUsers(); } catch (err) { R.errorToast(err); }
    }
  });
  ['#uq', '#urole', '#ustatus'].forEach((s) => R.$(s).addEventListener('input', drawUsers));
  R.$('#addBtn').addEventListener('click', () => userForm(null));
  R.$('#exportBtn').addEventListener('click', (e) => R.download('/users?format=xlsx', e.currentTarget));

  async function loadBranches() {
    masters = await R.api('/masters');
    R.$('#branchList').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>Branch</th><th>State</th><th>Region</th><th>Status</th><th></th></tr></thead><tbody>
      ${masters.branches.map((b) => `<tr><td class="cell-main">${R.esc(b.name)}</td><td>${R.esc(b.state)}</td><td>${R.esc(b.region || '-')}</td><td>${b.status === 'Active' ? '<span class="badge badge-closed">Active</span>' : '<span class="badge">Inactive</span>'}</td>
      <td><button class="btn btn-ghost btn-sm" data-b="${b.id}"><i class="fa-solid fa-pen"></i> Edit</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  function branchForm(b) {
    const m = R.modal({ title: b ? 'Edit Branch' : 'Add Branch', icon: 'fa-code-branch',
      body: `<div class="form-grid"><div class="field full"><label>Branch Name *</label><input id="b_name" value="${R.esc(b ? b.name : '')}" /></div>
        <div class="field"><label>State *</label><input id="b_state" list="stateList" value="${R.esc(b ? b.state : '')}" /><datalist id="stateList">${masters.states.map((s) => `<option>${R.esc(s)}</option>`).join('')}</datalist></div>
        <div class="field"><label>Region</label><input id="b_region" value="${R.esc(b ? b.region || '' : '')}" /></div>
        <div class="field"><label>Status</label><select id="b_status"><option>Active</option><option ${b && b.status === 'Inactive' ? 'selected' : ''}>Inactive</option></select></div></div>`,
      foot: '<button class="btn btn-secondary" data-close>Cancel</button><button class="btn btn-primary" id="bSave">Save</button>' });
    m.$('#bSave').addEventListener('click', async () => {
      const body = { name: m.$('#b_name').value, state: m.$('#b_state').value, region: m.$('#b_region').value, status: m.$('#b_status').value };
      try { await R.api(b ? '/masters/branches/' + b.id : '/masters/branches', { method: b ? 'PUT' : 'POST', body }); m.close(); R.toast('Branch saved', body.name, 'success'); loadBranches(); } catch (e) { R.errorToast(e); }
    });
  }
  R.$('#branchList').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) branchForm(masters.branches.find((x) => x.id === Number(b.dataset.b))); });
  R.$('#addBranch').addEventListener('click', () => branchForm(null));

  async function loadSessions() {
    R.$('#sessionList').innerHTML = R.loading();
    try {
      const rows = await R.api('/audit/sessions');
      R.$('#sessionList').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>User</th><th>IP</th><th>Signed In</th><th>Last Seen</th><th>Ended</th><th>Status</th><th></th></tr></thead><tbody>
        ${rows.map((s) => `<tr><td class="cell-main">${R.esc(s.name)} <span class="cell-sub">${R.esc(s.emp_id)}</span></td><td>${R.esc(s.ip || '-')}</td><td>${R.dateTime(s.login_at)}</td><td>${R.ago(s.last_seen_at)}</td>
        <td>${s.logout_at ? R.dateTime(s.logout_at) + `<div class="cell-sub">${R.esc((s.end_reason || '').replace(/_/g, ' '))}</div>` : '-'}</td>
        <td>${s.status === 'Active' ? '<span class="badge badge-closed">Active</span>' : '<span class="badge">Ended</span>'}</td>
        <td>${s.status === 'Active' ? `<button class="btn btn-ghost btn-sm text-danger" data-end="${s.id}">End session</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    } catch (e) { R.$('#sessionList').innerHTML = R.errorBox(e); }
  }
  R.$('#sessionList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-end]'); if (!b) return;
    try { await R.api(`/audit/sessions/${b.dataset.end}/end`, { method: 'POST', body: {} }); R.toast('Session ended', '', 'success'); loadSessions(); } catch (err) { R.errorToast(err); }
  });

  async function loadSlaConfig() {
    R.$('#slaConfigPane').innerHTML = R.loading();
    try {
      const cfg = await R.api('/sla-config');
      R.$('#slaConfigPane').innerHTML = `<h3 class="card-title mb-2"><i class="fa-solid fa-stopwatch"></i>SLA Thresholds &amp; Automated Email Rules</h3>
        <p class="text-secondary mb-2">Configure maximum turnaround days per risk level and automatic email triggers (CCing Central RCU Reviewers &amp; L1 Reporting Managers).</p>
        <div class="form-grid">
          <div class="field"><label>Critical Risk SLA (Days)</label><input type="number" id="sla_Critical" value="${cfg.Critical}" min="1" max="365" /></div>
          <div class="field"><label>High Risk SLA (Days)</label><input type="number" id="sla_High" value="${cfg.High}" min="1" max="365" /></div>
          <div class="field"><label>Medium Risk SLA (Days)</label><input type="number" id="sla_Medium" value="${cfg.Medium}" min="1" max="365" /></div>
          <div class="field"><label>Low Risk SLA (Days)</label><input type="number" id="sla_Low" value="${cfg.Low}" min="1" max="365" /></div>
          <div class="field"><label>SLA Approaching Warning (%)</label><input type="number" id="sla_warnPct" value="${cfg.warnPct || 80}" min="50" max="99" /></div>
          <div class="field"><label>Auto-Dispatch Workflow Emails</label><select id="sla_autoEmails"><option value="true" ${cfg.autoEmails ? 'selected' : ''}>Enabled</option><option value="false" ${!cfg.autoEmails ? 'selected' : ''}>Manual Escalation Only</option></select></div>
        </div>
        <div class="flex mt-2"><span class="spacer"></span><button class="btn btn-primary" id="slaSaveBtn"><i class="fa-solid fa-floppy-disk"></i> Save SLA &amp; Email Rules</button></div>`;
      R.$('#slaSaveBtn').addEventListener('click', async () => {
        try {
          await R.api('/sla-config', { method: 'PUT', body: {
            Critical: Number(R.$('#sla_Critical').value), High: Number(R.$('#sla_High').value),
            Medium: Number(R.$('#sla_Medium').value), Low: Number(R.$('#sla_Low').value),
            warnPct: Number(R.$('#sla_warnPct').value), autoEmails: R.$('#sla_autoEmails').value === 'true'
          } });
          R.toast('SLA & Email Rules Updated', '', 'success');
        } catch (err) { R.errorToast(err); }
      });
    } catch (e) { R.$('#slaConfigPane').innerHTML = R.errorBox(e); }
  }

  const MATRIX = [
    ['Create & upload cases + evidence', 1, 1, 1],
    ['View own State cases + cross-state assigned cases', 1, 1, 1],
    ['Escalate cases (triggers email To user, CC Reviewer & L1 Manager)', 1, 1, 1],
    ['Pan-India visibility across all states & branches', 0, 1, 1],
    ['Cross-state assign / reassign investigator', 0, 1, 1],
    ['Close, send back, reopen cases', 0, 1, 1],
    ['Run SLA & Escalation email check', 0, 1, 1],
    ['Full Audit Log, Reports & MIS / Excel exports', 0, 1, 1],
    ['Whistleblower confidential identity', 0, 1, 1],
    ['Delete activities', 0, 1, 1],
    ['Manage users, L1 Reporting Managers, branches, sessions & SLA rules', 0, 0, 1],
    ['Delete cases (Admin only)', 0, 0, 1]
  ];
  R.$('#roleMatrix').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>Permission</th><th>${S.ROLES.EXECUTIVE}</th><th>${S.ROLES.MANAGER}</th><th>${S.ROLES.ADMIN}</th></tr></thead><tbody>
    ${MATRIX.map(([l, ...v]) => `<tr><td>${l}</td>${v.map((x) => `<td>${x ? '<i class="fa-solid fa-circle-check text-success"></i>' : '<i class="fa-solid fa-minus muted"></i>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="muted mt-2" style="font-size:.8rem">Enforced at the API layer on every request.</p>`;

  R.$('#tabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab'); if (!t) return;
    R.$$('#tabs .tab').forEach((x) => x.classList.toggle('active', x === t));
    R.$$('[data-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== t.dataset.tab));
    if (t.dataset.tab === 'branches') loadBranches();
    if (t.dataset.tab === 'sessions') loadSessions();
    if (t.dataset.tab === 'sla') loadSlaConfig();
  });
  loadUsers();
  void me;
})();
};

RCU_PAGES['audit'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  await R.init({ page: 'audit', title: 'Audit Log', roles: ['MANAGER', 'ADMIN'] });
  let page = 1;
  const [actions, users] = await Promise.all([R.api('/audit/actions'), R.api('/users/lookup')]);
  actions.forEach((a) => R.$('#action').insertAdjacentHTML('beforeend', `<option value="${R.esc(a)}">${R.esc(a.replace(/_/g, ' '))}</option>`));
  users.forEach((u) => R.$('#userId').insertAdjacentHTML('beforeend', `<option value="${u.id}">${R.esc(u.name)}</option>`));
  const f = () => Object.fromEntries(['q', 'entity', 'action', 'userId', 'from', 'to'].map((k) => [k, R.$('#' + k).value]));
  const color = (a) => /FAIL|BLOCK|DELETE|REMOVED|ESCALATE/.test(a) ? 'danger' : /CLOSE|LOGIN$|CREATE/.test(a) ? 'closed' : /EXPORT|DOWNLOAD|EMAIL|SLA/.test(a) ? 'medium' : 'review';

  async function load() {
    R.$('#list').innerHTML = R.loading();
    try {
      const d = await R.api('/audit?' + R.qs({ ...f(), page, pageSize: 30 }));
      if (!d.rows.length) { R.$('#list').innerHTML = R.empty('No entries', 'Change the filters.'); R.$('#pager').innerHTML = ''; return; }
      R.$('#list').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>When</th><th>User</th><th>Action</th><th>Summary</th><th>IP</th></tr></thead><tbody>
        ${d.rows.map((a) => `<tr><td class="nowrap">${R.dateTime(a.created_at)}</td><td>${R.esc(a.user_name || '-')}</td>
          <td><span class="badge badge-${color(a.action)}">${R.esc(a.action.replace(/_/g, ' '))}</span></td>
          <td>${R.esc(a.summary || '')}${(a.entity === 'investigation' || a.entity === 'email') && a.entity_id ? ` <a href="#/investigation?id=${a.entity_id}" title="Open case"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
          ${a.details && a.details.changes ? `<details><summary class="cell-sub" style="cursor:pointer">${Object.keys(a.details.changes).length} field change(s)</summary><div class="tl-detail">${Object.entries(a.details.changes).map(([k, v]) => `<div><b>${R.esc(k)}</b>: ${R.esc(String(v.from == null ? '—' : v.from).slice(0, 60))} → ${R.esc(String(v.to == null ? '—' : v.to).slice(0, 60))}</div>`).join('')}</div></details>` : ''}</td>
          <td class="cell-sub">${R.esc(a.ip || '')}</td></tr>`).join('')}</tbody></table></div>`;
      R.pager(R.$('#pager'), d, (p) => { page = p; load(); });
    } catch (e) { R.$('#list').innerHTML = R.errorBox(e); }
  }
  ['#entity', '#action', '#userId', '#from', '#to'].forEach((s) => R.$(s).addEventListener('change', () => { page = 1; load(); }));
  R.$('#q').addEventListener('input', R.debounce(() => { page = 1; load(); }, 350));
  R.$('#exportBtn').addEventListener('click', (e) => R.download('/audit?' + R.qs({ ...f(), format: 'xlsx' }), e.currentTarget));
  load();
})();
};

RCU_PAGES['settings'] = function () {
(async function () {
  'use strict';
  const R = window.RCU;
  const user = await R.init({ page: 'settings', title: 'Settings' });
  const me = await R.api('/auth/me');
  const item = (k, v) => `<div class="detail-item"><div class="k">${k}</div><div class="v">${R.esc(v || '-')}</div></div>`;
  const l1Display = user.reporting_manager_name ? `${user.reporting_manager_name}${user.reporting_manager_email ? ' (' + user.reporting_manager_email + ')' : ''}` : '-';
  R.$('#profile').innerHTML = item('Name', user.name) + item('Employee ID', user.empId) + item('Email', user.email) + item('Role', R.S.ROLES[user.role]) +
    item('Designation', user.designation) + item('Branch', user.branch) + item('State', user.state) + item('Department', 'Risk Containment Unit') +
    `<div class="detail-item" style="grid-column:1/-1"><div class="k">Reporting Manager (L1 Manager)</div><div class="v">${R.esc(l1Display)}</div></div>`;
  R.$('#sessionInfo').innerHTML = `Signed in at <b>${R.dateTime(me.session.loginAt)}</b>.<br>You are signed out automatically after <b>${me.session.idleMinutes} minutes</b> of inactivity.`;
  const markTheme = () => R.$$('[data-theme-pick]').forEach((c) => c.classList.toggle('active', c.dataset.themePick === R.getTheme()));
  markTheme();
  R.$('#themeChips').addEventListener('click', (e) => { const c = e.target.closest('[data-theme-pick]'); if (c) { R.setTheme(c.dataset.themePick); markTheme(); } });
  R.$('#resetDemo').addEventListener('click', async () => {
    if (await R.confirmDialog({ title: 'Reset demo data?', message: 'All changes you made will be lost and fresh sample data generated.', confirmText: 'Reset', danger: true })) { window.RCU_MOCK.reset(); location.href = '#/login'; }
  });
  R.$('#pwSave').addEventListener('click', async () => {
    const al = R.$('#pwAlert');
    const show = (m, cls) => { al.className = 'alert mb-2 ' + cls; al.textContent = m; };
    const n1 = R.$('#n1').value;
    if (n1 !== R.$('#n2').value) return show('New passwords do not match', 'alert-danger');
    try {
      await R.api('/auth/change-password', { method: 'POST', body: { currentPassword: R.$('#cur').value, newPassword: n1 } });
      show('Password updated.', 'alert-info'); ['#cur', '#n1', '#n2'].forEach((s) => { R.$(s).value = ''; });
    } catch (e) { show(e.message, 'alert-danger'); }
  });
})();
};
