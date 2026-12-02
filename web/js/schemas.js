(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RCU_SCHEMAS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ROLES = { EXECUTIVE: 'RCU User', MANAGER: 'Central RCU Reviewer', ADMIN: 'Admin' };

  const CASE_STATUSES = ['Open', 'Under Review', 'Closed'];
  const RISK_LEVELS = ['Low', 'Medium', 'High', 'Critical'];
  const SLA_DEFAULTS = { Critical: 7, High: 15, Medium: 30, Low: 45 };
  const FRAUD_TYPES = ['Identity Fraud', 'Income Fraud', 'Document Fraud', 'Property Fraud', 'Internal Fraud',
    'Collusion', 'Multiple Funding', 'Employee Misconduct', 'Others'];
  const PRODUCTS = ['MSE', 'MT LAP', 'Gold Loan', 'Home Loan', 'Business Loan', 'Others'];
  const SOURCES = ['Customer', 'Branch', 'Audit', 'Whistleblower', 'Customer Care', 'Internal Monitoring', 'Regulator', 'Others'];
  const EVIDENCE_CATEGORIES = ['KYC Documents', 'Application Form', 'Investigation Report', 'Property Records',
    'Income Documents', 'Internal Approvals', 'Customer Communication', 'Branch Documents', 'Photograph',
    'Audio', 'Video', 'Email Evidence', 'Other'];

  const caseSetup = {
    title: 'Case Details', icon: 'fa-clipboard-list', fields: [
      { k: 'source_of_complaint', label: 'Source Of Complaint', type: 'select', opts: SOURCES, req: true },
      { k: 'source_other', label: 'Specify Source', type: 'text', showIf: { source_of_complaint: 'Others' }, reqIf: { source_of_complaint: 'Others' } },
      { k: 'identified_by', label: 'Identified By', type: 'text', req: true },
      { k: 'detection_date', label: 'Date Of Detection', type: 'date', req: true, noFuture: true, col: 'detection_date' },
      { k: 'fraud_type', label: 'Fraud Classification', type: 'select', opts: FRAUD_TYPES, req: true, col: 'fraud_type' },
      { k: 'risk_level', label: 'Risk Level', type: 'select', opts: RISK_LEVELS, req: true, col: 'risk_level' }
    ]
  };

  const findingsBlock = {
    title: 'Investigation Findings', icon: 'fa-magnifying-glass', fields: [
      { k: 'background', label: 'Background / Complaint Summary', type: 'textarea', req: true, full: true },
      { k: 'modus_operandi', label: 'Modus Operandi', type: 'textarea', full: true },
      { k: 'evidence_reviewed', label: 'Evidence / Documents Reviewed', type: 'textarea', full: true },
      { k: 'findings', label: 'Investigation Findings', type: 'textarea', req: 'close', full: true },
      { k: 'executive_summary', label: 'Executive Summary Of The Case', type: 'textarea', req: 'close', full: true }
    ]
  };

  const rcaBlock = {
    title: 'Root Cause Analysis & Conclusion', icon: 'fa-sitemap', fields: [
      { k: 'rca_root_cause', label: 'Root Cause', type: 'textarea', req: 'close', full: true },
      { k: 'rca_process_gaps', label: 'Process Gaps', type: 'textarea', full: true },
      { k: 'rca_accountability', label: 'Accountability', type: 'textarea', full: true },
      { k: 'person_responsible', label: 'Person(s) Responsible', type: 'text' },
      { k: 'conclusion', label: 'Conclusion', type: 'textarea', req: 'close', full: true },
      { k: 'recommendation', label: 'Recommendations / Corrective Actions', type: 'textarea', req: 'close', full: true }
    ]
  };

  const INVESTIGATION_TYPES = {
    PRE: {
      code: 'PRE', label: 'Pre-Sanction Investigation', short: 'Pre-Sanction', icon: 'fa-file-signature',
      desc: 'Frauds identified before loan sanction / disbursal.',
      sections: [
        caseSetup,
        { title: 'Loan Application Details', icon: 'fa-sack-dollar', fields: [
          { k: 'applicant_name', label: 'Applicant Name', type: 'text', req: true, col: 'subject_name' },
          { k: 'co_applicant_name', label: 'Co-Applicant Name', type: 'text' },
          { k: 'loan_app_no', label: 'Loan Application Number', type: 'text', req: true, col: 'lan' },
          { k: 'product', label: 'Loan Product', type: 'select', opts: PRODUCTS, req: true, col: 'product' },
          { k: 'requested_amount', label: 'Requested Loan Amount (₹)', type: 'number', req: true, min: 0 },
          { k: 'sanctioned_amount', label: 'Sanctioned Loan Amount (₹)', type: 'number', min: 0, col: 'loan_amount' },
          { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
          { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
          { k: 'application_date', label: 'Date Of Application', type: 'date', req: true, noFuture: true },
          { k: 'cheque_handover', label: 'Cheque Handover Done', type: 'yesno', req: true },
          { k: 'credit_status', label: 'Credit Status', type: 'select', opts: ['Pending', 'Approved', 'Rejected'], req: true }
        ] },
        { title: 'Employee & Sourcing Details', icon: 'fa-user-tie', fields: [
          { k: 'sourcing_type', label: 'Sourcing Type', type: 'select', opts: ['Direct', 'Channel', 'DSA', 'Connector'], req: true },
          { k: 'sourcing_person', label: 'Sourcing Person / DSA Name & Code', type: 'text', req: true, col: 'dsa_vendor' },
          { k: 'rm_emp_id', label: 'Relationship Manager Emp ID', type: 'text', req: true },
          { k: 'rm_name', label: 'Relationship Manager Name', type: 'text' },
          { k: 'cm_emp_id', label: 'Credit Manager Emp ID', type: 'text', req: true },
          { k: 'cm_name', label: 'Credit Manager Name', type: 'text' }
        ] },
        { title: 'Investigation Details', icon: 'fa-user-secret', fields: [
          { k: 'investigated_by', label: 'Investigated By', type: 'text', req: true },
          { k: 'inv_start_date', label: 'Investigation Start Date', type: 'date', req: true, noFuture: true },
          { k: 'inv_end_date', label: 'Investigation End Date', type: 'date', req: 'close' },
          { k: 'reason', label: 'Reason For Investigation', type: 'textarea', req: true, full: true }
        ] },
        findingsBlock,
        { title: 'Discussions', icon: 'fa-comments', fields: [
          { k: 'disc_rm_date', label: 'Discussion With RM - Date', type: 'date', noFuture: true },
          { k: 'disc_rm_details', label: 'Discussion With RM - Details', type: 'textarea', full: true },
          { k: 'disc_app_date', label: 'Discussion With Applicant - Date', type: 'date', noFuture: true },
          { k: 'disc_app_details', label: 'Discussion With Applicant - Details', type: 'textarea', full: true },
          { k: 'disc_dsa_date', label: 'Discussion With DSA / Connector - Date', type: 'date', noFuture: true },
          { k: 'disc_dsa_details', label: 'Discussion With DSA / Connector - Details', type: 'textarea', full: true }
        ] },
        rcaBlock,
        { title: 'Financial Exposure', icon: 'fa-indian-rupee-sign', fields: [
          { k: 'exposure_prevented', label: 'Potential Exposure Prevented (₹)', type: 'number', req: 'close', min: 0, col: 'exposure_amount' },
          { k: 'loss_avoided', label: 'Estimated Loss Avoided (₹)', type: 'number', min: 0 }
        ] }
      ]
    },

    POST: {
      code: 'POST', label: 'Post-Sanction Investigation', short: 'Post-Sanction', icon: 'fa-file-invoice-dollar',
      desc: 'Frauds identified after loan sanction / disbursal.',
      sections: [
        caseSetup,
        { title: 'Customer Details', icon: 'fa-user', fields: [
          { k: 'applicant_name', label: 'Applicant Name', type: 'text', req: true, col: 'subject_name' },
          { k: 'co_applicant_name', label: 'Co-Applicant Name', type: 'text' },
          { k: 'home_address', label: 'Home Address', type: 'textarea', req: true, full: true },
          { k: 'property_address', label: 'Loan Property Address', type: 'textarea', full: true }
        ] },
        { title: 'Loan Details', icon: 'fa-sack-dollar', fields: [
          { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
          { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
          { k: 'lan', label: 'Loan Account Number (LAN)', type: 'text', req: true, col: 'lan' },
          { k: 'product', label: 'Loan Product', type: 'select', opts: PRODUCTS, req: true, col: 'product' },
          { k: 'loan_amount', label: 'Loan Amount (₹)', type: 'number', req: true, min: 0, col: 'loan_amount' },
          { k: 'sanction_date', label: 'Loan Sanction Date', type: 'date', req: true, noFuture: true },
          { k: 'disbursement_date', label: 'Disbursement / Occurrence Date', type: 'date', req: true, noFuture: true },
          { k: 'emi_amount', label: 'EMI Amount (₹)', type: 'number', req: true, min: 0 },
          { k: 'tenure_months', label: 'Loan Tenure (Months)', type: 'number', req: true, min: 1, max: 480 },
          { k: 'principal_outstanding', label: 'Current Principal Outstanding (₹)', type: 'number', req: true, min: 0, col: 'exposure_amount' }
        ] },
        { title: 'Account Status', icon: 'fa-chart-column', fields: [
          { k: 'disbursement_status', label: 'Disbursement Status', type: 'select', opts: ['Pending', 'Partially Disbursed', 'Fully Disbursed'], req: true },
          { k: 'account_status', label: 'Account Status', type: 'select', opts: ['Regular', 'SMA', 'NPA', 'Written Off', 'Closed'], req: true },
          { k: 'dpd', label: 'DPD (Days Past Due)', type: 'number', req: true, min: 0, max: 5000 },
          { k: 'emis_received', label: 'No. Of EMIs Received', type: 'number', req: true, min: 0 },
          { k: 'emis_pending', label: 'No. Of Pending EMIs', type: 'number', req: true, min: 0 }
        ] },
        { title: 'Sourcing & Approval Details', icon: 'fa-user-tie', fields: [
          { k: 'sourcing_type', label: 'Sourcing Type', type: 'select', opts: ['Direct', 'Channel'], req: true },
          { k: 'dsa', label: 'DSA Code & Name', type: 'text', showIf: { sourcing_type: 'Channel' }, reqIf: { sourcing_type: 'Channel' }, col: 'dsa_vendor' },
          { k: 'sales_executive', label: 'Sales Executive / RM Name & Emp ID', type: 'text', req: true },
          { k: 'rcu_verifier', label: 'RCU Verifier', type: 'text' },
          { k: 'credit_manager', label: 'Credit Manager Name & Emp ID', type: 'text', req: true },
          { k: 'recommending_authority', label: 'Recommending Authority & Designation', type: 'text', req: true },
          { k: 'approving_authority', label: 'Approving Authority & Designation', type: 'text', req: true }
        ] },
        findingsBlock,
        { title: 'Discussion & Financial Impact', icon: 'fa-comments-dollar', fields: [
          { k: 'discussion', label: 'Discussion With RM / Customer / DSA', type: 'textarea', full: true },
          { k: 'financial_impact', label: 'Financial Impact (exposure, recovery prospects)', type: 'textarea', req: 'close', full: true },
          { k: 'loss_amount', label: 'Estimated Loss (₹)', type: 'number', min: 0, col: 'loss_amount' }
        ] },
        rcaBlock
      ]
    },

    EMP: {
      code: 'EMP', label: 'Employee Investigation', short: 'Employee', icon: 'fa-id-badge',
      desc: 'Allegations of fraud or misconduct against employees.',
      sections: [
        caseSetup,
        { title: 'Employee Details', icon: 'fa-id-card', fields: [
          { k: 'employee_name', label: 'Employee Name', type: 'text', req: true, col: 'subject_name' },
          { k: 'employee_id', label: 'Employee ID', type: 'text', req: true },
          { k: 'designation', label: 'Designation', type: 'text', req: true },
          { k: 'department', label: 'Department', type: 'select', opts: ['Sales', 'Credit', 'Operations', 'Collections', 'Branch Banking', 'Others'], req: true },
          { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
          { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
          { k: 'date_of_joining', label: 'Date Of Joining', type: 'date', noFuture: true },
          { k: 'reporting_manager', label: 'Reporting Manager', type: 'text' },
          { k: 'related_lan', label: 'Related LAN (if any)', type: 'text', col: 'lan' }
        ] },
        { title: 'Allegation', icon: 'fa-triangle-exclamation', fields: [
          { k: 'allegation_category', label: 'Allegation Category', type: 'select', req: true,
            opts: ['Fraud', 'Collusion with Customer / DSA', 'Misconduct', 'Data Leakage', 'Policy Violation', 'Cash Misappropriation', 'Others'] },
          { k: 'allegation_summary', label: 'Allegation Summary', type: 'textarea', req: true, full: true }
        ] },
        findingsBlock,
        rcaBlock,
        { title: 'Action & Impact', icon: 'fa-gavel', fields: [
          { k: 'action_recommended', label: 'Disciplinary Action Recommended', type: 'select', req: 'close',
            opts: ['No Action', 'Caution Letter', 'Warning Letter', 'Suspension', 'Termination', 'Recovery', 'Police Complaint'] },
          { k: 'loss_amount', label: 'Financial Loss (₹)', type: 'number', min: 0, col: 'loss_amount' }
        ] }
      ]
    },

    CC: {
      code: 'CC', label: 'Customer Care Referred Investigation', short: 'Customer Care', icon: 'fa-headset',
      desc: 'Customer complaints referred by Customer Care for RCU review.',
      sections: [
        caseSetup,
        { title: 'Complaint Details', icon: 'fa-headset', fields: [
          { k: 'complaint_ref', label: 'Complaint Reference No.', type: 'text', req: true },
          { k: 'complaint_date', label: 'Complaint Date', type: 'date', req: true, noFuture: true },
          { k: 'channel', label: 'Complaint Channel', type: 'select', req: true,
            opts: ['Call Centre', 'Email', 'Branch Walk-in', 'Social Media', 'Grievance Portal', 'Regulator / Ombudsman'] },
          { k: 'complaint_category', label: 'Complaint Category', type: 'select', req: true,
            opts: ['Unauthorised Loan', 'Excess Charges', 'Mis-selling', 'Employee Misbehaviour', 'Document Misuse', 'Payment Not Credited', 'Others'] },
          { k: 'customer_name', label: 'Customer Name', type: 'text', req: true, col: 'subject_name' },
          { k: 'lan', label: 'Loan Account Number (LAN)', type: 'text', col: 'lan' },
          { k: 'product', label: 'Loan Product', type: 'select', opts: PRODUCTS, col: 'product' },
          { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
          { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
          { k: 'tat_committed', label: 'Response Committed By', type: 'date' },
          { k: 'complaint_summary', label: 'Complaint Summary', type: 'textarea', req: true, full: true }
        ] },
        { title: 'Customer Interaction', icon: 'fa-phone', fields: [
          { k: 'customer_contacted', label: 'Customer Contacted', type: 'yesno' },
          { k: 'customer_response', label: 'Customer Response / Statement', type: 'textarea', full: true }
        ] },
        findingsBlock,
        rcaBlock,
        { title: 'Financial Impact', icon: 'fa-indian-rupee-sign', fields: [
          { k: 'loss_amount', label: 'Financial Loss / Compensation (₹)', type: 'number', min: 0, col: 'loss_amount' }
        ] }
      ]
    },

    WB: {
      code: 'WB', label: 'Whistleblower Investigation', short: 'Whistleblower', icon: 'fa-user-shield',
      desc: 'Confidential disclosures under the whistleblower / vigil mechanism.',
      confidential: true,
      sections: [
        caseSetup,
        { title: 'Disclosure Details', icon: 'fa-envelope-open-text', fields: [
          { k: 'wb_ref', label: 'Whistleblower Reference No.', type: 'text', req: true },
          { k: 'received_date', label: 'Date Received', type: 'date', req: true, noFuture: true },
          { k: 'mode', label: 'Mode Of Receipt', type: 'select', opts: ['Email', 'Hotline', 'Letter', 'Vigil Portal', 'In Person'], req: true },
          { k: 'anonymous', label: 'Anonymous Disclosure', type: 'yesno', req: true },
          { k: 'reporter_name', label: 'Whistleblower Name (kept confidential)', type: 'text', showIf: { anonymous: 'No' } },
          { k: 'subject_type', label: 'Subject Of Complaint Type', type: 'select', req: true,
            opts: ['Employee', 'Branch', 'DSA / Connector', 'Vendor', 'Customer', 'Others'] },
          { k: 'subject_name', label: 'Subject Name (person / entity)', type: 'text', req: true, col: 'subject_name' },
          { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
          { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
          { k: 'allegation_summary', label: 'Allegation Summary', type: 'textarea', req: true, full: true }
        ] },
        findingsBlock,
        rcaBlock,
        { title: 'Financial Impact', icon: 'fa-indian-rupee-sign', fields: [
          { k: 'loss_amount', label: 'Estimated Loss (₹)', type: 'number', min: 0, col: 'loss_amount' }
        ] }
      ]
    }
  };

  const ACTIVITY_STATUSES = ['Planned', 'In Progress', 'Completed', 'Closed'];
  const ACTIVITY_TYPES = {
    TRAINING: {
      code: 'TRAINING', label: 'Training', icon: 'fa-chalkboard-user', color: 'primary',
      desc: 'Training attendance, records and certification monitoring.',
      sections: [{ title: 'Training Details', icon: 'fa-chalkboard-user', fields: [
        { k: 'title', label: 'Training Topic', type: 'text', req: true, col: 'title' },
        { k: 'training_date', label: 'Training Date', type: 'date', req: true, col: 'activity_date' },
        { k: 'mode', label: 'Mode', type: 'select', opts: ['Classroom', 'Virtual', 'Hybrid'], req: true },
        { k: 'branch', label: 'Branch / Location', type: 'branch', req: true, col: 'branch' },
        { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
        { k: 'trainer', label: 'Trainer', type: 'text', req: true },
        { k: 'audience', label: 'Audience', type: 'select', opts: ['Sales', 'Credit', 'Operations', 'Collections', 'RCU', 'All Staff'], req: true },
        { k: 'participants_nominated', label: 'Participants Nominated', type: 'number', min: 0 },
        { k: 'participants_attended', label: 'Participants Attended', type: 'number', min: 0, req: 'close' },
        { k: 'assessment_conducted', label: 'Assessment Conducted', type: 'yesno' },
        { k: 'avg_score', label: 'Average Assessment Score (%)', type: 'number', min: 0, max: 100, showIf: { assessment_conducted: 'Yes' } },
        { k: 'certificates_issued', label: 'Certificates Issued', type: 'number', min: 0 },
        { k: 'topics', label: 'Topics Covered', type: 'textarea', full: true },
        { k: 'remarks', label: 'Remarks', type: 'textarea', full: true }
      ] }]
    },
    SEEDING: {
      code: 'SEEDING', label: 'Seeding', icon: 'fa-seedling', color: 'success',
      desc: 'Control testing and seed account monitoring.',
      sections: [{ title: 'Seeding Details', icon: 'fa-seedling', fields: [
        { k: 'seed_ref', label: 'Seed Reference', type: 'text', req: true, col: 'title' },
        { k: 'seed_type', label: 'Seed Type', type: 'select', opts: ['Seed Application', 'Mystery Shopping', 'Control Testing', 'Document Seeding'], req: true },
        { k: 'seed_date', label: 'Seed Date', type: 'date', req: true, col: 'activity_date' },
        { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
        { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
        { k: 'product', label: 'Product', type: 'select', opts: PRODUCTS },
        { k: 'control_tested', label: 'Control Being Tested', type: 'text', req: true },
        { k: 'result', label: 'Result', type: 'select', opts: ['Pending', 'Detected - Control Effective', 'Not Detected - Control Failed'], req: true },
        { k: 'expected_outcome', label: 'Expected Outcome', type: 'textarea', full: true },
        { k: 'observations', label: 'Observations', type: 'textarea', full: true },
        { k: 'action_taken', label: 'Action Taken', type: 'textarea', full: true, req: 'close' }
      ] }]
    },
    AUDIT: {
      code: 'AUDIT', label: 'Branch Audit', icon: 'fa-building-shield', color: 'warning',
      desc: 'Audit observations and audit closure tracking.',
      sections: [{ title: 'Branch Audit Details', icon: 'fa-building-shield', fields: [
        { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
        { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
        { k: 'audit_date', label: 'Audit Date', type: 'date', req: true, col: 'activity_date' },
        { k: 'auditor', label: 'Auditor', type: 'text', req: true },
        { k: 'audit_period', label: 'Audit Period Covered', type: 'text' },
        { k: 'total_observations', label: 'Total Observations', type: 'number', min: 0, req: true },
        { k: 'critical_observations', label: 'Critical Observations', type: 'number', min: 0 },
        { k: 'compliance_due_date', label: 'Compliance Due Date', type: 'date', col: 'due_date' },
        { k: 'observations', label: 'Key Observations', type: 'textarea', req: true, full: true },
        { k: 'closure_date', label: 'Closure Date', type: 'date', req: 'close' },
        { k: 'closure_remarks', label: 'Closure Remarks', type: 'textarea', req: 'close', full: true }
      ] }]
    },
    HYGIENE: {
      code: 'HYGIENE', label: 'Hygiene Check', icon: 'fa-list-check', color: 'secondary',
      desc: 'Process compliance checks at branches.',
      sections: [{ title: 'Hygiene Check Details', icon: 'fa-list-check', fields: [
        { k: 'area', label: 'Check Area', type: 'select', req: true, col: 'title',
          opts: ['KYC File Check', 'Vault / Document Storage', 'Login Process', 'Disbursement Process', 'Collection Receipts', 'Others'] },
        { k: 'check_date', label: 'Check Date', type: 'date', req: true, col: 'activity_date' },
        { k: 'branch', label: 'Branch', type: 'branch', req: true, col: 'branch' },
        { k: 'state', label: 'State (auto)', type: 'state', col: 'state' },
        { k: 'files_checked', label: 'Files / Items Checked', type: 'number', min: 0, req: true },
        { k: 'exceptions_found', label: 'Exceptions Found', type: 'number', min: 0, req: true },
        { k: 'compliance_score', label: 'Compliance Score (%)', type: 'number', min: 0, max: 100 },
        { k: 'action_due_date', label: 'Action Due Date', type: 'date', col: 'due_date' },
        { k: 'exceptions_detail', label: 'Exception Details', type: 'textarea', full: true },
        { k: 'remarks', label: 'Remarks', type: 'textarea', full: true }
      ] }]
    }
  };

  function matches(cond, values) {
    if (!cond) return true;
    return Object.keys(cond).every(function (f) { return String(values[f] == null ? '' : values[f]) === cond[f]; });
  }
  function allFields(schema) {
    const out = [];
    schema.sections.forEach(function (s) { s.fields.forEach(function (f) { out.push(f); }); });
    return out;
  }
  function todayISO() {
    const d = new Date();
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }
  function isValidDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
  }
  function validate(schema, values, stage) {
    stage = stage || 'save';
    values = values || {};
    const clean = {};
    const errors = {};
    allFields(schema).forEach(function (f) {
      if (f.showIf && !matches(f.showIf, values)) return;
      let v = values[f.k];
      if (typeof v === 'string') v = v.trim();
      const empty = v === undefined || v === null || v === '';
      const required = f.req === true || (f.req === 'close' && stage === 'close') || (f.reqIf && matches(f.reqIf, values));
      if (f.type === 'state') { if (!empty) clean[f.k] = String(v).slice(0, 100); return; }
      if (empty) { if (required) errors[f.k] = f.label + ' is required'; return; }
      switch (f.type) {
        case 'number': {
          const n = Number(v);
          if (!isFinite(n)) { errors[f.k] = f.label + ' must be a number'; return; }
          if (f.min != null && n < f.min) { errors[f.k] = f.label + ' must be at least ' + f.min; return; }
          if (f.max != null && n > f.max) { errors[f.k] = f.label + ' must be at most ' + f.max; return; }
          clean[f.k] = n; return;
        }
        case 'date':
          if (!isValidDate(String(v))) { errors[f.k] = f.label + ' must be a valid date'; return; }
          if (f.noFuture && String(v) > todayISO()) { errors[f.k] = f.label + ' cannot be in the future'; return; }
          clean[f.k] = String(v); return;
        case 'select':
          if (f.opts.indexOf(String(v)) === -1) { errors[f.k] = f.label + ': invalid option'; return; }
          clean[f.k] = String(v); return;
        case 'yesno':
          if (v !== 'Yes' && v !== 'No') { errors[f.k] = f.label + ' must be Yes or No'; return; }
          clean[f.k] = v; return;
        case 'textarea':
          if (String(v).length > 10000) { errors[f.k] = f.label + ' is too long (max 10000 characters)'; return; }
          clean[f.k] = String(v); return;
        default:
          if (String(v).length > 300) { errors[f.k] = f.label + ' is too long (max 300 characters)'; return; }
          clean[f.k] = String(v);
      }
    });
    return { clean: clean, errors: errors };
  }
  function coreColumns(schema, clean) {
    const out = {};
    allFields(schema).forEach(function (f) { if (f.col && clean[f.k] !== undefined) out[f.col] = clean[f.k]; });
    return out;
  }

  return {
    ROLES: ROLES, CASE_STATUSES: CASE_STATUSES, RISK_LEVELS: RISK_LEVELS, SLA_DEFAULTS: SLA_DEFAULTS,
    FRAUD_TYPES: FRAUD_TYPES, PRODUCTS: PRODUCTS, SOURCES: SOURCES, EVIDENCE_CATEGORIES: EVIDENCE_CATEGORIES,
    INVESTIGATION_TYPES: INVESTIGATION_TYPES, ACTIVITY_TYPES: ACTIVITY_TYPES, ACTIVITY_STATUSES: ACTIVITY_STATUSES,
    validate: validate, coreColumns: coreColumns, allFields: allFields, matches: matches, todayISO: todayISO
  };
});
