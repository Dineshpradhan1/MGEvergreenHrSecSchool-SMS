# M.G. Evergreen Hr. Secondary School — School Management System

A full-school (Nursery / KG through Class XII) School Management System for **M.G. Evergreen Hr. Secondary School**, Tuishimi, Tengnoupal District, P.O. Pallel, Manipur (ESTD. 1990 • *Shine & Lead*).

## Modules Included

- **Dashboard Overview** — Live school KPIs, quick module shortcuts, enrollment by class, recent admissions, and latest pinned circulars.
- **Admission Form** — Printable A4 form matching the school's official layout with school crest & building header, Rs. 100/- prepaid badge, auto-uppercase block letters, DOB → Age auto-calculation, compressed passport photo upload, **Class XI & XII** side-by-side requirement checklists + optional subject preferences (*Mathematics* / *Human Ecology & Family Science*), and general checklists for **Nursery – Class X**.
- **Student Register** — Searchable, filterable admission register (by class, status, optional subject, session), **Export CSV**, and landscape **Print Register**.
- **Student Database** — Profile cards, Aadhaar masking toggle, live document verification checklist, Office Use approval/rejection updates, enrollment breakdowns, and JSON backup export.
- **Daily Student Attendance** — Class/section/date attendance sheet (`P` / `A` / `L` / `E`), Mark All Present helper, monthly attendance matrix with percentages, CSV export, and printable register.
- **Fee Collection & Receipts** — Class-wise fee schedules, payment recording (Cash, UPI, Bank Transfer, Cheque), concession/discount support, append-only receipt ledger, CSV export, and auto-numbered printable **Fee Receipt**.
- **Exams, Marks & Report Cards** — Custom exams per class with configurable subjects and max/pass marks, marks entry grid, automatic total/percentage/grade/division calculation, and printable **Progress Report Card**.
- **Teachers & Staff Directory** — Non-sensitive faculty directory (`staff`) separated from confidential contact & payroll records (`staffPrivate`, accessible only to Admin/Accountant).
- **Class Timetable** — Weekly Monday–Saturday period editor per class & section with landscape print layout.
- **Notices & Circulars** — Categorized announcements with priority levels, audience tags, Admin-only pinning/urgent notices, and printable notice board.
- **Settings & Role-Based Access** — Academic session, Form/Adm./Receipt numbering sequences, default signatories, and role assignments (**Admin / Principal**, **Teacher**, **Accountant**) via Google Sign-In.

## Local Development

```bash
npm install
npm run dev      # Vite dev server
npm run build    # Type-check and build dist/
npm start        # Production Express server on PORT (default 8080)
```
