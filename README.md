# AssetHub: IT Asset Management

Employees request IT assets and track them. Admin reviews requests, records approval, manages stock and hands over assets.
Frontend: React + Vite. Practice backend: json-server (replaced by Express + MySQL in Week 3).

## Run
```
npm install
npm run api   # terminal 1: fake API on http://localhost:3001
npm run dev   # terminal 2: app on http://localhost:5173
```

## Test logins
| Role | Employee ID | Password |
|------|-------------|----------|
| Admin | ADM001 | admin123 |
| Employee | EMP001 ... EMP006 | test123 |

To reset the demo data, restore `db.json` from Git.

## Data model (db.json -> MySQL tables later)
- **categories**: Laptop, Monitor, ... (Category master)
- **assets**: one row per *model* (category, model name, model number, total quantity, add date, notes, isActive)
- **assignments**: who holds how many units of which model (created at handover)
- **requests**: an employee picks a *category*, then a *model* (or "any available model"), plus quantity, priority, needed-by date and reason. Admin confirms the model at handover
- **In stock = total quantity - assigned**. It is calculated, never stored, so it cannot drift.

## Features
**Admin:** dashboard (stats, module shortcuts, request status tiles, stock chart, stock alerts, recent requests),
Add new asset (category dropdown with "+ New category"), Inventory master (category counts, click In stock / Assigned
to drill down, searchable paginated asset list), asset detail (stock, holders, activity, edit, add stock, remove),
Category master, Requests (status tabs, search, pagination), Review (stepper, approval proof, model + stock check, handover, reject).

**Employee:** dashboard, new request (category → model dropdown with live availability, priority, needed-by, summary panel), request history, asset history.
