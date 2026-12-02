# AegisRCU: Risk Containment Unit Portal

![alt text](img/Page1.png)

![alt text](img/page2.png)

![alt text](img/page3.png)

![alt text](img/page4.png)

![alt text](img/page5.png)

AegisRCU is a centralized portal for Risk Containment Unit (RCU) investigations, fraud monitoring, risk analytics, and escalation management.

This project separates the original standalone single-file demo into a modular web structure (`web/html`, `web/css`, `web/js`, `web/assets`). The application logic and UI layout remain unchanged.

## Project Structure

```text
Risk_control_portal/
├── README.md
├── rcu_portal_demo (1).html      
└── web/
    ├── assets/
    │   ├── logo.jpg              
    │   └── logo.svg             
    ├── css/
    │   ├── fontawesome.css       
    │   └── styles.css             
    ├── html/
    │   └── index.html            
    └── js/
        ├── theme-init.js         
        ├── chart.min.js          
        ├── schemas.js            
        ├── mock-api.js           
        ├── app-core.js           
        ├── forms.js              
        ├── pages.js              
        └── router.js             
```

## Key Features

**Role-based demo personas.** The portal includes three types of demo users:

- **Admin (`ADM001`).** Full system configuration, user and SLA management, and audit logs.
- **Central RCU Reviewer (`MGR001`, `MGR002`).** Pan-India review, cross-state assignment, escalations, and approvals.
- **State-scoped RCU User (`EXE001` to `EXE005`).** Regional investigation creation, evidence management, and RCU activities.

**Investigation lifecycle.** The portal supports pre-sanction, post-sanction, employee, customer care, and whistleblower investigations. Each one has SLA tracking and supports cross-state assignment.

**Risk trend and hotspot analytics.** Interactive Chart.js charts and hotspot matrices show risk by state, branch, DSA or vendor, and fraud type.

**Activity management.** Users can track RCU preventive and detective activities and export them as CSV or Excel-compatible files.

**Automated email and escalation outbox.** A simulated email log records SLA breaches, escalations, and L1 reporting manager CC notices.

**Governance and audit trail.** The portal keeps a full audit log, lets administrators set SLA thresholds, and supports dark and light themes.

## Running Locally

All templates and mock data are self-contained. Data is saved in the browser's `localStorage`. You can run the portal in either of two ways.

**Option 1: Open the file directly.** Open `web/html/index.html` in any modern browser.

**Option 2: Use a local HTTP server (recommended).** From the project root, run:

```bash
python -m http.server 8080
```

Then open [http://localhost:8080/web/html/index.html](http://localhost:8080/web/html/index.html) in your browser.