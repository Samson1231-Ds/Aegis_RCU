(function () {
  'use strict';
  const S = window.RCU_SCHEMAS;

  const THEME_KEY = 'rcu_theme';
  function getTheme() { try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) { return 'dark'; } }
  function setTheme(t) { document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ignore */ } }
  setTheme(getTheme());

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  const money = (v) => (v == null || v === '' ? '-' : '₹' + inr.format(Number(v)));
  const num = (v) => (v == null || v === '' ? '-' : inr.format(Number(v)));
  function moneyShort(v) {
    v = Number(v || 0);
    if (v >= 1e7) return '₹' + (v / 1e7).toFixed(2) + ' Cr';
    if (v >= 1e5) return '₹' + (v / 1e5).toFixed(1) + ' L';
    return '₹' + inr.format(v);
  }
  function date(v) {
    if (!v) return '-';
    const d = new Date(String(v).length === 10 ? v + 'T00:00:00' : v);
    return isNaN(d) ? '-' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function dateTime(v) {
    if (!v) return '-';
    const d = new Date(v);
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function ago(v) {
    const s = Math.floor((Date.now() - new Date(v).getTime()) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' hr ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' days ago';
    return date(v);
  }
  const initials = (n) => String(n || '?').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const statusBadge = (s) => `<span class="badge badge-${String(s).toLowerCase().replace(/\s+/g, '')}">${esc(s)}</span>`;
  const riskBadge = (r) => r ? `<span class="badge badge-${String(r).toLowerCase()}">${r === 'Critical' ? '<i class="fa-solid fa-fire"></i>' : ''}${esc(r)}</span>` : '-';
  const slaBadge = (s) => {
    if (!s || s === 'On Track') return '<span class="badge badge-sla-ok">On Track</span>';
    if (s === 'Approaching') return '<span class="badge badge-sla-warn"><i class="fa-solid fa-clock"></i> SLA Approaching</span>';
    return '<span class="badge badge-sla-breach"><i class="fa-solid fa-triangle-exclamation"></i> SLA Breached</span>';
  };
  const typeLabel = (t) => (S.INVESTIGATION_TYPES[t] ? S.INVESTIGATION_TYPES[t].short : t);
  const qs = (o) => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  const params = () => Object.fromEntries(new URLSearchParams((location.hash.split('?')[1]) || ''));
  const setQuery = (q) => history.replaceState(null, '', '#/' + window.RCU_PAGE + (q ? '?' + q : ''));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  class ApiError extends Error { constructor(status, body) { super(body.error || 'Request failed'); this.status = status; this.body = body; } }
  async function api(path, opts = {}) {
    const r = await window.RCU_MOCK.handle(opts.method || 'GET', path, opts.body);
    const body = r.body || {};
    if (r.status === 401 && !opts.noRedirect) {
      try { sessionStorage.setItem('rcu_login_msg', body.error || 'Please sign in'); } catch (e) { /* ignore */ }
      location.href = '#/login';
      throw new ApiError(401, body);
    }
    if (r.status >= 400) throw new ApiError(r.status, body);
    return body;
  }
  function saveFile(f) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f.blob); a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function download(path, btn) {
    const old = btn ? btn.innerHTML : null;
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Exporting…'; }
    try {
      const f = await api(path);
      saveFile(f);
      toast('Export ready', f.name + ' (opens in Excel)', 'success');
    } catch (e) { toast('Export failed', e.message, 'error'); } finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
  }

  function toast(title, msg, type = 'info') {
    let stack = $('.toast-stack');
    if (!stack) { stack = document.createElement('div'); stack.className = 'toast-stack'; document.body.appendChild(stack); }
    const icon = { success: 'fa-circle-check', error: 'fa-circle-exclamation', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' }[type];
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = `<i class="fa-solid ${icon}" style="margin-top:2px;color:var(--${type === 'error' ? 'danger' : type === 'info' ? 'primary' : type})"></i>
      <div><div class="t-title">${esc(title)}</div>${msg ? `<div class="t-msg">${esc(msg)}</div>` : ''}</div>`;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, type === 'error' ? 6500 : 3800);
  }
  function errorToast(e, title) { toast(title || 'Could not complete', e && e.message ? e.message : String(e), 'error'); }

  function modal({ title, icon, body, size, foot, onOpen }) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `<div class="modal ${size || ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${icon ? `<i class="fa-solid ${icon}" style="color:var(--primary)"></i>` : ''}${esc(title)}</h3>
      <button class="icon-btn" data-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="modal-body">${body || ''}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    const m = { el: wrap, close, $: (s) => wrap.querySelector(s) };
    if (onOpen) onOpen(m);
    const first = wrap.querySelector('input:not([type=hidden]),textarea,select');
    if (first) setTimeout(() => first.focus(), 50);
    return m;
  }
  function confirmDialog({ title, message, confirmText = 'Confirm', danger, input, inputLabel, placeholder }) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal({
        title, icon: danger ? 'fa-triangle-exclamation' : 'fa-circle-question',
        body: `<p class="text-secondary">${esc(message || '')}</p>${input ? `<div class="field mt-2"><label>${esc(inputLabel || 'Remarks')} <span class="req">*</span></label>
          <textarea id="cdInput" placeholder="${esc(placeholder || '')}"></textarea><span class="error">Please enter at least 5 characters</span></div>` : ''}`,
        foot: `<button class="btn btn-secondary" data-close>Cancel</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cdOk">${esc(confirmText)}</button>`
      });
      m.$('#cdOk').addEventListener('click', () => {
        if (input) {
          const v = m.$('#cdInput').value.trim();
          if (v.length < 5) { m.$('#cdInput').closest('.field').classList.add('has-error'); return; }
          done = true; m.close(); resolve(v);
        } else { done = true; m.close(); resolve(true); }
      });
      const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) resolve(null); } });
      obs.observe(document.body, { childList: true });
    });
  }

  const loading = (msg) => `<div class="state-box"><span class="spinner"></span><p class="mt-1">${esc(msg || 'Loading…')}</p></div>`;
  const empty = (title, msg, icon) => `<div class="state-box"><i class="fa-solid ${icon || 'fa-folder-open'}"></i><h4>${esc(title)}</h4><p>${esc(msg || '')}</p></div>`;
  const errorBox = (e) => `<div class="state-box error"><i class="fa-solid fa-circle-exclamation"></i><h4>Could not load</h4><p>${esc(e && e.message ? e.message : e)}</p>
    <button class="btn btn-secondary btn-sm mt-1" data-action="reload"><i class="fa-solid fa-rotate"></i> Retry</button></div>`;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-action="reload"]')) location.reload(); });

  function pager(el, { page, pageSize, total }, onPage) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const from = total ? (page - 1) * pageSize + 1 : 0;
    el.innerHTML = `<span>Showing <b>${from}-${Math.min(total, page * pageSize)}</b> of <b>${num(total)}</b></span>
      <div class="btns"><button class="btn btn-secondary btn-sm" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i> Prev</button>
      <span class="btn btn-ghost btn-sm">Page ${page} / ${pages}</span>
      <button class="btn btn-secondary btn-sm" data-p="${page + 1}" ${page >= pages ? 'disabled' : ''}>Next <i class="fa-solid fa-chevron-right"></i></button></div>`;
    el.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) onPage(Number(b.dataset.p)); };
  }

  const NAV = [
    { cat: 'Overview' },
    { id: 'home', href: '#/home', icon: 'fa-house', label: 'Home' },
    { id: 'dashboard', href: '#/dashboard', icon: 'fa-gauge-high', label: 'Dashboard' },
    { id: 'analytics', href: '#/analytics', icon: 'fa-chart-line', label: 'Trend & Analytics' },
    { cat: 'Investigations' },
    { id: 'investigations', href: '#/investigations', icon: 'fa-folder-tree', label: 'Case Management' },
    { id: 'new-case', href: '#/investigation-new', icon: 'fa-file-circle-plus', label: 'New Investigation' },
    { cat: 'Operations' },
    { id: 'activities', href: '#/activities', icon: 'fa-layer-group', label: 'Activity Management' },
    { id: 'emails', href: '#/emails', icon: 'fa-envelope-open-text', label: 'Email & Escalations' },
    { id: 'reports', href: '#/reports', icon: 'fa-file-excel', label: 'Reports & MIS', roles: ['MANAGER', 'ADMIN'] },
    { cat: 'Administration' },
    { id: 'users', href: '#/users', icon: 'fa-users-gear', label: 'User & System Admin', roles: ['ADMIN'] },
    { id: 'audit', href: '#/audit', icon: 'fa-shield-halved', label: 'Audit Log', roles: ['MANAGER', 'ADMIN'] },
    { id: 'settings', href: '#/settings', icon: 'fa-sliders', label: 'Settings' }
  ];

  function buildShell(user, pageId) {
    const content = $('#pageContent');
    const wrap = document.createElement('div');
    wrap.className = 'app-container';
    const nav = NAV.filter((n) => !n.roles || n.roles.includes(user.role)).map((n) => n.cat
      ? `<div class="menu-category">${esc(n.cat)}</div>`
      : `<a href="${n.href}" class="menu-item ${n.id === pageId ? 'active' : ''}" title="${esc(n.label)}"><i class="fa-solid ${n.icon}"></i>
         <span class="menu-label">${esc(n.label)}</span>${n.id === 'investigations' ? '<span class="menu-badge hidden" id="navPending"></span>' : ''}</a>`).join('');
    let collapsed = false;
    try { collapsed = localStorage.getItem('rcu_sidebar') === 'collapsed'; } catch (e) { /* ignore */ }
    wrap.innerHTML = `
      <aside class="app-sidebar ${collapsed ? 'collapsed' : ''}" id="appSidebar">
        <div class="sidebar-brand">
          <a href="#/home" class="brand-link"><div class="brand-icon"><img src="../assets/logo.jpg" alt="AegisRCU Logo" /></div>
            <div class="brand-title"><span class="title-main">AegisRCU</span><span class="title-sub">Risk Containment Unit</span></div></a>
          <button class="sidebar-collapse-btn" id="collapseBtn" title="Collapse sidebar"><i class="fa-solid fa-bars-staggered"></i></button>
        </div>
        <nav class="sidebar-menu">${nav}</nav>
        <div class="sidebar-footer"><div class="sidebar-user-card">
          <div class="avatar">${esc(initials(user.name))}<span class="status-dot"></span></div>
          <div class="user-info"><span class="user-name">${esc(user.name)}</span><span class="user-role">${esc(S.ROLES[user.role])} · ${esc(user.empId)}</span></div>
        </div></div>
      </aside>
      <main class="app-main">
        <header class="app-header">
          <div class="header-left">
            <button class="header-btn mobile-only" id="mobileMenu" title="Menu"><i class="fa-solid fa-bars"></i></button>
            <div class="header-search" id="openPalette"><i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" placeholder="Search cases, LAN, customer, pages…" readonly /><span class="search-shortcut">Ctrl + K</span></div>
          </div>
          <div class="header-right">
            <div class="header-clock"><b id="clockTime">--:--</b><br><span id="sessionTime">Session 00:00</span></div>
            <button class="header-btn" id="themeBtn" title="Toggle dark / light"><i class="fa-solid ${getTheme() === 'dark' ? 'fa-sun' : 'fa-moon'}"></i></button>
            <div class="dropdown" id="notifDrop">
              <button class="header-btn" id="notifBtn" title="Notifications"><i class="fa-regular fa-bell"></i><span class="count hidden" id="notifCount"></span></button>
              <div class="dropdown-panel notif-panel" id="notifPanel"></div>
            </div>
            <div class="dropdown" id="profileDrop">
              <button class="avatar sm" id="profileBtn" title="${esc(user.name)}">${esc(initials(user.name))}</button>
              <div class="dropdown-panel">
                <div class="dropdown-head"><div class="user-name">${esc(user.name)}</div><div class="cell-sub">${esc(user.email)}</div>
                  <div class="cell-sub">${esc(S.ROLES[user.role])}${user.state ? ' · ' + esc(user.state) : ''}</div></div>
                <a class="dropdown-item" href="#/investigations?assignedTo=me"><i class="fa-solid fa-briefcase"></i> My Cases</a>
                <a class="dropdown-item" href="#/emails"><i class="fa-solid fa-envelope-open-text"></i> Email &amp; Escalations</a>
                <a class="dropdown-item" href="#/settings"><i class="fa-solid fa-sliders"></i> Settings &amp; Profile</a>
                <div class="dropdown-item text-danger" id="logoutBtn"><i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out</div>
              </div>
            </div>
          </div>
        </header>
        <div class="app-content" id="contentSlot"></div>
        <footer class="app-footer"><span>AegisRCU v2.0 · Risk Containment Unit · <b style="color:var(--warning)">SANDBOX MODE · Local browser storage</b></span><span>Confidential - for internal use only</span></footer>
      </main>`;
    document.body.prepend(wrap);
    $('#contentSlot').appendChild(content);
    content.classList.remove('hidden');

    $('#collapseBtn').addEventListener('click', () => {
      const sb = $('#appSidebar'); sb.classList.toggle('collapsed');
      try { localStorage.setItem('rcu_sidebar', sb.classList.contains('collapsed') ? 'collapsed' : 'open'); } catch (e) { /* ignore */ }
    });
    $('#mobileMenu').addEventListener('click', () => $('#appSidebar').classList.toggle('mobile-open'));
    $('#themeBtn').addEventListener('click', () => {
      const t = getTheme() === 'dark' ? 'light' : 'dark'; setTheme(t);
      $('#themeBtn').innerHTML = `<i class="fa-solid ${t === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>`;
      document.dispatchEvent(new CustomEvent('themechange'));
    });
    $('#logoutBtn').addEventListener('click', logout);
    setupDropdowns();
    setupNotifications();
    setupPalette(user);
    startClock();
  }

  function setupDropdowns() {
    document.addEventListener('click', (e) => {
      const toggle = e.target.closest('#notifBtn, #profileBtn');
      $$('.dropdown').forEach((d) => {
        if (toggle && d.contains(toggle)) d.classList.toggle('open');
        else if (!d.contains(e.target)) d.classList.remove('open');
      });
    });
  }

  let sessionStart = Date.now();
  function startClock() {
    const tick = () => {
      const now = new Date();
      $('#clockTime').textContent = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) + ' · ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const s = Math.floor((Date.now() - sessionStart) / 1000);
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      $('#sessionTime').textContent = 'Session ' + (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
    };
    tick(); setInterval(tick, 1000);
  }

  const NOTIF_STYLE = {
    NEW_CASE: ['fa-folder-plus', 'primary'], ASSIGNED: ['fa-user-check', 'secondary'], CROSS_STATE_ASSIGN: ['fa-globe', 'purple'],
    CLOSED: ['fa-circle-check', 'success'], HIGH_RISK: ['fa-fire', 'danger'], REMINDER: ['fa-clock', 'warning'],
    REVIEW: ['fa-clipboard-check', 'purple'], SENT_BACK: ['fa-rotate-left', 'warning'], REOPENED: ['fa-folder-open', 'warning']
  };
  async function loadNotifications() {
    try {
      const d = await api('/notifications?limit=25');
      const c = $('#notifCount');
      c.textContent = d.unread > 99 ? '99+' : d.unread;
      c.classList.toggle('hidden', !d.unread);
      $('#notifPanel').innerHTML = `<div class="dropdown-head"><b>Notifications</b>${d.unread ? '<button class="btn btn-ghost btn-sm" id="readAll">Mark all read</button>' : ''}</div>` +
        (d.rows.length ? d.rows.map((n) => {
          const [ic, col] = NOTIF_STYLE[n.kind] || ['fa-bell', 'primary'];
          return `<div class="notif-item ${n.is_read ? '' : 'unread'}" data-nid="${n.id}" data-link="${esc(n.link || '')}">
            <div class="notif-icon" style="background:var(--${col}-light);color:var(--${col})"><i class="fa-solid ${ic}"></i></div>
            <div><div class="notif-title">${esc(n.title)}</div><div class="notif-msg">${esc(n.message || '')}</div><div class="notif-time">${ago(n.created_at)}</div></div></div>`;
        }).join('') : empty('All caught up', 'No notifications yet', 'fa-bell-slash'));
    } catch (e) { /* non-critical */ }
  }
  function setupNotifications() {
    $('#notifPanel').addEventListener('click', async (e) => {
      if (e.target.closest('#readAll')) { e.stopPropagation(); await api('/notifications/read-all', { method: 'POST', body: {} }); return loadNotifications(); }
      const item = e.target.closest('.notif-item');
      if (!item) return;
      await api(`/notifications/${item.dataset.nid}/read`, { method: 'POST', body: {} }).catch(() => {});
      if (item.dataset.link) location.href = item.dataset.link; else loadNotifications();
    });
    loadNotifications();
    setInterval(loadNotifications, 60 * 1000);
  }

  function setupPalette(user) {
    const pages = NAV.filter((n) => n.id && (!n.roles || n.roles.includes(user.role)));
    const open = () => {
      const m = modal({ title: 'Quick Search', icon: 'fa-magnifying-glass', size: 'palette',
        body: '<input id="palQ" placeholder="Type a case no, customer name, LAN or page…" autocomplete="off"/><div class="palette-list" id="palList"></div>' });
      m.el.querySelector('.modal-body').style.padding = '0';
      const list = m.$('#palList');
      let items = [];
      let sel = 0;
      const render = (cases, q) => {
        const p = pages.filter((n) => !q || n.label.toLowerCase().includes(q.toLowerCase()));
        items = [...p.map((n) => ({ href: n.href })), ...cases.map((c) => ({ href: '#/investigation?id=' + c.id }))];
        sel = Math.min(sel, Math.max(items.length - 1, 0));
        let i = 0;
        list.innerHTML = (p.length ? '<div class="palette-group">Pages</div>' + p.map((n) => `<div class="palette-item ${i === sel ? 'sel' : ''}" data-i="${i++}">
            <i class="fa-solid ${n.icon}" style="width:18px;color:var(--primary)"></i>${esc(n.label)}</div>`).join('') : '') +
          (cases.length ? '<div class="palette-group">Cases</div>' + cases.map((c) => `<div class="palette-item ${i === sel ? 'sel' : ''}" data-i="${i++}">
            <i class="fa-solid fa-folder" style="width:18px;color:var(--warning)"></i><div><div><span class="case-link">${esc(c.case_no)}</span> · ${esc(c.subject_name)}</div>
            <div class="cell-sub">${esc(typeLabel(c.inv_type))} · ${esc(c.branch || '-')} · ${esc(c.lan || '')}</div></div><span class="spacer"></span>${statusBadge(c.status)}</div>`).join('') : '') ||
          (q ? empty('No matches', 'Try a different case no, name or LAN', 'fa-magnifying-glass') : '');
      };
      const search = debounce(async (q) => {
        if (q.length < 2) return render([], q);
        try { const d = await api('/investigations?' + qs({ q, pageSize: 8 })); render(d.rows, q); } catch (e) { render([], q); }
      }, 220);
      m.$('#palQ').addEventListener('input', (e) => { sel = 0; search(e.target.value.trim()); });
      m.$('#palQ').addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, items.length - 1); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); e.preventDefault(); }
        else if (e.key === 'Enter' && items[sel]) { location.href = items[sel].href; return; } else return;
        $$('.palette-item', list).forEach((el) => el.classList.toggle('sel', Number(el.dataset.i) === sel));
      });
      list.addEventListener('click', (e) => { const it = e.target.closest('.palette-item'); if (it) location.href = items[Number(it.dataset.i)].href; });
      render([], '');
    };
    $('#openPalette').addEventListener('click', open);
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('.modal-backdrop')) open(); }
    });
  }

  async function logout() {
    try { await api('/auth/logout', { method: 'POST', body: {}, noRedirect: true }); } catch (e) { /* ignore */ }
    location.href = '#/login';
  }

  let masters = null;
  async function getMasters() { if (!masters) masters = await api('/masters'); return masters; }

  async function init(opts) {
    let me;
    const halt = () => new Promise(() => {});
    try { me = await api('/auth/me'); } catch (e) { if (e.status !== 401 && e.status !== 403) document.body.innerHTML = errorBox(e); return halt(); }
    if (opts.roles && !opts.roles.includes(me.user.role)) { location.href = '#/home'; return halt(); }
    if (me.session && me.session.loginAt) sessionStart = new Date(me.session.loginAt).getTime();
    buildShell(me.user, opts.page);
    if (opts.title) document.title = opts.title + ' · AegisRCU';
    api('/investigations?' + qs({ assignedTo: 'me', status: 'Pending', pageSize: 1 })).then((d) => {
      const b = $('#navPending'); if (b && d.total) { b.textContent = d.total; b.classList.remove('hidden'); b.title = 'Pending cases assigned to you'; }
    }).catch(() => {});
    return me.user;
  }

  function chartTheme() {
    const css = getComputedStyle(document.documentElement);
    return { text: css.getPropertyValue('--text-secondary').trim(), grid: css.getPropertyValue('--border-color').trim(),
      palette: ['#2563eb', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#059669', '#0891b2', '#db2777', '#65a30d', '#ea580c'] };
  }

  window.RCU = { api, download, saveFile, toast, errorToast, modal, confirmDialog, loading, empty, errorBox, pager, init, getMasters, logout,
    esc, $, $$, money, moneyShort, num, date, dateTime, ago, initials, statusBadge, riskBadge, slaBadge, typeLabel, qs, params, debounce, chartTheme,
    getTheme, setTheme, S, setQuery };
})();
