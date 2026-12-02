/**
 * Schema-driven form + detail renderer (uses the same shared/schemas.js as the server).
 */
(function () {
  'use strict';
  const { esc, S } = window.RCU;

  function reqMark(f) {
    if (f.req === true || f.reqIf) return '<span class="req">*</span>';
    if (f.req === 'close') return '<span class="req-close" title="Required before submitting for review / closing">● at closure</span>';
    return '';
  }

  function control(f, v, ctx) {
    const id = 'f_' + f.k;
    const val = v == null ? '' : v;
    switch (f.type) {
      case 'textarea': return `<textarea id="${id}" name="${f.k}" maxlength="10000">${esc(val)}</textarea>`;
      case 'select': return `<select id="${id}" name="${f.k}"><option value="">Please select</option>${f.opts.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      case 'yesno': return `<div class="yesno">${['Yes', 'No'].map((o) => `<label><input type="radio" name="${f.k}" value="${o}" ${o === val ? 'checked' : ''}/><span>${o}</span></label>`).join('')}</div>`;
      case 'branch': return `<select id="${id}" name="${f.k}" data-branch><option value="">Select branch</option>${ctx.branches.filter((b) => b.status === 'Active' || b.name === val)
        .map((b) => `<option value="${esc(b.name)}" data-state="${esc(b.state)}" ${b.name === val ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>`;
      case 'state': return `<input id="${id}" name="${f.k}" value="${esc(val)}" readonly placeholder="Auto-filled from branch" data-state-field/>`;
      case 'number': return `<input id="${id}" name="${f.k}" type="number" step="any" inputmode="decimal" value="${esc(val)}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''}/>`;
      case 'date': return `<input id="${id}" name="${f.k}" type="date" value="${esc(val)}" ${f.noFuture ? `max="${S.todayISO()}"` : ''}/>`;
      default: return `<input id="${id}" name="${f.k}" type="text" maxlength="300" value="${esc(val)}"/>`;
    }
  }

  /**
   * Render a schema form into `root`.
   * opts: { values, branches, stepper (bool), compact (bool - no section cards) }
   * Returns controller { getValues, setErrors, clearErrors, validate(stage), focusFirstError }
   */
  function renderForm(root, schema, opts) {
    opts = opts || {};
    const values = Object.assign({}, opts.values || {});
    const ctx = { branches: opts.branches || [] };
    const sections = schema.sections;
    const stepper = opts.stepper && sections.length > 1;
    root.innerHTML = (stepper ? `<div class="stepper no-print">${sections.map((s, i) => `<div class="step" data-step="${i}"><span class="n">${i + 1}</span>${esc(s.title)}</div>`).join('')}</div>` : '') +
      sections.map((s, i) => `<section class="${opts.compact ? '' : 'card '}form-section" data-section="${i}" id="sec_${i}">
        ${opts.compact && sections.length === 1 ? '' : `<h3 class="card-title"><i class="fa-solid ${s.icon || 'fa-pen'}"></i>${esc(s.title)}</h3>`}
        <div class="form-grid">${s.fields.map((f) => `<div class="field ${f.full ? 'full' : ''}" data-field="${f.k}">
          <label for="f_${f.k}">${esc(f.label)} ${reqMark(f)}</label>${control(f, values[f.k], ctx)}<span class="error"></span></div>`).join('')}</div></section>`).join('');

    const getValues = () => {
      const out = {};
      S.allFields(schema).forEach((f) => {
        if (f.type === 'yesno') { const c = root.querySelector(`input[name="${f.k}"]:checked`); if (c) out[f.k] = c.value; return; }
        const el = root.querySelector(`[name="${f.k}"]`);
        if (el && el.value !== '') out[f.k] = el.value;
      });
      return out;
    };
    const applyVisibility = () => {
      const v = getValues();
      S.allFields(schema).forEach((f) => {
        if (!f.showIf) return;
        const wrap = root.querySelector(`[data-field="${f.k}"]`);
        if (wrap) wrap.classList.toggle('hidden', !S.matches(f.showIf, v));
      });
    };
    const syncState = () => {
      const sel = root.querySelector('[data-branch]');
      const st = root.querySelector('[data-state-field]');
      if (sel && st) { const o = sel.selectedOptions[0]; st.value = o && o.dataset.state ? o.dataset.state : ''; }
    };
    const clearErrors = () => {
      root.querySelectorAll('.field.has-error').forEach((el) => el.classList.remove('has-error'));
      root.querySelectorAll('.step.has-error').forEach((el) => el.classList.remove('has-error'));
    };
    const setErrors = (errors) => {
      clearErrors();
      Object.entries(errors || {}).forEach(([k, msg]) => {
        const wrap = root.querySelector(`[data-field="${k}"]`);
        if (!wrap) return;
        wrap.classList.add('has-error');
        wrap.querySelector('.error').textContent = msg;
        const sec = wrap.closest('[data-section]');
        const step = sec && root.querySelector(`.step[data-step="${sec.dataset.section}"]`);
        if (step) step.classList.add('has-error');
      });
    };
    const focusFirstError = () => {
      const el = root.querySelector('.field.has-error');
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = el.querySelector('input,select,textarea'); if (i) setTimeout(() => i.focus(), 300); }
    };
    const validate = (stage) => {
      const { errors } = S.validate(schema, getValues(), stage);
      setErrors(errors);
      return Object.keys(errors).length === 0;
    };

    root.addEventListener('change', (e) => {
      if (e.target.matches('[data-branch]')) syncState();
      applyVisibility();
      const f = e.target.closest('.field'); if (f) f.classList.remove('has-error');
      if (opts.onChange) opts.onChange();
    });
    root.addEventListener('input', debounceInput);
    function debounceInput(e) { const f = e.target.closest('.field'); if (f) f.classList.remove('has-error'); if (opts.onChange) opts.onChange(); }
    if (stepper) {
      root.querySelector('.stepper').addEventListener('click', (e) => {
        const s = e.target.closest('.step'); if (!s) return;
        root.querySelector('#sec_' + s.dataset.step).scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      const steps = root.querySelectorAll('.step');
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) steps.forEach((s) => s.classList.toggle('active', s.dataset.step === en.target.dataset.section)); });
      }, { rootMargin: '-30% 0px -60% 0px' });
      root.querySelectorAll('[data-section]').forEach((s) => io.observe(s));
    }
    syncState();
    applyVisibility();
    return { getValues, setErrors, clearErrors, validate, focusFirstError };
  }

  function fmtValue(f, v) {
    if (v == null || v === '') return '<i class="muted">Not provided</i>';
    if (f.type === 'number') return /₹/.test(f.label) ? RCU.money(v) : RCU.num(v);
    if (f.type === 'date') return RCU.date(v);
    return esc(v);
  }

  /** Read-only view of a schema record. */
  function renderDetails(schema, values) {
    return schema.sections.map((s) => {
      const fields = s.fields.filter((f) => !f.showIf || S.matches(f.showIf, values));
      return `<section class="card form-section"><h3 class="card-title"><i class="fa-solid ${s.icon || 'fa-pen'}"></i>${esc(s.title)}</h3>
        <div class="detail-grid">${fields.map((f) => `<div class="detail-item ${f.type === 'textarea' ? 'full' : ''}"><div class="k">${esc(f.label)}</div>
          <div class="v">${fmtValue(f, values[f.k])}</div></div>`).join('')}</div></section>`;
    }).join('');
  }

  window.RCUForms = { renderForm, renderDetails };
})();
