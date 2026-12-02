(function () {
  'use strict';
  const S = window.RCU_SCHEMAS;
  const DB_KEY = 'rcu_demo_db_v3';
  const SESSION_KEY = 'rcu_demo_session_v3';
  const DAY = 86400000;

  const nowISO = () => new Date().toISOString();
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const daysAgo = (n) => new Date(Date.now() - n * DAY);
  const ageDays = (from, to) => Math.max(0, Math.floor((new Date(to || Date.now()).setHours(0, 0, 0, 0) - new Date(from).setHours(0, 0, 0, 0)) / DAY));
  let seed = 42;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const isManager = (u) => u.role === 'MANAGER' || u.role === 'ADMIN';
  class HttpErr extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
  const bad = (m, x) => new HttpErr(400, m, x);
  const forbidden = (m) => new HttpErr(403, m || 'You do not have permission to do this');
  const notFound = (m) => new HttpErr(404, m || 'Not found');
  const sum = (arr, k) => arr.reduce((s, r) => s + Number(r[k] || 0), 0);
  const round1 = (v) => (v == null || isNaN(v) ? null : Math.round(v * 10) / 10);
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const groupBy = (rows, fn) => rows.reduce((m, r) => { const k = fn(r); (m[k] = m[k] || []).push(r); return m; }, {});

  const BRANCHES = [
    ['Mumbai - Andheri', 'Maharashtra', 'West'], ['Mumbai - Thane', 'Maharashtra', 'West'], ['Pune - Hadapsar', 'Maharashtra', 'West'],
    ['Nashik', 'Maharashtra', 'West'], ['Nagpur', 'Maharashtra', 'West'], ['Ahmedabad', 'Gujarat', 'West'], ['Surat', 'Gujarat', 'West'],
    ['Vadodara', 'Gujarat', 'West'], ['Bengaluru - Jayanagar', 'Karnataka', 'South'], ['Mysuru', 'Karnataka', 'South'],
    ['Chennai - Anna Nagar', 'Tamil Nadu', 'South'], ['Coimbatore', 'Tamil Nadu', 'South'], ['Hyderabad - Kukatpally', 'Telangana', 'South'],
    ['Kochi', 'Kerala', 'South'], ['Thrissur', 'Kerala', 'South'], ['Delhi - Janakpuri', 'Delhi', 'North'], ['Jaipur', 'Rajasthan', 'North'],
    ['Indore', 'Madhya Pradesh', 'Central'], ['Lucknow', 'Uttar Pradesh', 'North'], ['Kolkata - Salt Lake', 'West Bengal', 'East']];
  const DSA_VENDORS = [
    'Apex FinServe DSA (DSA-1042)', 'Sahyadri Capital Partners (DSA-2019)', 'Narmada Direct Associates (DSA-3088)',
    'Metro Shield Valuers (VND-4112)', 'Kaveri Loan Connectors (DSA-5021)', 'Deccan Credit Advisors (DSA-6104)',
    'Vanguard Legal & Title (VND-7205)', 'Horizon Channel Services (DSA-8310)'];
  const FIRST = ['Amit', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Anjali', 'Suresh', 'Kavita', 'Rohan', 'Meera', 'Arjun', 'Pooja', 'Nikhil',
    'Deepa', 'Sanjay', 'Ritu', 'Karan', 'Neha', 'Manoj', 'Swati', 'Rajesh', 'Lata', 'Imran', 'Fatima', 'Joseph', 'Mary', 'Harpreet'];
  const LAST = ['Kadam', 'Ghanekar', 'Singh', 'Ramkrishnani', 'Birwatkar', 'Shah', 'Desai', 'Phule', 'Gupta', 'Menon', 'Joshi', 'Rao', 'Pillai',
    'Mehta', 'Khan', 'Fernandes', 'Nair', 'Das', 'Verma', 'Kapoor'];
  const person = () => `${pick(FIRST)} ${pick(LAST)}`;
  const USERS = [
    ['ADM001', 'Portal Admin', 'admin@rcu-demo.local', 'ADMIN', 'IT Administrator', 'Mumbai - Andheri', null, 'Chief Risk Officer', 'cro@rcu-demo.local'],
    ['MGR001', 'Digambar Phule', 'digambar.p@rcu-demo.local', 'MANAGER', 'Central RCU Reviewer - West', 'Mumbai - Andheri', 'ADM001', 'Portal Admin', 'admin@rcu-demo.local'],
    ['MGR002', 'Kumarasan Durai', 'kumarasan.d@rcu-demo.local', 'MANAGER', 'Central RCU Reviewer - South', 'Kochi', 'ADM001', 'Portal Admin', 'admin@rcu-demo.local'],
    ['EXE001', 'Atish Ghanekar', 'atish.g@rcu-demo.local', 'EXECUTIVE', 'RCU User - Maharashtra', 'Pune - Hadapsar', 'MGR001', 'Digambar Phule', 'digambar.p@rcu-demo.local'],
    ['EXE002', 'Nithyanandhan Sekar', 'nithyanandhan.s@rcu-demo.local', 'EXECUTIVE', 'RCU User - Kerala', 'Kochi', 'MGR002', 'Kumarasan Durai', 'kumarasan.d@rcu-demo.local'],
    ['EXE003', 'Anand Kumar Sing', 'anand.k@rcu-demo.local', 'EXECUTIVE', 'RCU User - Gujarat', 'Ahmedabad', 'MGR001', 'Digambar Phule', 'digambar.p@rcu-demo.local'],
    ['EXE004', 'Piyush Ramkrishnani', 'piyush.r@rcu-demo.local', 'EXECUTIVE', 'RCU User - Tamil Nadu', 'Chennai - Anna Nagar', 'MGR002', 'Kumarasan Durai', 'kumarasan.d@rcu-demo.local'],
    ['EXE005', 'Christian Joyal', 'christian.j@rcu-demo.local', 'EXECUTIVE', 'RCU User - Delhi', 'Delhi - Janakpuri', 'MGR001', 'Digambar Phule', 'digambar.p@rcu-demo.local']];
  const TEXT = {
    background: ['Branch flagged mismatch in income documents during file review.', 'Customer complaint received regarding loan not availed.',
      'Sampling by RCU identified altered bank statements.', 'Field verification found the business premises non-existent.',
      'Duplicate property papers noticed across two applications.'],
    findings: ['Bank statement verified with issuing bank found to be fabricated.', 'Salary slips not matching employer records; employer confirms no such employee.',
      'Property title documents found to be forged; original held by another lender.', 'RM had shared customer documents with an unauthorised connector.',
      'Customer identity verified as genuine; no fraud established.'],
    rca: ['Income documents accepted without source verification.', 'Field investigation waived by branch without approval.',
      'Collusion between connector and sourcing RM.', 'Gap in property search report validation.'],
    rec: ['Mandate bank statement verification through account aggregator.', 'Blacklist DSA and initiate recovery.',
      'Refresher training for credit team on document checks.', 'Add property search re-verification for high value files.'],
    modus: ['Fabricated income proofs to inflate eligibility.', 'Identity of a third party used to obtain the loan.', 'Same property pledged with multiple lenders.']
  };

  function fakeValues(schema, ctx) {
    const v = {};
    S.allFields(schema).forEach((f) => {
      if (f.showIf && !S.matches(f.showIf, v)) return;
      const k = f.k;
      if (f.type === 'branch') { v[k] = ctx.branch; return; }
      if (f.type === 'state') { v[k] = ctx.state; return; }
      if (k === 'risk_level') { v[k] = ctx.risk; return; }
      if (k === 'fraud_type') { v[k] = ctx.fraud; return; }
      if (['applicant_name', 'customer_name', 'employee_name', 'subject_name'].includes(k)) { v[k] = ctx.subject; return; }
      if (k === 'title' && ctx.title) { v[k] = ctx.title; return; }
      if ((k === 'sourcing_person' || k === 'dsa') && ctx.dsa) { v[k] = ctx.dsa; return; }
      if (k === 'sourcing_type' && ctx.dsa) { v[k] = 'Channel'; return; }
      if (!f.req && !f.reqIf && rnd() < 0.35) return;
      if (f.req === 'close' && !ctx.complete && rnd() < 0.7) return;
      switch (f.type) {
        case 'select': v[k] = pick(f.opts); break;
        case 'yesno': v[k] = rnd() < 0.5 ? 'Yes' : 'No'; break;
        case 'date': v[k] = iso(daysAgo(ctx.age + int(1, 40))); break;
        case 'number':
          if (/amount|outstanding|exposure|loss|prevented|avoided/.test(k)) v[k] = int(2, 80) * 50000;
          else if (/score|compliance/.test(k)) v[k] = int(55, 98);
          else v[k] = int(f.min || 0, Math.min(f.max || 60, 60));
          break;
        case 'textarea':
          v[k] = /finding/.test(k) ? pick(TEXT.findings) : /rca|root/.test(k) ? pick(TEXT.rca) : /recommend|action_taken/.test(k) ? pick(TEXT.rec)
            : /modus/.test(k) ? pick(TEXT.modus) : pick(TEXT.background);
          break;
        default:
          v[k] = /emp_id|employee_id/.test(k) ? 'E' + int(10000, 99999) : /lan|loan_app_no/.test(k) ? 'LAN' + int(10000000, 99999999)
            : /_ref$/.test(k) ? 'REF-' + int(1000, 9999) : k === 'title' ? 'Fraud awareness session' : person();
      }
    });
    return v;
  }

  function generate() {
    seed = 42;
    const db = {
      users: [], branches: [], cases: [], evidence: [], activities: [], notifications: [], audit: [], sessions: [],
      email_logs: [], sla_config: { ...S.SLA_DEFAULTS, warnPct: 80, autoEmails: true }, counters: {}, seq: {}
    };
    const id = (t) => (db.seq[t] = (db.seq[t] || 0) + 1);
    BRANCHES.forEach(([name, state, region]) => db.branches.push({ id: id('branch'), name, state, region, status: 'Active' }));
    USERS.forEach(([emp_id, name, email, role, designation, branch, l1Emp, l1Name, l1Email]) => db.users.push({
      id: id('user'), emp_id, name, email, role, designation, branch,
      state: BRANCHES.find((b) => b[0] === branch)[1],
      reporting_manager_emp: l1Emp, reporting_manager_name: l1Name, reporting_manager_email: l1Email,
      status: 'Active', must_change_password: false, last_login_at: null, created_at: nowISO(), updated_at: nowISO()
    }));
    db.users.forEach((u) => {
      if (u.reporting_manager_emp) {
        const m = db.users.find((x) => x.emp_id === u.reporting_manager_emp);
        if (m) u.reporting_manager_id = m.id;
      }
    });
    const uid = (e) => db.users.find((u) => u.emp_id === e).id;
    const nameOf = (i) => (db.users.find((u) => u.id === i) || {}).name;
    const execs = ['EXE001', 'EXE002', 'EXE003', 'EXE004', 'EXE005'].map(uid);
    const mgrs = [uid('MGR001'), uid('MGR002')];
    const log = (user, action, entity, entityId, summary, at) => db.audit.push({ id: id('audit'), user_id: user, user_name: nameOf(user), action, entity, entity_id: String(entityId), summary, details: null, ip: '10.0.0.' + int(2, 250), created_at: at.toISOString() });

    const typeWeights = ['PRE', 'PRE', 'PRE', 'POST', 'POST', 'POST', 'EMP', 'CC', 'CC', 'WB'];
    for (let n = 0; n < 160; n++) {
      const type = pick(typeWeights);
      const schema = S.INVESTIGATION_TYPES[type];
      const age = int(1, 420);
      const createdAt = daysAgo(age);
      const roll = rnd();
      const status = age < 20 ? (roll < 0.8 ? 'Open' : 'Under Review') : roll < 0.62 ? 'Closed' : roll < 0.82 ? 'Open' : 'Under Review';
      const [branch, state] = pick(BRANCHES);
      const dsa = (type === 'PRE' || type === 'POST') ? (rnd() < 0.78 ? pick(DSA_VENDORS) : 'Direct / Branch Walk-in') : (type === 'WB' && rnd() < 0.35 ? pick(DSA_VENDORS) : null);
      const ctx = { branch, state, age, complete: status !== 'Open', subject: person(), risk: pick(['Low', 'Medium', 'Medium', 'High', 'High', 'Critical']),
        fraud: type === 'EMP' ? pick(['Internal Fraud', 'Collusion', 'Employee Misconduct']) : pick(S.FRAUD_TYPES.slice(0, 7)), dsa };
      const { clean } = S.validate(schema, fakeValues(schema, ctx), ctx.complete ? 'close' : 'save');
      clean.state = state;
      const core = S.coreColumns(schema, clean);
      const key = `RCU-${type}-${createdAt.getFullYear()}`;
      db.counters[key] = (db.counters[key] || 0) + 1;
      const stateExec = db.users.find((u) => u.role === 'EXECUTIVE' && u.state === state);
      const creator = stateExec && rnd() < 0.75 ? stateExec.id : pick(execs.concat(mgrs));
      const assignee = rnd() < 0.08 ? null : (stateExec && rnd() < 0.72 ? stateExec.id : pick(execs));
      const closedAt = status === 'Closed' ? new Date(createdAt.getTime() + int(5, Math.min(age, 90)) * DAY) : null;
      const closer = pick(mgrs);
      const c = { id: id('case'), case_no: `${key}-${String(db.counters[key]).padStart(4, '0')}`, inv_type: type, subject_name: core.subject_name, lan: core.lan || null,
        branch, state, product: core.product || null, loan_amount: core.loan_amount ?? null, fraud_type: core.fraud_type, risk_level: core.risk_level,
        dsa_vendor: core.dsa_vendor || dsa || null,
        detection_date: iso(daysAgo(age + int(0, 5))), exposure_amount: core.exposure_amount ?? null, loss_amount: core.loss_amount ?? null,
        assigned_to: assignee, escalated: status !== 'Closed' && ctx.risk === 'Critical' && rnd() < 0.5, details: clean, status,
        closed_at: closedAt ? closedAt.toISOString() : null, closed_by: closedAt ? closer : null,
        closure_remarks: closedAt ? 'Investigation complete. Findings and recommendations accepted.' : null, is_deleted: false,
        created_by: creator, created_at: createdAt.toISOString(), updated_by: creator, updated_at: (closedAt || createdAt).toISOString() };
      db.cases.push(c);
      log(creator, 'CREATE', 'investigation', c.id, `Created ${schema.short} case ${c.case_no} (${c.subject_name})`, createdAt);
      if (assignee) log(mgrs[0], 'ASSIGN', 'investigation', c.id, `${c.case_no} assigned to ${nameOf(assignee)}`, new Date(createdAt.getTime() + 3600000));
      if (closedAt) log(closer, 'CLOSE', 'investigation', c.id, `${c.case_no} closed`, closedAt);
    }

    // Seed initial email logs for escalated cases
    db.cases.filter((c) => c.escalated).slice(0, 6).forEach((c) => {
      const toU = db.users.find((u) => u.id === (c.assigned_to || c.created_by));
      const revU = db.users.filter((u) => u.role === 'MANAGER');
      const ccList = [...revU.map((r) => ({ name: r.name, email: r.email, role: S.ROLES[r.role] }))];
      if (toU && toU.reporting_manager_email && !ccList.some((x) => x.email === toU.reporting_manager_email)) {
        ccList.push({ name: toU.reporting_manager_name, email: toU.reporting_manager_email, role: 'L1 Reporting Manager' });
      }
      db.email_logs.push({
        id: id('email'), trigger_type: 'ESCALATION', case_id: c.id, case_no: c.case_no,
        to: toU ? [{ name: toU.name, email: toU.email, emp_id: toU.emp_id }] : [],
        cc: ccList,
        subject: `[ESCALATED] ${c.case_no} · ${c.subject_name} (${c.branch}, ${c.state})`,
        body: `Case No: ${c.case_no}\nType: ${S.INVESTIGATION_TYPES[c.inv_type].label}\nCustomer / Subject: ${c.subject_name}\nBranch / State: ${c.branch}, ${c.state}\nRisk Level: ${c.risk_level}\nStatus: ${c.status}\n\nReason for Escalation:\nCritical risk exposure requires immediate field verification and closure review.`,
        triggered_by: 'Digambar Phule', created_at: c.updated_at
      });
    });

    const titles = ['Fraud awareness for sales', 'Document verification basics', 'KYC red flags', 'Property fraud patterns', 'Whistleblower policy refresher'];
    for (let n = 0; n < 70; n++) {
      const type = pick(Object.keys(S.ACTIVITY_TYPES));
      const schema = S.ACTIVITY_TYPES[type];
      const age = int(-20, 300);
      const [branch, state] = pick(BRANCHES);
      const status = age < 0 ? 'Planned' : pick(['In Progress', 'Completed', 'Completed', 'Closed', 'Planned']);
      const ctx = { branch, state, age: Math.max(age, 0), complete: status === 'Completed' || status === 'Closed', subject: person(), title: type === 'TRAINING' ? pick(titles) : undefined };
      const values = fakeValues(schema, ctx);
      values[S.allFields(schema).find((f) => f.col === 'activity_date').k] = iso(daysAgo(age));
      const due = S.allFields(schema).find((f) => f.col === 'due_date');
      if (due) values[due.k] = iso(daysAgo(age - int(15, 45)));
      const { clean } = S.validate(schema, values, ctx.complete ? 'close' : 'save');
      clean.state = state;
      const core = S.coreColumns(schema, clean);
      const key = `ACT-${type}-${daysAgo(Math.max(age, 0)).getFullYear()}`;
      db.counters[key] = (db.counters[key] || 0) + 1;
      const owner = pick(execs);
      const created = daysAgo(Math.max(age, 0) + 2);
      const a = { id: id('act'), activity_no: `${key}-${String(db.counters[key]).padStart(4, '0')}`, activity_type: type, title: core.title || `${schema.label} - ${branch}`,
        branch, state, activity_date: core.activity_date, due_date: core.due_date || null, owner_id: owner, details: clean, status, is_deleted: false,
        created_by: owner, created_at: created.toISOString(), updated_by: owner, updated_at: created.toISOString() };
      db.activities.push(a);
      log(owner, 'CREATE', 'activity', a.id, `Created ${schema.label}: ${a.title}`, created);
    }
    db.cases.filter((c) => c.status !== 'Closed').sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).forEach((c) => {
      mgrs.forEach((m) => db.notifications.push({ id: id('notif'), user_id: m, kind: 'NEW_CASE', title: `New case ${c.case_no}`, message: `${c.subject_name} - ${c.risk_level} risk`, link: `#/investigation?id=${c.id}`, is_read: false, created_at: c.created_at }));
      if (c.assigned_to) db.notifications.push({ id: id('notif'), user_id: c.assigned_to, kind: 'ASSIGNED', title: `Investigation assigned: ${c.case_no}`, message: `You have been assigned ${c.subject_name}`, link: `#/investigation?id=${c.id}`, is_read: false, created_at: c.created_at });
    });
    db.audit.sort((a, b) => a.created_at.localeCompare(b.created_at));
    db.audit.forEach((a, i) => { a.id = i + 1; });
    db.seq.audit = db.audit.length;
    return db;
  }

  let db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(DB_KEY) || 'null'); } catch (e) { db = null; }
    if (!db) { db = generate(); persist(); }
    if (!db.email_logs) db.email_logs = [];
    if (!db.sla_config) db.sla_config = { ...S.SLA_DEFAULTS, warnPct: 80, autoEmails: true };
  }
  function persist() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
    catch (e) {
      db.evidence.forEach((ev) => { ev.data = null; });
      try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e2) { /* ignore */ }
    }
  }
  load();
  const nextId = (t) => (db.seq[t] = (db.seq[t] || 0) + 1);
  const userById = (i) => db.users.find((u) => u.id === i);
  const nameOf = (i) => (userById(i) || {}).name || null;

  function audit(user, action, entity, entityId, summary, details) {
    db.audit.push({ id: nextId('audit'), user_id: user ? user.id : null, user_name: user ? user.name : 'System', action, entity,
      entity_id: entityId != null ? String(entityId) : null, summary, details: details || null, ip: '127.0.0.1 (demo)', created_at: nowISO() });
  }
  function notify(ids, n) {
    [...new Set(ids.filter(Boolean))].forEach((u) => db.notifications.push({ id: nextId('notif'), user_id: u, is_read: false, created_at: nowISO(), ...n }));
  }
  const managerIds = () => db.users.filter((u) => u.role === 'MANAGER' && u.status === 'Active').map((u) => u.id);
  const managers = () => db.users.filter((u) => u.role === 'MANAGER' && u.status === 'Active');
  const link = (id) => `#/investigation?id=${id}`;

  function getL1Info(u) {
    if (!u) return null;
    if (u.reporting_manager_id) {
      const m = userById(u.reporting_manager_id);
      if (m) return { id: m.id, name: m.name, email: m.email, role: 'L1 Reporting Manager' };
    }
    if (u.reporting_manager_email) {
      return { id: null, name: u.reporting_manager_name || 'L1 Manager', email: u.reporting_manager_email, role: 'L1 Reporting Manager' };
    }
    return null;
  }

  function slaInfo(c) {
    const cfg = db.sla_config || S.SLA_DEFAULTS;
    const limit = Number(cfg[c.risk_level] || 30);
    const age = ageDays(c.created_at, c.closed_at);
    const pct = Math.round((age / limit) * 100);
    let sla_status = 'On Track';
    if (c.status !== 'Closed') {
      if (age > limit) sla_status = 'Breached';
      else if (pct >= Number(cfg.warnPct || 80)) sla_status = 'Approaching';
    }
    return { sla_days: limit, sla_pct: pct, sla_status };
  }

  function dedupeContacts(arr) {
    const seen = new Set();
    return arr.filter((x) => {
      if (!x || !x.email || seen.has(x.email.toLowerCase())) return false;
      seen.add(x.email.toLowerCase());
      return true;
    });
  }

  function sendCaseEmail(actor, c, triggerType, reasonText) {
    const assignee = userById(c.assigned_to) || userById(c.created_by);
    const creator = userById(c.created_by);
    const reviewers = managers().map((r) => ({ name: r.name, email: r.email, role: S.ROLES[r.role], id: r.id }));
    const l1 = getL1Info(assignee || creator);
    let to = [];
    let cc = [];
    let subject = '';
    const age = ageDays(c.created_at, c.closed_at);
    const baseDetails = [
      `Case No: ${c.case_no}`,
      `Investigation Type: ${S.INVESTIGATION_TYPES[c.inv_type].label}`,
      `Customer / Subject: ${c.subject_name}${c.lan ? ' (' + c.lan + ')' : ''}`,
      `Branch / State: ${c.branch || '-'}, ${c.state || '-'}`,
      `Fraud Classification: ${c.fraud_type || '-'}`,
      `Risk Level: ${c.risk_level} | Status: ${c.status} | Age: ${age} days`,
      `Exposure: ${c.exposure_amount != null ? '₹' + c.exposure_amount.toLocaleString('en-IN') : '-'}`
    ].join('\n');

    if (triggerType === 'ESCALATION') {
      if (assignee) to.push({ id: assignee.id, name: assignee.name, email: assignee.email, emp_id: assignee.emp_id });
      cc = dedupeContacts([...reviewers, l1]);
      subject = `[ESCALATED] ${c.case_no} · ${c.subject_name} (${c.branch || '-'}, ${c.state || '-'})`;
    } else if (triggerType === 'SLA_BREACHED' || triggerType === 'SLA_APPROACHING') {
      if (assignee) to.push({ id: assignee.id, name: assignee.name, email: assignee.email, emp_id: assignee.emp_id });
      cc = dedupeContacts([...reviewers, l1]);
      const tag = triggerType === 'SLA_BREACHED' ? 'SLA BREACHED' : 'SLA APPROACHING';
      subject = `[${tag}] ${c.case_no} · ${c.risk_level} Risk (${age}d open)`;
    } else if (triggerType === 'HIGH_RISK_CREATED') {
      to = reviewers.map((r) => ({ id: r.id, name: r.name, email: r.email }));
      const cl1 = getL1Info(creator);
      cc = dedupeContacts([cl1]);
      subject = `[HIGH RISK ALERT] New ${c.risk_level} Case ${c.case_no} (${c.branch || '-'})`;
    } else if (triggerType === 'CROSS_STATE_ASSIGNED' || triggerType === 'CASE_ASSIGNED') {
      if (assignee) to.push({ id: assignee.id, name: assignee.name, email: assignee.email, emp_id: assignee.emp_id });
      cc = dedupeContacts([l1, ...reviewers]);
      const tag = triggerType === 'CROSS_STATE_ASSIGNED' ? 'CROSS-STATE ASSIGNMENT' : 'CASE ASSIGNED';
      subject = `[${tag}] ${c.case_no} assigned to ${assignee ? assignee.name : 'Investigator'}`;
    } else if (triggerType === 'SENT_BACK') {
      if (assignee) to.push({ id: assignee.id, name: assignee.name, email: assignee.email, emp_id: assignee.emp_id });
      cc = dedupeContacts([l1]);
      subject = `[SENT BACK] ${c.case_no} requires additional investigation`;
    } else if (triggerType === 'CASE_CLOSED') {
      if (assignee) to.push({ id: assignee.id, name: assignee.name, email: assignee.email, emp_id: assignee.emp_id });
      if (creator && (!assignee || creator.id !== assignee.id)) to.push({ id: creator.id, name: creator.name, email: creator.email, emp_id: creator.emp_id });
      cc = dedupeContacts([l1]);
      subject = `[CASE CLOSED] ${c.case_no} · ${c.subject_name}`;
    }

    const body = `${baseDetails}${reasonText ? `\n\nRemarks / Reason:\n${reasonText}` : ''}\n\nTriggered By: ${actor ? actor.name : 'RCU Automated SLA Monitor'}`;
    const entry = {
      id: nextId('email'), trigger_type: triggerType, case_id: c.id, case_no: c.case_no,
      to, cc, subject, body, triggered_by: actor ? actor.name : 'System SLA Monitor', created_at: nowISO()
    };
    db.email_logs.push(entry);
    audit(actor, 'EMAIL_SENT', 'email', c.id, `${triggerType} email sent for ${c.case_no} to ${to.map((x) => x.email).join(', ') || 'Reviewers'} (CC: ${cc.map((x) => x.email).join(', ') || 'None'})`);
    return entry;
  }

  function currentUser() {
    let sid = null;
    try { sid = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { /* ignore */ }
    const s = sid && db.sessions.find((x) => x.id === sid.id && x.status === 'Active');
    const u = s && userById(s.user_id);
    if (!u || u.status !== 'Active') throw new HttpErr(401, 'Please sign in');
    const l1 = getL1Info(u);
    return {
      id: u.id, empId: u.emp_id, name: u.name, email: u.email, role: u.role, designation: u.designation,
      branch: u.branch, state: u.state, reporting_manager_id: u.reporting_manager_id || null,
      reporting_manager_name: l1 ? l1.name : null, reporting_manager_email: l1 ? l1.email : null,
      mustChangePassword: false, _session: s
    };
  }

  // RBAC: Admin & Central RCU Reviewer see all Pan-India; RCU User sees own State + cases assigned/created by them
  const visible = (user, c) => !c.is_deleted && (isManager(user) || c.state === user.state || c.assigned_to === user.id || c.created_by === user.id);

  function permissions(user, c) {
    const own = c.created_by === user.id || c.assigned_to === user.id || c.state === user.state;
    const mgr = isManager(user);
    const open = c.status === 'Open', closed = c.status === 'Closed';
    return {
      canEdit: (open && (own || mgr)) || (c.status === 'Under Review' && mgr),
      canSubmit: open && (own || mgr),
      canClose: mgr && !closed,
      canSendBack: mgr && c.status === 'Under Review',
      canReopen: mgr && closed,
      canAssign: mgr && !closed,
      canEscalate: (own || mgr) && !closed && !c.escalated,
      canUploadEvidence: (own || mgr) && !closed,
      canDelete: user.role === 'ADMIN'
    };
  }
  function decorate(c) {
    const assignee = userById(c.assigned_to);
    const crossState = Boolean(assignee && assignee.role === 'EXECUTIVE' && c.state && assignee.state && assignee.state !== c.state);
    return {
      ...c, assigned_name: nameOf(c.assigned_to), assigned_state: assignee ? assignee.state : null, cross_state: crossState,
      created_name: nameOf(c.created_by), closed_by_name: nameOf(c.closed_by), updated_name: nameOf(c.updated_by),
      age_days: ageDays(c.created_at, c.closed_at), ...slaInfo(c)
    };
  }
  function getCase(user, id) {
    const c = db.cases.find((x) => x.id === id);
    if (!c || !visible(user, c)) throw notFound('Case not found or you do not have access to it');
    return c;
  }
  function validateValues(schema, values, stage) {
    const { clean, errors } = S.validate(schema, values, stage);
    if (clean.branch) {
      const b = db.branches.find((x) => x.name === clean.branch && x.status === 'Active');
      if (!b) errors.branch = 'Branch is not in the branch master'; else clean.state = b.state;
    }
    if (Object.keys(errors).length) throw bad('Please correct the highlighted fields', { errors });
    return { clean, core: S.coreColumns(schema, clean) };
  }
  function applyCore(c, core, clean) {
    Object.assign(c, {
      subject_name: core.subject_name, lan: core.lan || null, branch: core.branch || null, state: core.state || null, product: core.product || null,
      loan_amount: core.loan_amount ?? null, fraud_type: core.fraud_type || null, risk_level: core.risk_level || 'Medium', detection_date: core.detection_date || null,
      dsa_vendor: core.dsa_vendor || c.dsa_vendor || null,
      exposure_amount: core.exposure_amount ?? null, loss_amount: core.loss_amount ?? null, details: clean
    });
  }
  function closeStageCheck(c) {
    const { errors } = S.validate(S.INVESTIGATION_TYPES[c.inv_type], c.details, 'close');
    if (Object.keys(errors).length) throw bad(`Complete these fields before submitting / closing: ${Object.values(errors).map((e) => e.replace(/ is required$/, '')).join(', ')}`, { errors });
  }
  function filterCases(user, q, ignoreStatus) {
    const term = (q.q || '').toLowerCase();
    return db.cases.filter((c) => {
      if (!visible(user, c)) return false;
      if (q.type && c.inv_type !== q.type) return false;
      if (!ignoreStatus && q.status) { if (q.status === 'Pending' ? c.status === 'Closed' : c.status !== q.status) return false; }
      if (q.risk === 'High+') { if (!['High', 'Critical'].includes(c.risk_level)) return false; } else if (q.risk && c.risk_level !== q.risk) return false;
      if (q.branch && c.branch !== q.branch) return false;
      if (q.state && c.state !== q.state) return false;
      if (q.fraudType && c.fraud_type !== q.fraudType) return false;
      if (q.dsa && c.dsa_vendor !== q.dsa) return false;
      if (q.assignedTo === 'me' && c.assigned_to !== user.id) return false;
      if (q.assignedTo === 'none' && c.assigned_to) return false;
      if (/^\d+$/.test(q.assignedTo || '') && c.assigned_to !== Number(q.assignedTo)) return false;
      if (q.escalated === 'true' && !c.escalated) return false;
      if (q.from && c.created_at.slice(0, 10) < q.from) return false;
      if (q.to && c.created_at.slice(0, 10) > q.to) return false;
      if (q.minAge && ageDays(c.created_at, c.closed_at) < Number(q.minAge)) return false;
      if (term && ![c.case_no, c.subject_name, c.lan, c.branch, c.dsa_vendor].join(' ').toLowerCase().includes(term)) return false;
      return true;
    });
  }
  const RISK_ORDER = { Low: 1, Medium: 2, High: 3, Critical: 4 };
  function sortRows(rows, sort, dir) {
    const key = { created_at: (r) => r.created_at, case_no: (r) => r.case_no, subject_name: (r) => r.subject_name, branch: (r) => r.branch || '',
      status: (r) => r.status, risk_level: (r) => RISK_ORDER[r.risk_level], age_days: (r) => r.age_days }[sort] || ((r) => r.created_at);
    const m = dir === 'asc' ? 1 : -1;
    return rows.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * m || (b.id - a.id); });
  }
  const page = (rows, q) => {
    const p = Math.max(1, Number(q.page) || 1), ps = Math.min(200, Math.max(1, Number(q.pageSize) || 25));
    return { rows: rows.slice((p - 1) * ps, p * ps), total: rows.length, page: p, pageSize: ps };
  };

  function csv(filename, columns, rows, title) {
    const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const lines = [];
    if (title) lines.push(cell(title), cell(`Generated ${new Date().toLocaleString('en-IN')} (demo data)`), '');
    lines.push(columns.map((c) => cell(c.label)).join(','));
    rows.forEach((r) => lines.push(columns.map((c) => cell(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(',')));
    return { __file: true, name: filename.replace(/\.xlsx$/, '.csv'), blob: new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }) };
  }

  const TYPE_SHORT = (t) => S.INVESTIGATION_TYPES[t].short;
  const caseAgg = (rows) => ({ total: rows.length, open: rows.filter((r) => r.status === 'Open').length, review: rows.filter((r) => r.status === 'Under Review').length,
    closed: rows.filter((r) => r.status === 'Closed').length, high_risk: rows.filter((r) => ['High', 'Critical'].includes(r.risk_level)).length,
    exposure: sum(rows, 'exposure_amount'), loss: sum(rows, 'loss_amount'),
    avg_tat: round1(avg(rows.filter((r) => r.status === 'Closed').map((r) => ageDays(r.created_at, r.closed_at)))) });
  const aggCols = [{ key: 'total', label: 'Total Cases', type: 'number' }, { key: 'open', label: 'Open', type: 'number' }, { key: 'review', label: 'Under Review', type: 'number' },
    { key: 'closed', label: 'Closed', type: 'number' }, { key: 'high_risk', label: 'High / Critical Risk', type: 'number' }, { key: 'exposure', label: 'Exposure (₹)', type: 'money' },
    { key: 'loss', label: 'Loss (₹)', type: 'money' }, { key: 'avg_tat', label: 'Avg TAT (Days)', type: 'number' }];
  const byTotal = (a, b) => b.total - a.total;
  const REPORTS = {
    'investigation-summary': { title: 'Investigation Summary', desc: 'Cases by investigation type with status, risk and exposure.', columns: [{ key: 'label', label: 'Investigation Type' }, ...aggCols],
      run: (cs) => Object.entries(groupBy(cs, (c) => c.inv_type)).map(([k, r]) => ({ label: TYPE_SHORT(k), ...caseAgg(r) })).sort(byTotal) },
    'branch-wise': { title: 'Branch Wise Report', desc: 'Case volume and outcome per branch.', columns: [{ key: 'branch', label: 'Branch' }, { key: 'state', label: 'State' }, ...aggCols],
      run: (cs) => Object.entries(groupBy(cs, (c) => c.branch || 'Not set')).map(([k, r]) => ({ branch: k, state: r[0].state, ...caseAgg(r) })).sort(byTotal) },
    'state-wise': { title: 'State Wise Report', desc: 'Case volume and outcome per state.', columns: [{ key: 'state', label: 'State' }, { key: 'branches', label: 'Branches Involved', type: 'number' }, ...aggCols],
      run: (cs) => Object.entries(groupBy(cs, (c) => c.state || 'Not set')).map(([k, r]) => ({ state: k, branches: new Set(r.map((x) => x.branch)).size, ...caseAgg(r) })).sort(byTotal) },
    'fraud-type': { title: 'Fraud Type Report', desc: 'Distribution of fraud classifications.', columns: [{ key: 'fraud_type', label: 'Fraud Classification' }, ...aggCols],
      run: (cs) => Object.entries(groupBy(cs, (c) => c.fraud_type || 'Not set')).map(([k, r]) => ({ fraud_type: k, ...caseAgg(r) })).sort(byTotal) },
    'investigator-performance': { title: 'Investigator Performance', desc: 'Workload, closures and turnaround per investigator.',
      columns: [{ key: 'investigator', label: 'Investigator' }, { key: 'emp_id', label: 'Emp ID' }, { key: 'assigned', label: 'Assigned', type: 'number' }, { key: 'pending', label: 'Pending', type: 'number' },
        { key: 'closed', label: 'Closed', type: 'number' }, { key: 'pending_30', label: 'Pending > 30 Days', type: 'number' }, { key: 'avg_tat', label: 'Avg TAT (Days)', type: 'number' }, { key: 'closure_rate', label: 'Closure Rate %', type: 'number' }],
      run: (cs) => Object.entries(groupBy(cs, (c) => c.assigned_to || 0)).map(([k, r]) => {
        const u = userById(Number(k)); const closed = r.filter((c) => c.status === 'Closed');
        return { investigator: u ? u.name : 'Unassigned', emp_id: u ? u.emp_id : '', assigned: r.length, pending: r.length - closed.length, closed: closed.length,
          pending_30: r.filter((c) => c.status !== 'Closed' && ageDays(c.created_at) > 30).length, avg_tat: round1(avg(closed.map((c) => ageDays(c.created_at, c.closed_at)))),
          closure_rate: round1(100 * closed.length / r.length) };
      }).sort((a, b) => b.assigned - a.assigned) },
    'monthly-mis': { title: 'Monthly MIS', desc: 'Month-wise new, closed and pending cases with exposure.', monthly: true,
      columns: [{ key: 'month', label: 'Month' }, { key: 'opened', label: 'New Cases', type: 'number' }, { key: 'closed', label: 'Closed', type: 'number' }, { key: 'pending_eom', label: 'Pending At Month End', type: 'number' },
        { key: 'high_risk', label: 'New High / Critical', type: 'number' }, { key: 'exposure', label: 'New Exposure (₹)', type: 'money' }, { key: 'loss', label: 'New Loss (₹)', type: 'money' }],
      run: (cs, q) => {
        const end = q.to ? new Date(q.to) : new Date();
        const start = q.from ? new Date(q.from) : new Date(end.getFullYear(), end.getMonth() - 11, 1);
        const out = [];
        for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
          const nx = new Date(d.getFullYear(), d.getMonth() + 1, 1);
          const inM = (v) => v && new Date(v) >= d && new Date(v) < nx;
          const newC = cs.filter((c) => inM(c.created_at));
          out.push({ month: d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }), opened: newC.length, closed: cs.filter((c) => inM(c.closed_at)).length,
            pending_eom: cs.filter((c) => new Date(c.created_at) < nx && (!c.closed_at || new Date(c.closed_at) >= nx)).length,
            high_risk: newC.filter((c) => ['High', 'Critical'].includes(c.risk_level)).length, exposure: sum(newC, 'exposure_amount'), loss: sum(newC, 'loss_amount') });
        }
        return out;
      } },
    ageing: { title: 'Ageing Report', desc: 'Pending (not closed) cases by age bucket and type.',
      columns: [{ key: 'label', label: 'Investigation Type' }, { key: 'b0', label: '0-15 Days', type: 'number' }, { key: 'b1', label: '16-30 Days', type: 'number' }, { key: 'b2', label: '31-60 Days', type: 'number' },
        { key: 'b3', label: '61-90 Days', type: 'number' }, { key: 'b4', label: '90+ Days', type: 'number' }, { key: 'total', label: 'Total Pending', type: 'number' }, { key: 'oldest', label: 'Oldest (Days)', type: 'number' }],
      run: (cs) => Object.entries(groupBy(cs.filter((c) => c.status !== 'Closed'), (c) => c.inv_type)).map(([k, r]) => {
        const ages = r.map((c) => ageDays(c.created_at));
        return { label: TYPE_SHORT(k), b0: ages.filter((a) => a <= 15).length, b1: ages.filter((a) => a > 15 && a <= 30).length, b2: ages.filter((a) => a > 30 && a <= 60).length,
          b3: ages.filter((a) => a > 60 && a <= 90).length, b4: ages.filter((a) => a > 90).length, total: r.length, oldest: Math.max(...ages) };
      }).sort(byTotal) },
    'ageing-detail': { title: 'Pending Case Ageing - Detail', desc: 'Every pending case with its age, oldest first.',
      columns: [{ key: 'case_no', label: 'Case No' }, { key: 'label', label: 'Type' }, { key: 'subject_name', label: 'Customer / Subject' }, { key: 'branch', label: 'Branch' }, { key: 'risk_level', label: 'Risk' },
        { key: 'status', label: 'Status' }, { key: 'assigned', label: 'Assigned To' }, { key: 'created_on', label: 'Created On', type: 'date' }, { key: 'age', label: 'Age (Days)', type: 'number' }],
      run: (cs) => cs.filter((c) => c.status !== 'Closed').map((c) => ({ case_no: c.case_no, label: TYPE_SHORT(c.inv_type), subject_name: c.subject_name, branch: c.branch, risk_level: c.risk_level,
        status: c.status, assigned: nameOf(c.assigned_to), created_on: c.created_at.slice(0, 10), age: ageDays(c.created_at) })).sort((a, b) => b.age - a.age) },
    'activity-summary': { title: 'Activity Summary', desc: 'Training, seeding, branch audit and hygiene checks by status.', activity: true,
      columns: [{ key: 'label', label: 'Activity' }, { key: 'total', label: 'Total', type: 'number' }, { key: 'planned', label: 'Planned', type: 'number' }, { key: 'in_progress', label: 'In Progress', type: 'number' },
        { key: 'completed', label: 'Completed', type: 'number' }, { key: 'closed', label: 'Closed', type: 'number' }, { key: 'overdue', label: 'Overdue', type: 'number' }, { key: 'branches', label: 'Branches Covered', type: 'number' }],
      run: (as) => Object.entries(groupBy(as, (a) => a.activity_type)).map(([k, r]) => ({ label: S.ACTIVITY_TYPES[k].label, total: r.length,
        planned: r.filter((a) => a.status === 'Planned').length, in_progress: r.filter((a) => a.status === 'In Progress').length, completed: r.filter((a) => a.status === 'Completed').length,
        closed: r.filter((a) => a.status === 'Closed').length, overdue: r.filter(isOverdue).length, branches: new Set(r.map((a) => a.branch)).size })).sort(byTotal) }
  };
  const isOverdue = (a) => a.due_date && a.due_date < iso(new Date()) && !['Completed', 'Closed'].includes(a.status);

  const routes = [];
  const on = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

  on('POST', '/auth/login', (req) => {
    const u = db.users.find((x) => x.emp_id.toLowerCase() === String(req.body.empId || '').trim().toLowerCase());
    if (!u || u.status !== 'Active') { audit(null, 'LOGIN_FAILED', 'auth', null, `Login failed for ${req.body.empId}`); throw new HttpErr(401, 'Unknown or inactive Employee ID'); }
    const s = { id: 'S' + Date.now() + Math.floor(Math.random() * 1000), user_id: u.id, ip: '127.0.0.1 (demo)', login_at: nowISO(), last_seen_at: nowISO(), logout_at: null, end_reason: null, status: 'Active' };
    db.sessions.push(s);
    u.last_login_at = nowISO();
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ id: s.id })); } catch (e) { /* ignore */ }
    audit(u, 'LOGIN', 'auth', u.id, `${u.name} signed in`);
    return { ok: true, mustChangePassword: false };
  });
  on('GET', '/auth/me', (req) => ({ user: { ...req.user, _session: undefined }, session: { loginAt: req.user._session.login_at, idleMinutes: 30 } }));
  on('POST', '/auth/logout', (req) => {
    Object.assign(req.user._session, { status: 'Ended', logout_at: nowISO(), end_reason: 'logout' });
    audit(req.user, 'LOGOUT', 'auth', req.user.id, `${req.user.name} signed out`);
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    return { ok: true };
  });
  on('POST', '/auth/change-password', (req) => {
    const p = req.body.newPassword || '';
    if (p.length < 8 || !/[A-Z]/.test(p) || !/[a-z]/.test(p) || !/\d/.test(p)) throw bad('Password must be 8+ characters with upper case, lower case and a number');
    audit(req.user, 'PASSWORD_CHANGED', 'user', req.user.id, `${req.user.name} changed password (demo - not stored)`);
    return { ok: true };
  });

  on('GET', '/masters', () => ({ branches: db.branches.slice().sort((a, b) => a.name.localeCompare(b.name)), states: [...new Set(db.branches.map((b) => b.state))].sort() }));
  const mgrOnly = (u) => { if (!isManager(u)) throw forbidden(); };
  const adminOnly = (u) => { if (u.role !== 'ADMIN') throw forbidden(); };

  on('POST', '/masters/branches', (req) => {
    adminOnly(req.user);
    const b = req.body;
    if (!b.name || !b.state) throw bad('Branch name and state are required');
    if (db.branches.some((x) => x.name === b.name)) throw new HttpErr(409, 'Branch already exists');
    const row = { id: nextId('branch'), name: b.name.trim(), state: b.state.trim(), region: b.region || null, status: b.status || 'Active' };
    db.branches.push(row); audit(req.user, 'BRANCH_CREATE', 'branch', row.id, `Added branch ${row.name} (${row.state})`);
    return { id: row.id };
  });
  on('PUT', '/masters/branches/:id', (req) => {
    adminOnly(req.user);
    const row = db.branches.find((x) => x.id === Number(req.params.id)); if (!row) throw notFound();
    Object.assign(row, { name: req.body.name, state: req.body.state, region: req.body.region || null, status: req.body.status });
    audit(req.user, 'BRANCH_UPDATE', 'branch', row.id, `Updated branch ${row.name}`);
    return { ok: true };
  });

  // dashboard
  on('GET', '/dashboard', (req) => {
    const q = req.query; const u = req.user;
    const cs = db.cases.filter((c) => visible(u, c) && (!q.type || c.inv_type === q.type) && (!q.state || c.state === q.state) && (!q.branch || c.branch === q.branch)
      && (!q.from || c.created_at.slice(0, 10) >= q.from) && (!q.to || c.created_at.slice(0, 10) <= q.to));
    const pend = cs.filter((c) => c.status !== 'Closed');
    const closed = cs.filter((c) => c.status === 'Closed');
    const gran = ['month', 'quarter', 'year'].includes(q.granularity) ? q.granularity : 'month';
    const now = new Date();
    const buckets = [];
    const n = { month: 12, quarter: 8, year: 5 }[gran];
    for (let i = n - 1; i >= 0; i--) {
      let s, e, label;
      if (gran === 'month') { s = new Date(now.getFullYear(), now.getMonth() - i, 1); e = new Date(s.getFullYear(), s.getMonth() + 1, 1); label = s.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }); }
      if (gran === 'quarter') { const q0 = Math.floor(now.getMonth() / 3) - i; s = new Date(now.getFullYear(), q0 * 3, 1); e = new Date(s.getFullYear(), s.getMonth() + 3, 1); label = `${s.getFullYear()} Q${Math.floor(s.getMonth() / 3) + 1}`; }
      if (gran === 'year') { s = new Date(now.getFullYear() - i, 0, 1); e = new Date(s.getFullYear() + 1, 0, 1); label = String(s.getFullYear()); }
      const inB = (v) => v && new Date(v) >= s && new Date(v) < e;
      buckets.push({ label, opened: cs.filter((c) => inB(c.created_at)).length, closed: cs.filter((c) => inB(c.closed_at)).length });
    }
    const cnt = (rows, fn) => Object.entries(groupBy(rows, fn)).map(([k, r]) => ({ k, n: r.length, open: r.filter((c) => c.status !== 'Closed').length })).sort((a, b) => b.n - a.n);
    const ageB = (a) => (a <= 15 ? '0-15 days' : a <= 30 ? '16-30 days' : a <= 60 ? '31-60 days' : a <= 90 ? '61-90 days' : '90+ days');
    const ageing = groupBy(pend, (c) => ageB(ageDays(c.created_at)));
    const yr = String(now.getFullYear());
    const acts = db.activities.filter((a) => !a.is_deleted && String(a.activity_date || a.created_at).slice(0, 4) === yr);
    return {
      scope: isManager(u) ? 'all' : 'state',
      userState: u.state,
      kpis: { total: cs.length, open: cs.filter((c) => c.status === 'Open').length, review: cs.filter((c) => c.status === 'Under Review').length, closed: closed.length,
        high_risk: pend.filter((c) => ['High', 'Critical'].includes(c.risk_level)).length, escalated: pend.filter((c) => c.escalated).length,
        overdue: pend.filter((c) => ageDays(c.created_at) > 30).length, exposure: sum(cs, 'exposure_amount'), loss: sum(cs, 'loss_amount'),
        avg_tat: round1(avg(closed.map((c) => ageDays(c.created_at, c.closed_at)))) },
      trend: { granularity: gran, rows: buckets },
      byType: cnt(cs, (c) => c.inv_type).map((r) => ({ ...r, label: TYPE_SHORT(r.k) })),
      byState: cnt(cs, (c) => c.state || 'Not set'), byBranch: cnt(cs, (c) => c.branch || 'Not set').slice(0, 10), byFraud: cnt(cs, (c) => c.fraud_type || 'Not set'),
      byRisk: S.RISK_LEVELS.map((k) => ({ k, n: pend.filter((c) => c.risk_level === k).length })),
      ageing: ['0-15 days', '16-30 days', '31-60 days', '61-90 days', '90+ days'].map((k) => ({ k, n: (ageing[k] || []).length })),
      recent: db.audit.filter((a) => ['investigation', 'activity', 'email'].includes(a.entity) && (isManager(u) || a.user_id === u.id)).slice(-10).reverse(),
      activities: Object.keys(S.ACTIVITY_TYPES).map((k) => { const r = acts.filter((a) => a.activity_type === k);
        return { k, label: S.ACTIVITY_TYPES[k].label, total: r.length, done: r.filter((a) => ['Completed', 'Closed'].includes(a.status)).length,
          pending: r.filter((a) => ['Planned', 'In Progress'].includes(a.status)).length, overdue: r.filter(isOverdue).length }; }),
      myQueue: db.cases.filter((c) => !c.is_deleted && c.assigned_to === u.id && c.status !== 'Closed')
        .sort((a, b) => (b.risk_level === 'Critical') - (a.risk_level === 'Critical') || a.created_at.localeCompare(b.created_at)).slice(0, 8)
        .map((c) => ({ id: c.id, case_no: c.case_no, inv_type: c.inv_type, subject_name: c.subject_name, branch: c.branch, risk_level: c.risk_level, status: c.status, age_days: ageDays(c.created_at) }))
    };
  });

  // analytics (Trend & Risk Hotspots)
  on('GET', '/analytics', (req) => {
    const q = req.query; const u = req.user;
    const cs = filterCases(u, q, true);
    const rankBy = (fn, labelKey) => Object.entries(groupBy(cs, fn)).map(([k, rows]) => {
      const pend = rows.filter((r) => r.status !== 'Closed');
      const hc = rows.filter((r) => ['High', 'Critical'].includes(r.risk_level));
      const escC = rows.filter((r) => r.escalated);
      const slaB = pend.filter((r) => slaInfo(r).sla_status === 'Breached');
      return {
        [labelKey]: k, total: rows.length, open: pend.length, high_critical: hc.length,
        critical: rows.filter((r) => r.risk_level === 'Critical').length,
        high: rows.filter((r) => r.risk_level === 'High').length,
        medium: rows.filter((r) => r.risk_level === 'Medium').length,
        low: rows.filter((r) => r.risk_level === 'Low').length,
        escalated: escC.length, sla_breached: slaB.length,
        exposure: sum(rows, 'exposure_amount'), loss: sum(rows, 'loss_amount')
      };
    }).sort((a, b) => b.total - a.total || b.exposure - a.exposure);

    const byState = rankBy((c) => c.state || 'Not set', 'name');
    const byBranch = rankBy((c) => c.branch || 'Not set', 'name').map((r) => {
      const sample = cs.find((c) => (c.branch || 'Not set') === r.name);
      return { ...r, state: sample ? sample.state : '' };
    });
    const byDsa = rankBy((c) => c.dsa_vendor || 'Direct / Not Specified', 'name').filter((d) => d.name !== 'Direct / Not Specified');
    const byFraud = rankBy((c) => c.fraud_type || 'Not set', 'name');
    const byProduct = rankBy((c) => c.product || 'Not Applicable', 'name');

    if (q.format === 'xlsx') {
      audit(u, 'EXPORT', 'report', 'analytics', 'Exported Risk Hotspot Analytics Matrix');
      return csv(`RCU_Risk_Hotspots_${S.todayISO()}.csv`, [
        { key: 'category', label: 'Parameter' }, { key: 'name', label: 'Entity' }, { key: 'total', label: 'Total Cases' },
        { key: 'open', label: 'Pending' }, { key: 'high_critical', label: 'High/Critical' }, { key: 'escalated', label: 'Escalated' },
        { key: 'sla_breached', label: 'SLA Breached' }, { key: 'exposure', label: 'Exposure (₹)' }, { key: 'loss', label: 'Loss (₹)' }
      ], [
        ...byState.map((x) => ({ category: 'State', ...x })),
        ...byBranch.map((x) => ({ category: 'Branch', ...x })),
        ...byDsa.map((x) => ({ category: 'DSA/Vendor', ...x })),
        ...byFraud.map((x) => ({ category: 'Fraud Type', ...x }))
      ], 'AegisRCU - Risk Parameter Hotspot Matrix');
    }

    const now = new Date();
    const monthlyTrend = [];
    for (let i = 11; i >= 0; i--) {
      const s = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const e = new Date(s.getFullYear(), s.getMonth() + 1, 1);
      const inM = cs.filter((c) => new Date(c.created_at) >= s && new Date(c.created_at) < e);
      monthlyTrend.push({
        label: s.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        total: inM.length,
        high_critical: inM.filter((c) => ['High', 'Critical'].includes(c.risk_level)).length,
        escalated: inM.filter((c) => c.escalated).length
      });
    }

    return {
      scope: isManager(u) ? 'all' : 'state',
      userState: u.state,
      totalCases: cs.length,
      hotspots: {
        topState: byState[0] || null,
        topBranch: byBranch[0] || null,
        topDsa: byDsa[0] || null,
        topFraud: byFraud[0] || null
      },
      monthlyTrend,
      byState,
      byBranch: byBranch.slice(0, 15),
      byDsa: byDsa.slice(0, 15),
      byFraud,
      byProduct
    };
  });

  // investigations
  on('GET', '/investigations', (req) => {
    const q = req.query;
    const rows = sortRows(filterCases(req.user, q).map(decorate), q.sort, q.dir);
    if (q.format === 'xlsx') {
      audit(req.user, 'EXPORT', 'investigation', null, `Exported ${rows.length} cases`);
      return csv(`RCU_Cases_${S.todayISO()}.csv`, [
        { key: 'case_no', label: 'Case No' }, { label: 'Type', get: (r) => TYPE_SHORT(r.inv_type) }, { key: 'subject_name', label: 'Customer / Subject' }, { key: 'lan', label: 'LAN / App No' },
        { key: 'branch', label: 'Branch' }, { key: 'state', label: 'State' }, { key: 'dsa_vendor', label: 'DSA / Vendor' }, { key: 'product', label: 'Product' }, { key: 'loan_amount', label: 'Loan Amount' },
        { key: 'fraud_type', label: 'Fraud Type' }, { key: 'risk_level', label: 'Risk' }, { key: 'sla_status', label: 'SLA Status' }, { key: 'detection_date', label: 'Detected On' }, { key: 'exposure_amount', label: 'Exposure' },
        { key: 'loss_amount', label: 'Loss' }, { key: 'status', label: 'Status' }, { label: 'Escalated', get: (r) => (r.escalated ? 'Yes' : 'No') }, { key: 'assigned_name', label: 'Assigned To' },
        { key: 'created_name', label: 'Created By' }, { label: 'Created On', get: (r) => r.created_at.slice(0, 10) }, { label: 'Closed On', get: (r) => (r.closed_at || '').slice(0, 10) },
        { key: 'age_days', label: 'Age (Days)' }], rows, 'AegisRCU - Investigation Case Register');
    }
    const all = filterCases(req.user, q, true);
    return { ...page(rows, q), summary: { n: all.length, open: all.filter((c) => c.status === 'Open').length, review: all.filter((c) => c.status === 'Under Review').length,
      closed: all.filter((c) => c.status === 'Closed').length, high_risk: all.filter((c) => ['High', 'Critical'].includes(c.risk_level) && c.status !== 'Closed').length } };
  });
  on('POST', '/investigations', (req) => {
    const { type, values, assignedTo } = req.body;
    const schema = S.INVESTIGATION_TYPES[type]; if (!schema) throw bad('Unknown investigation type');
    const { clean, core } = validateValues(schema, values, 'save');
    const u = req.user;
    let assignee = u.role === 'EXECUTIVE' ? u.id : (assignedTo ? Number(assignedTo) : u.id);
    if (!userById(assignee)) throw bad('Selected investigator is not an active RCU user');
    const key = `RCU-${type}-${new Date().getFullYear()}`;
    db.counters[key] = (db.counters[key] || 0) + 1;
    const c = { id: nextId('case'), case_no: `${key}-${String(db.counters[key]).padStart(4, '0')}`, inv_type: type, assigned_to: assignee, escalated: false, status: 'Open',
      closed_at: null, closed_by: null, closure_remarks: null, is_deleted: false, created_by: u.id, created_at: nowISO(), updated_by: u.id, updated_at: nowISO() };
    applyCore(c, core, clean);
    db.cases.push(c);
    audit(u, 'CREATE', 'investigation', c.id, `Created ${schema.short} case ${c.case_no} (${c.subject_name})`);
    notify(managerIds().filter((m) => m !== u.id), { kind: 'NEW_CASE', title: `New case ${c.case_no}`, message: `${schema.short} case for ${c.subject_name} (${c.branch || '-'}) created by ${u.name}`, link: link(c.id) });
    if (assignee !== u.id) {
      notify([assignee], { kind: 'ASSIGNED', title: `Investigation assigned: ${c.case_no}`, message: `${u.name} assigned you ${c.subject_name}`, link: link(c.id) });
      const assigneeUser = userById(assignee);
      const isCross = assigneeUser && assigneeUser.role === 'EXECUTIVE' && c.state && assigneeUser.state !== c.state;
      if (db.sla_config.autoEmails) sendCaseEmail(u, c, isCross ? 'CROSS_STATE_ASSIGNED' : 'CASE_ASSIGNED', isCross ? `Cross-state assignment to ${assigneeUser.name} (${assigneeUser.state}).` : '');
    }
    if (['High', 'Critical'].includes(c.risk_level)) {
      notify(managerIds(), { kind: 'HIGH_RISK', title: `High risk alert: ${c.case_no}`, message: `${c.risk_level} risk ${c.fraud_type || ''} case at ${c.branch || '-'}`, link: link(c.id) });
      if (db.sla_config.autoEmails) sendCaseEmail(u, c, 'HIGH_RISK_CREATED', `New ${c.risk_level} risk case logged at ${c.branch || '-'}, ${c.state || '-'}.`);
    }
    return { id: c.id, caseNo: c.case_no };
  });
  on('GET', '/investigations/:id', (req) => {
    const c = decorate(getCase(req.user, Number(req.params.id)));
    c.details = { ...c.details };
    if (c.inv_type === 'WB' && !isManager(req.user) && c.details.reporter_name) c.details.reporter_name = '[Restricted]';
    const evidence = db.evidence.filter((e) => e.investigation_id === c.id && e.status === 'Active').map((e) => ({ ...e, data: undefined, uploaded_by: nameOf(e.created_by) }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { case: c, evidence, permissions: permissions(req.user, c) };
  });
  on('GET', '/investigations/:id/timeline', (req) => {
    const c = getCase(req.user, Number(req.params.id));
    return { rows: db.audit.filter((a) => (a.entity === 'investigation' || a.entity === 'email') && a.entity_id === String(c.id)).slice().reverse() };
  });
  on('PUT', '/investigations/:id', (req) => {
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canEdit) throw forbidden(c.status === 'Closed' ? 'Closed cases cannot be edited. Ask a Central RCU Reviewer or Admin to reopen it.' : 'You cannot edit this case in its current status');
    if (req.body.updatedAt && req.body.updatedAt !== c.updated_at) throw new HttpErr(409, 'This case was changed after you opened it. Reload the page.');
    const values = { ...req.body.values };
    if (values.reporter_name === '[Restricted]') values.reporter_name = c.details.reporter_name;
    const { clean, core } = validateValues(S.INVESTIGATION_TYPES[c.inv_type], values, 'save');
    const changes = {};
    new Set([...Object.keys(c.details), ...Object.keys(clean)]).forEach((k) => { if (JSON.stringify(c.details[k]) !== JSON.stringify(clean[k])) changes[k] = { from: c.details[k] ?? null, to: clean[k] ?? null }; });
    if (!Object.keys(changes).length) return { ok: true };
    const wasHigh = ['High', 'Critical'].includes(c.risk_level);
    applyCore(c, core, clean);
    Object.assign(c, { updated_by: req.user.id, updated_at: nowISO() });
    audit(req.user, 'UPDATE', 'investigation', c.id, `Updated ${Object.keys(changes).length} field(s) on ${c.case_no}`, { changes });
    if (!wasHigh && ['High', 'Critical'].includes(c.risk_level)) {
      notify(managerIds(), { kind: 'HIGH_RISK', title: `High risk alert: ${c.case_no}`, message: `Risk raised to ${c.risk_level} by ${req.user.name}`, link: link(c.id) });
      if (db.sla_config.autoEmails) sendCaseEmail(req.user, c, 'HIGH_RISK_CREATED', `Risk level escalated to ${c.risk_level} by ${req.user.name}.`);
    }
    return { ok: true };
  });
  const reason = (v, msg) => { const s = String(v || '').trim(); if (s.length < 5) throw bad(msg); return s; };
  const touch = (c, u) => Object.assign(c, { updated_by: u.id, updated_at: nowISO() });
  on('POST', '/investigations/:id/submit', (req) => {
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canSubmit) throw forbidden('Only open cases can be submitted for review');
    closeStageCheck(c);
    c.status = 'Under Review'; touch(c, req.user);
    audit(req.user, 'SUBMIT_FOR_REVIEW', 'investigation', c.id, `${c.case_no} submitted for Central RCU Reviewer review`);
    notify(managerIds().filter((m) => m !== req.user.id), { kind: 'REVIEW', title: `Ready for review: ${c.case_no}`, message: `${req.user.name} submitted ${c.subject_name} for closure review`, link: link(c.id) });
    return { ok: true };
  });
  on('POST', '/investigations/:id/send-back', (req) => {
    const remarks = reason(req.body.remarks, 'Please give a reason for sending the case back');
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canSendBack) throw forbidden('Only Central RCU Reviewers or Admins can send back cases under review');
    c.status = 'Open'; touch(c, req.user);
    audit(req.user, 'SENT_BACK', 'investigation', c.id, `${c.case_no} sent back: ${remarks}`, { remarks });
    notify([c.assigned_to, c.created_by].filter((x) => x !== req.user.id), { kind: 'SENT_BACK', title: `Sent back: ${c.case_no}`, message: `${req.user.name}: ${remarks}`, link: link(c.id) });
    if (db.sla_config.autoEmails) sendCaseEmail(req.user, c, 'SENT_BACK', remarks);
    return { ok: true };
  });
  on('POST', '/investigations/:id/close', (req) => {
    const remarks = reason(req.body.remarks, 'Closure remarks are required');
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canClose) throw forbidden('Only Central RCU Reviewers or Admins can close cases');
    closeStageCheck(c);
    Object.assign(c, { status: 'Closed', closed_at: nowISO(), closed_by: req.user.id, closure_remarks: remarks }); touch(c, req.user);
    audit(req.user, 'CLOSE', 'investigation', c.id, `${c.case_no} closed`, { remarks });
    notify([c.assigned_to, c.created_by].filter((x) => x !== req.user.id), { kind: 'CLOSED', title: `Investigation closed: ${c.case_no}`, message: `${req.user.name} closed ${c.subject_name}`, link: link(c.id) });
    if (db.sla_config.autoEmails) sendCaseEmail(req.user, c, 'CASE_CLOSED', remarks);
    return { ok: true };
  });
  on('POST', '/investigations/:id/reopen', (req) => {
    const r = reason(req.body.reason, 'Please give a reason for reopening');
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canReopen) throw forbidden('Only Central RCU Reviewers or Admins can reopen closed cases');
    Object.assign(c, { status: 'Open', closed_at: null, closed_by: null }); touch(c, req.user);
    audit(req.user, 'REOPEN', 'investigation', c.id, `${c.case_no} reopened: ${r}`, { reason: r });
    notify([c.assigned_to].filter((x) => x !== req.user.id), { kind: 'REOPENED', title: `Case reopened: ${c.case_no}`, message: `${req.user.name}: ${r}`, link: link(c.id) });
    return { ok: true };
  });
  on('POST', '/investigations/:id/assign', (req) => {
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canAssign) throw forbidden('Only Central RCU Reviewers or Admins can assign investigators');
    const to = userById(Number(req.body.userId));
    if (!to || to.status !== 'Active' || to.role === 'ADMIN') throw bad('Selected investigator is not an active RCU user');
    if (to.id === c.assigned_to) return { ok: true };
    const from = nameOf(c.assigned_to);
    c.assigned_to = to.id; touch(c, req.user);
    const isCross = to.role === 'EXECUTIVE' && c.state && to.state !== c.state;
    audit(req.user, 'ASSIGN', 'investigation', c.id, `${c.case_no} assigned to ${to.name}${isCross ? ` (Cross-State: ${c.state} → ${to.state})` : ''}`, { from, to: to.name, crossState: isCross });
    notify([to.id].filter((x) => x !== req.user.id), { kind: isCross ? 'CROSS_STATE_ASSIGN' : 'ASSIGNED', title: `${isCross ? 'Cross-state case' : 'Investigation'} assigned: ${c.case_no}`, message: `${req.user.name} assigned you ${c.subject_name} (${c.state || '-'})`, link: link(c.id) });
    if (db.sla_config.autoEmails) sendCaseEmail(req.user, c, isCross ? 'CROSS_STATE_ASSIGNED' : 'CASE_ASSIGNED', isCross ? `Cross-state assignment by ${req.user.name} (${c.state} case assigned to ${to.name} in ${to.state}).` : `Assigned by ${req.user.name}.`);
    return { ok: true, crossState: isCross };
  });
  on('POST', '/investigations/:id/escalate', (req) => {
    const r = reason(req.body.reason, 'Please give a reason for escalation');
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canEscalate) throw forbidden('This case cannot be escalated');
    c.escalated = true; touch(c, req.user);
    audit(req.user, 'ESCALATE', 'investigation', c.id, `${c.case_no} escalated: ${r}`, { reason: r });
    notify([...managerIds(), c.assigned_to].filter((m) => m && m !== req.user.id), { kind: 'HIGH_RISK', title: `Escalation: ${c.case_no}`, message: `${req.user.name}: ${r}`, link: link(c.id) });
    const em = sendCaseEmail(req.user, c, 'ESCALATION', r);
    return { ok: true, emailSentTo: em.to.map((x) => x.email), emailCc: em.cc.map((x) => x.email) };
  });
  on('DELETE', '/investigations/:id', (req) => {
    if (req.user.role !== 'ADMIN') throw forbidden('Only admins can delete cases');
    const r = reason(req.body.reason, 'Please give a reason for deleting');
    const c = getCase(req.user, Number(req.params.id));
    c.is_deleted = true; touch(c, req.user);
    audit(req.user, 'DELETE', 'investigation', c.id, `${c.case_no} deleted: ${r}`, { reason: r });
    return { ok: true };
  });

  // evidence
  const ALLOWED_EXT = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.webp', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.msg', '.eml', '.mp3', '.wav', '.m4a', '.mp4', '.mov', '.zip', '.ppt', '.pptx'];
  on('POST', '/investigations/:id/evidence', async (req) => {
    const c = getCase(req.user, Number(req.params.id));
    if (!permissions(req.user, c).canUploadEvidence) throw forbidden('Evidence cannot be added to this case');
    const fd = req.body;
    const file = fd.get('file'); const docName = String(fd.get('docName') || '').trim(); const category = String(fd.get('category') || '');
    if (!file || !file.name) throw bad('Please choose a file');
    const ext = (file.name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) throw bad(`File type not allowed. Allowed: ${ALLOWED_EXT.join(' ')}`);
    if (!docName || !S.EVIDENCE_CATEGORIES.includes(category)) throw bad('Document name and a valid category are required');
    let data = null;
    if (file.size <= 2 * 1024 * 1024) data = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(file); });
    const e = { id: nextId('evidence'), investigation_id: c.id, doc_name: docName, category, original_name: file.name, mime_type: file.type, size_bytes: file.size, data,
      status: 'Active', created_by: req.user.id, created_at: nowISO() };
    db.evidence.push(e);
    audit(req.user, 'EVIDENCE_UPLOAD', 'investigation', c.id, `Evidence "${docName}" (${category}) uploaded to ${c.case_no}`, { file: file.name });
    return { id: e.id };
  });
  on('GET', '/investigations/:id/evidence/:eid/download', (req) => {
    const c = getCase(req.user, Number(req.params.id));
    const e = db.evidence.find((x) => x.id === Number(req.params.eid) && x.investigation_id === c.id && x.status === 'Active');
    if (!e) throw notFound('Document not found');
    audit(req.user, 'EVIDENCE_DOWNLOAD', 'investigation', c.id, `Downloaded "${e.doc_name}" from ${c.case_no}`);
    if (!e.data) throw notFound('In the demo only files up to 2 MB are kept in the browser. This file was too large to store.');
    const [meta, b64] = e.data.split(',');
    const bin = atob(b64); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { __file: true, name: e.original_name, blob: new Blob([arr], { type: meta.slice(5).split(';')[0] }) };
  });
  on('DELETE', '/investigations/:id/evidence/:eid', (req) => {
    const c = getCase(req.user, Number(req.params.id));
    const e = db.evidence.find((x) => x.id === Number(req.params.eid) && x.investigation_id === c.id && x.status === 'Active');
    if (!e) throw notFound('Document not found');
    if (c.status === 'Closed') throw forbidden('Evidence on closed cases cannot be removed');
    if (!(isManager(req.user) || e.created_by === req.user.id)) throw forbidden('Only the uploader or a Central RCU Reviewer can remove evidence');
    e.status = 'Deleted';
    audit(req.user, 'EVIDENCE_REMOVED', 'investigation', c.id, `Evidence "${e.doc_name}" removed from ${c.case_no}`);
    return { ok: true };
  });

  // activities
  function actValidate(type, values, status) {
    if (!S.ACTIVITY_STATUSES.includes(status)) throw bad('Invalid status');
    const schema = S.ACTIVITY_TYPES[type]; if (!schema) throw bad('Unknown activity type');
    const r = validateValues(schema, values, status === 'Completed' || status === 'Closed' ? 'close' : 'save');
    if (!r.core.title) r.core.title = `${schema.label} - ${r.core.branch || 'General'}`;
    return r;
  }
  const actPerms = (u, a) => ({ canEdit: isManager(u) || ((a.created_by === u.id || a.owner_id === u.id) && a.status !== 'Closed'), canDelete: isManager(u) });
  const getAct = (id) => { const a = db.activities.find((x) => x.id === id && !x.is_deleted); if (!a) throw notFound('Activity not found'); return a; };
  on('GET', '/activities/summary', () => {
    const out = {};
    Object.keys(S.ACTIVITY_TYPES).forEach((t) => { out[t] = { total: 0, overdue: 0 }; S.ACTIVITY_STATUSES.forEach((s) => { out[t][s] = 0; }); });
    db.activities.filter((a) => !a.is_deleted).forEach((a) => { out[a.activity_type][a.status]++; out[a.activity_type].total++; if (isOverdue(a)) out[a.activity_type].overdue++; });
    return out;
  });
  on('GET', '/activities', (req) => {
    const q = req.query; const term = (q.q || '').toLowerCase();
    const rows = db.activities.filter((a) => !a.is_deleted && (!q.type || a.activity_type === q.type) && (!q.status || a.status === q.status) && (!q.branch || a.branch === q.branch)
      && (!q.from || a.activity_date >= q.from) && (!q.to || a.activity_date <= q.to) && (q.overdue !== 'true' || isOverdue(a))
      && (!term || [a.activity_no, a.title, a.branch].join(' ').toLowerCase().includes(term)))
      .map((a) => ({ ...a, owner_name: nameOf(a.owner_id), overdue: !!isOverdue(a) }))
      .sort((a, b) => String(b.activity_date).localeCompare(String(a.activity_date)) || b.id - a.id);
    if (q.format === 'xlsx') {
      const t = S.ACTIVITY_TYPES[q.type];
      const extra = t ? S.allFields(t).filter((f) => !f.col && f.type !== 'state').map((f) => ({ label: f.label, get: (r) => r.details[f.k] })) : [];
      audit(req.user, 'EXPORT', 'activity', null, `Exported ${rows.length} activities`);
      return csv(`RCU_${t ? t.label.replace(/\s/g, '_') : 'Activities'}_${S.todayISO()}.csv`, [{ key: 'activity_no', label: 'Activity No' }, { label: 'Type', get: (r) => S.ACTIVITY_TYPES[r.activity_type].label },
        { key: 'title', label: 'Title' }, { key: 'branch', label: 'Branch' }, { key: 'state', label: 'State' }, { key: 'activity_date', label: 'Date' }, { key: 'due_date', label: 'Due Date' },
        { key: 'status', label: 'Status' }, { key: 'owner_name', label: 'Owner' }, ...extra], rows, `AegisRCU - ${t ? t.label : 'All'} Activities`);
    }
    return page(rows, q);
  });
  on('GET', '/activities/:id', (req) => {
    const a = getAct(Number(req.params.id));
    return { activity: { ...a, owner_name: nameOf(a.owner_id), created_name: nameOf(a.created_by), updated_name: nameOf(a.updated_by) }, permissions: actPerms(req.user, a),
      timeline: db.audit.filter((x) => x.entity === 'activity' && x.entity_id === String(a.id)).slice().reverse() };
  });
  on('POST', '/activities', (req) => {
    const { type, values, status = 'Planned' } = req.body;
    const { clean, core } = actValidate(type, values, status);
    const key = `ACT-${type}-${new Date().getFullYear()}`;
    db.counters[key] = (db.counters[key] || 0) + 1;
    const a = { id: nextId('act'), activity_no: `${key}-${String(db.counters[key]).padStart(4, '0')}`, activity_type: type, title: core.title, branch: core.branch || null, state: core.state || null,
      activity_date: core.activity_date || null, due_date: core.due_date || null, owner_id: req.user.id, details: clean, status, is_deleted: false,
      created_by: req.user.id, created_at: nowISO(), updated_by: req.user.id, updated_at: nowISO() };
    db.activities.push(a);
    audit(req.user, 'CREATE', 'activity', a.id, `Created ${S.ACTIVITY_TYPES[type].label} ${a.activity_no}: ${a.title}`);
    return { id: a.id, activityNo: a.activity_no };
  });
  on('PUT', '/activities/:id', (req) => {
    const a = getAct(Number(req.params.id));
    if (!actPerms(req.user, a).canEdit) throw forbidden('You cannot edit this activity');
    const status = req.body.status || a.status;
    const { clean, core } = actValidate(a.activity_type, req.body.values, status);
    const old = a.status;
    Object.assign(a, { title: core.title, branch: core.branch || null, state: core.state || null, activity_date: core.activity_date || null, due_date: core.due_date || null,
      details: clean, status, updated_by: req.user.id, updated_at: nowISO() });
    audit(req.user, status !== old ? 'STATUS_CHANGE' : 'UPDATE', 'activity', a.id, `Updated ${a.activity_no}${status !== old ? ` (${old} → ${status})` : ''}`);
    return { ok: true };
  });
  on('DELETE', '/activities/:id', (req) => {
    const a = getAct(Number(req.params.id));
    if (!isManager(req.user)) throw forbidden('Only Central RCU Reviewers or Admins can delete activities');
    a.is_deleted = true;
    audit(req.user, 'DELETE', 'activity', a.id, `Deleted ${a.activity_no}`);
    return { ok: true };
  });

  // emails & SLA
  on('GET', '/emails', (req) => {
    const q = req.query; const u = req.user;
    const term = (q.q || '').toLowerCase();
    const rows = db.email_logs.filter((e) => {
      if (!isManager(u)) {
        const c = db.cases.find((x) => x.id === e.case_id);
        const involved = e.to.some((x) => x.email === u.email) || e.cc.some((x) => x.email === u.email);
        if (!involved && (!c || !visible(u, c))) return false;
      }
      if (q.trigger && e.trigger_type !== q.trigger) return false;
      if (q.from && e.created_at.slice(0, 10) < q.from) return false;
      if (q.to && e.created_at.slice(0, 10) > q.to) return false;
      if (term && ![e.case_no, e.subject, e.body, e.to.map((x) => x.email).join(' '), e.cc.map((x) => x.email).join(' ')].join(' ').toLowerCase().includes(term)) return false;
      return true;
    }).slice().reverse();

    if (q.format === 'xlsx') {
      audit(u, 'EXPORT', 'email', null, `Exported ${rows.length} email log entries`);
      return csv(`RCU_Email_Log_${S.todayISO()}.csv`, [
        { key: 'id', label: 'ID' }, { label: 'Sent At', get: (r) => new Date(r.created_at).toLocaleString('en-IN') },
        { key: 'trigger_type', label: 'Trigger' }, { key: 'case_no', label: 'Case No' },
        { label: 'To', get: (r) => r.to.map((x) => x.email).join('; ') },
        { label: 'CC', get: (r) => r.cc.map((x) => `${x.name} <${x.email}>`).join('; ') },
        { key: 'subject', label: 'Subject' }, { key: 'triggered_by', label: 'Triggered By' }
      ], rows, 'AegisRCU - Email & Escalation Dispatch Log');
    }

    const allVis = isManager(u) ? db.email_logs : db.email_logs.filter((e) => e.to.some((x) => x.email === u.email) || e.cc.some((x) => x.email === u.email));
    return {
      ...page(rows, { ...q, pageSize: q.pageSize || 15 }),
      summary: {
        total: allVis.length,
        escalations: allVis.filter((e) => e.trigger_type === 'ESCALATION').length,
        sla: allVis.filter((e) => e.trigger_type === 'SLA_BREACHED' || e.trigger_type === 'SLA_APPROACHING').length,
        high_risk: allVis.filter((e) => e.trigger_type === 'HIGH_RISK_CREATED').length
      }
    };
  });

  on('POST', '/emails/sla-check', (req) => {
    mgrOnly(req.user);
    const today = S.todayISO();
    let breached = 0, approaching = 0;
    db.cases.filter((c) => !c.is_deleted && c.status !== 'Closed').forEach((c) => {
      const s = slaInfo(c);
      if (s.sla_status === 'Breached') {
        const dup = db.email_logs.some((e) => e.case_id === c.id && e.trigger_type === 'SLA_BREACHED' && e.created_at.slice(0, 10) === today);
        if (!dup) {
          sendCaseEmail(req.user, c, 'SLA_BREACHED', `Case has exceeded its ${s.sla_days}-day SLA for ${c.risk_level} risk (${ageDays(c.created_at)} days open). Immediate closure action required.`);
          breached++;
        }
      } else if (s.sla_status === 'Approaching') {
        const dup = db.email_logs.some((e) => e.case_id === c.id && e.trigger_type === 'SLA_APPROACHING' && e.created_at.slice(0, 10) === today);
        if (!dup) {
          sendCaseEmail(req.user, c, 'SLA_APPROACHING', `Case has reached ${s.sla_pct}% of its ${s.sla_days}-day SLA (${ageDays(c.created_at)} days open). Please prioritize.`);
          approaching++;
        }
      }
    });
    audit(req.user, 'SLA_CHECK', 'email', null, `Ran SLA check: ${breached} breached, ${approaching} approaching alerts sent`);
    return { breached, approaching, totalSent: breached + approaching };
  });

  on('GET', '/sla-config', (req) => { adminOnly(req.user); return db.sla_config; });
  on('PUT', '/sla-config', (req) => {
    adminOnly(req.user);
    const b = req.body;
    ['Critical', 'High', 'Medium', 'Low'].forEach((k) => {
      const v = Number(b[k]);
      if (!isFinite(v) || v < 1 || v > 365) throw bad(`${k} SLA days must be between 1 and 365`);
      db.sla_config[k] = v;
    });
    db.sla_config.warnPct = Math.min(99, Math.max(50, Number(b.warnPct || 80)));
    db.sla_config.autoEmails = Boolean(b.autoEmails);
    audit(req.user, 'SLA_CONFIG_UPDATE', 'user', null, `Updated SLA thresholds: Critical ${db.sla_config.Critical}d, High ${db.sla_config.High}d, Medium ${db.sla_config.Medium}d, Low ${db.sla_config.Low}d`);
    return db.sla_config;
  });

  // reports
  on('GET', '/reports', (req) => { mgrOnly(req.user); return Object.entries(REPORTS).map(([key, r]) => ({ key, title: r.title, desc: r.desc })); });
  on('GET', '/reports/:key', (req) => {
    mgrOnly(req.user);
    const r = REPORTS[req.params.key]; if (!r) throw bad('Unknown report');
    const q = req.query;
    let rows;
    if (r.activity) rows = r.run(db.activities.filter((a) => !a.is_deleted && (!q.from || a.activity_date >= q.from) && (!q.to || a.activity_date <= q.to)));
    else {
      const cs = db.cases.filter((c) => !c.is_deleted && (!q.type || c.inv_type === q.type));
      rows = r.run(r.monthly ? cs : cs.filter((c) => (!q.from || c.created_at.slice(0, 10) >= q.from) && (!q.to || c.created_at.slice(0, 10) <= q.to)), q);
    }
    const period = `${q.from || 'Beginning'} to ${q.to || 'Today'}${q.type ? ' | ' + TYPE_SHORT(q.type) : ''}`;
    if (q.format === 'xlsx') {
      audit(req.user, 'REPORT_EXPORT', 'report', req.params.key, `Exported ${r.title} (${period})`);
      return csv(`RCU_${r.title.replace(/[^\w]+/g, '_')}_${S.todayISO()}.csv`, r.columns, rows, `AegisRCU - ${r.title} | Period: ${period}`);
    }
    return { title: r.title, desc: r.desc, period, columns: r.columns, rows };
  });

  // users
  on('GET', '/users/lookup', () => db.users.filter((u) => u.status === 'Active' && u.role !== 'ADMIN').map((u) => ({ id: u.id, name: u.name, emp_id: u.emp_id, role: u.role, state: u.state, branch: u.branch })).sort((a, b) => a.name.localeCompare(b.name)));
  on('GET', '/users', (req) => {
    adminOnly(req.user);
    const rows = db.users.map((u) => {
      const l1 = getL1Info(u);
      return { ...u, reporting_manager_name: l1 ? l1.name : null, reporting_manager_email: l1 ? l1.email : null, locked: false };
    });
    if (req.query.format === 'xlsx') return csv(`RCU_Users_${S.todayISO()}.csv`, [
      { key: 'emp_id', label: 'Emp ID' }, { key: 'name', label: 'Name' }, { key: 'email', label: 'Email' },
      { label: 'Role', get: (r) => S.ROLES[r.role] }, { key: 'designation', label: 'Designation' }, { key: 'branch', label: 'Branch' }, { key: 'state', label: 'State' },
      { key: 'reporting_manager_name', label: 'L1 Reporting Manager' }, { key: 'reporting_manager_email', label: 'L1 Manager Email' },
      { key: 'status', label: 'Status' }
    ], rows, 'AegisRCU - Users');
    return rows;
  });
  const tempPw = () => 'Rcu@' + Math.random().toString(36).slice(2, 8) + Math.floor(10 + Math.random() * 89);
  function userValues(b, isNew) {
    const errors = {};
    const v = {
      empId: String(b.empId || '').trim(), name: String(b.name || '').trim(), email: String(b.email || '').trim().toLowerCase(), role: b.role,
      designation: b.designation || null, branch: b.branch || null, status: b.status || 'Active',
      reportingManagerId: b.reportingManagerId ? Number(b.reportingManagerId) : null,
      reportingManagerName: String(b.reportingManagerName || '').trim() || null,
      reportingManagerEmail: String(b.reportingManagerEmail || '').trim().toLowerCase() || null
    };
    if (isNew && !/^[A-Za-z0-9_-]{2,30}$/.test(v.empId)) errors.empId = 'Employee ID: 2-30 letters / numbers';
    if (v.name.length < 2) errors.name = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.email = 'Valid email is required';
    if (!S.ROLES[v.role]) errors.role = 'Select a role';
    if (!v.reportingManagerId && v.reportingManagerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.reportingManagerEmail)) errors.reportingManagerEmail = 'Valid L1 manager email required';
    if (Object.keys(errors).length) throw bad('Please correct the highlighted fields', { errors });
    return v;
  }
  on('POST', '/users', (req) => {
    adminOnly(req.user);
    const v = userValues(req.body, true);
    if (db.users.some((u) => u.emp_id.toLowerCase() === v.empId.toLowerCase() || u.email === v.email)) throw new HttpErr(409, 'A user with this Employee ID or email already exists');
    const b = db.branches.find((x) => x.name === v.branch);
    const l1 = v.reportingManagerId ? userById(v.reportingManagerId) : null;
    const u = {
      id: nextId('user'), emp_id: v.empId, name: v.name, email: v.email, role: v.role, designation: v.designation, branch: v.branch, state: b ? b.state : null,
      reporting_manager_id: l1 ? l1.id : null, reporting_manager_name: l1 ? l1.name : v.reportingManagerName, reporting_manager_email: l1 ? l1.email : v.reportingManagerEmail,
      status: v.status, must_change_password: true, last_login_at: null, created_at: nowISO(), updated_at: nowISO()
    };
    db.users.push(u);
    audit(req.user, 'USER_CREATE', 'user', u.id, `Created user ${u.emp_id} (${u.name}) as ${S.ROLES[u.role]}`);
    return { id: u.id, tempPassword: tempPw() };
  });
  on('PUT', '/users/:id', (req) => {
    adminOnly(req.user);
    const u = userById(Number(req.params.id)); if (!u) throw notFound('User not found');
    const v = userValues(req.body, false);
    if (u.id === req.user.id && (v.role !== 'ADMIN' || v.status !== 'Active')) throw bad('You cannot remove your own admin access');
    const b = db.branches.find((x) => x.name === v.branch);
    const l1 = v.reportingManagerId && v.reportingManagerId !== u.id ? userById(v.reportingManagerId) : null;
    Object.assign(u, {
      name: v.name, email: v.email, role: v.role, designation: v.designation, branch: v.branch, state: b ? b.state : null,
      reporting_manager_id: l1 ? l1.id : null, reporting_manager_name: l1 ? l1.name : v.reportingManagerName, reporting_manager_email: l1 ? l1.email : v.reportingManagerEmail,
      status: v.status, updated_at: nowISO()
    });
    if (v.status === 'Inactive') db.sessions.filter((s) => s.user_id === u.id && s.status === 'Active').forEach((s) => Object.assign(s, { status: 'Ended', logout_at: nowISO(), end_reason: 'deactivated' }));
    audit(req.user, 'USER_UPDATE', 'user', u.id, `Updated user ${u.emp_id} (L1: ${u.reporting_manager_name || 'None'})`);
    return { ok: true };
  });
  on('POST', '/users/:id/reset-password', (req) => {
    adminOnly(req.user);
    const u = userById(Number(req.params.id)); if (!u) throw notFound('User not found');
    audit(req.user, 'PASSWORD_RESET', 'user', u.id, `Reset password for ${u.emp_id}`);
    return { tempPassword: tempPw() };
  });

  // notifications
  on('GET', '/notifications', (req) => {
    const mine = db.notifications.filter((n) => n.user_id === req.user.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { rows: mine.slice(0, Number(req.query.limit) || 20), unread: mine.filter((n) => !n.is_read).length };
  });
  on('POST', '/notifications/read-all', (req) => { db.notifications.forEach((n) => { if (n.user_id === req.user.id) n.is_read = true; }); return { ok: true }; });
  on('POST', '/notifications/:id/read', (req) => { const n = db.notifications.find((x) => x.id === Number(req.params.id) && x.user_id === req.user.id); if (n) n.is_read = true; return { ok: true }; });

  // audit
  on('GET', '/audit', (req) => {
    mgrOnly(req.user);
    const q = req.query; const term = (q.q || '').toLowerCase();
    const rows = db.audit.filter((a) => (!q.entity || a.entity === q.entity) && (!q.action || a.action === q.action) && (!q.userId || a.user_id === Number(q.userId))
      && (!q.from || a.created_at.slice(0, 10) >= q.from) && (!q.to || a.created_at.slice(0, 10) <= q.to)
      && (!term || `${a.summary} ${a.user_name}`.toLowerCase().includes(term))).slice().reverse();
    if (q.format === 'xlsx') return csv(`RCU_Audit_Log_${S.todayISO()}.csv`, [{ key: 'id', label: 'ID' }, { label: 'Date & Time', get: (r) => new Date(r.created_at).toLocaleString('en-IN') },
      { key: 'user_name', label: 'User' }, { key: 'action', label: 'Action' }, { key: 'entity', label: 'Entity' }, { key: 'entity_id', label: 'Entity ID' }, { key: 'summary', label: 'Summary' }], rows, 'AegisRCU - Audit Log');
    return page(rows, { ...q, pageSize: q.pageSize || 30 });
  });
  on('GET', '/audit/actions', (req) => { mgrOnly(req.user); return [...new Set(db.audit.map((a) => a.action))].sort(); });
  on('GET', '/audit/sessions', (req) => { adminOnly(req.user); return db.sessions.slice().reverse().slice(0, 200).map((s) => ({ ...s, name: nameOf(s.user_id), emp_id: (userById(s.user_id) || {}).emp_id })); });
  on('POST', '/audit/sessions/:id/end', (req) => {
    adminOnly(req.user);
    const s = db.sessions.find((x) => x.id === req.params.id);
    if (s && s.status === 'Active') Object.assign(s, { status: 'Ended', logout_at: nowISO(), end_reason: 'ended_by_admin' });
    audit(req.user, 'SESSION_END', 'auth', req.params.id, 'Admin ended a session');
    return { ok: true };
  });

  async function handle(method, path, body) {
    const url = new URL(path, 'http://demo');
    const route = routes.find((r) => r.method === method && r.re.test(url.pathname));
    try {
      if (!route) throw new HttpErr(404, 'API route not found');
      const req = { method, params: url.pathname.match(route.re).groups || {}, query: Object.fromEntries(url.searchParams), body: body || {} };
      if (!(method === 'POST' && url.pathname === '/auth/login')) {
        req.user = currentUser();
        req.user._session.last_seen_at = nowISO();
      }
      const out = await route.fn(req);
      persist();
      return { status: 200, body: out };
    } catch (e) {
      persist();
      if (e instanceof HttpErr) return { status: e.status, body: { error: e.message, ...(e.extra || {}) } };
      console.error(e);
      return { status: 500, body: { error: 'Demo error: ' + e.message } };
    }
  }

  function reset() { try { localStorage.removeItem(DB_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }
  window.RCU_MOCK = { handle, reset, users: () => db.users.map((u) => ({ emp_id: u.emp_id, name: u.name, role: u.role, designation: u.designation, state: u.state })) };
})();
