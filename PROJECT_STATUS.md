# PROJECT STATUS — AIM SALES JOURNEY (PERN STACK)

Last Updated: 2026-12-02

## 1. Current Phase

- **Phase 1 — Foundation & Core Architecture:** **COMPLETE & LIVE VERIFIED**.
- **Module 1 — Master Dashboard:** **COMPLETE & LIVE VERIFIED** (side-by-side screenshot refinement pending screenshot upload).
- **Module 2 — Master Data, Imports & Exports:** **COMPLETE & LIVE VERIFIED** (zero `ModuleFoundationView` references in `/master-data`; side-by-side screenshot refinement pending screenshot upload).
- **Modules 3–10:** Pending (stopped before Module 3 per instructions).

---

## 2. Completed Modules & Foundations

- **Phase 1 Foundations:** Monorepo (`frontend/`, `backend/`, `prisma/`, `tests/`), Neon PostgreSQL schema & migrations (`0001_init`, `0002_fix_deferred_trigger`), configurable RBAC, HTTP-only sessions, `Switch Profile`, `Change Password`, and transactional `AuditLog` entries.
- **Module 1 — Master Dashboard (`backend/src/modules/dashboard/`, `frontend/src/modules/dashboard/`):** Live PostgreSQL KPIs, filters, shortcuts, trend chart, stage breakdown, and caller breakdown.
- **Module 2 — Master Data (`backend/src/modules/master-data/`, `imports/`, `exports/`, `frontend/src/modules/master-data/`):**
  - **Progress & KPIs:** `Overall Project Progress` (`pushedToLead / totalData`), `Current Phase Progress` (`verified / totalData`), and 6 non-summed KPIs (`Total Data`, `Verified`, `Assigned`, `Ready to Lead`, `Pushed to Lead`, `Incomplete`).
  - **Controls & Filters:** Debounced Search (company, contact, phone, email, record ID), `Sector`, `Sub-Sector`, `State`, `Data Source`, `Caller`, `Verification`, `Clear`, `Refresh`, `Add Lead`, `Paste Data`, `Upload Excel`, `Export XLSX/CSV`.
  - **Bulk Operations:** Row/page checkboxes, `Verify Selected`, `Assign Selected` (transactional `CallerAssignment` + deferred trigger consistency), `Push to Lead/D1` (validated `MASTER -> D1` `StageTransition` + `LeadD1Detail`), `Export Selected`, `Delete Selected` (confirmation + soft delete).
  - **Staged Import (`ExcelJS` + `PapaParse`):** `.xlsx`, `.csv`, and tabular `Paste Data` with header/column mapping, mandatory/phone/email validation, intra-batch & DB duplicate detection, inline row-level error correction, bulk `createMany` transactional commit, duplicate-commit guard, and Import History.

---

## 3. Pending Modules

1. **Module 3 — Communication Content Table**
2. **Module 4 — Targets**
3. **Module 5 — Lead / D1**
4. **Module 6 — C1 — Connect**
5. **Module 7 — C2 — Clarity**
6. **Module 8 — C3 — Collaboration** (Route/DB foundation ready; awaiting reference screens)
7. **Module 9 — C4 — Customer** (Route/DB foundation ready; awaiting reference screens)
8. **Module 10 — Caller Profile** (Route foundation ready; awaiting reference screens)

---

## 4. API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health`, `/api/v1/health` | Public | Server & Neon PostgreSQL health check |
| `POST` | `/api/v1/auth/login` | Public | Email/password login, sets HTTP-only session cookie |
| `POST` | `/api/v1/auth/logout` | Required | Revokes DB session and clears cookie |
| `GET` | `/api/v1/auth/me` | Required | Current user, active role, available roles, permissions |
| `POST` | `/api/v1/auth/switch-profile` | Required | Switches active session role if authorized; logs audit event |
| `POST` | `/api/v1/auth/change-password` | Required | Updates password via bcrypt, clears `mustChangePassword` |
| `GET` | `/api/v1/users`, `/api/v1/users/roles` | RBAC | Active users and configurable roles/permissions |
| `GET` | `/api/v1/dashboard/master` | `dashboard:read` | Master Dashboard SQL aggregations |
| `GET` | `/api/v1/master-data` | `master_data:read` | Paginated/sorted/filtered Master Data + KPIs + filter options |
| `POST` | `/api/v1/master-data` | `master_data:write` | Transactional Create Lead with duplicate check & audit |
| `PATCH` | `/api/v1/master-data/:id` | `master_data:write` | Transactional Edit Lead with before/after audit |
| `POST` | `/api/v1/master-data/verify` | `master_data:write` | Bulk/single verification status updates |
| `POST` | `/api/v1/master-data/assign` | `master_data:assign` | Transactional caller assignment/reassignment |
| `POST` | `/api/v1/master-data/push-to-lead` | `master_data:write` | Eligibility-validated `MASTER -> D1` transition |
| `POST` | `/api/v1/master-data/delete` | `master_data:delete` | Confirmation-backed soft delete |
| `GET` | `/api/v1/imports`, `/:batchId` | `master_data:read` | Import batch history and staged rows |
| `POST` | `/api/v1/imports/preview-headers` | `master_data:write` | Parse headers & suggest column mapping |
| `POST` | `/api/v1/imports/stage` | `master_data:write` | Stage `.xlsx`/`.csv`/Paste rows with validation & duplicate detection |
| `PATCH` | `/api/v1/imports/:batchId/rows/:rowId` | `master_data:write` | Inline correction & re-validation of staged row |
| `POST` | `/api/v1/imports/:batchId/commit` | `master_data:write` | Transactional bulk commit of valid staged rows |
| `GET` | `/api/v1/exports/master-data` | `master_data:read` | Export selected/filtered/all records to `.xlsx`/`.csv` + `ExportLog` |

---

## 5. Test Results & Verification

- **Placeholder Audit:** `MASTER_DATA_PLACEHOLDER_REFS=0` across `frontend/src/modules/master-data/`.
- **Backend & Frontend Builds (`tsc` + `vite build`):** Passed (0 errors).
- **Backend Live Neon Tests:**
  - `tests/live-neon.integration.test.ts`: **5/5 passed**
  - `tests/dashboard.live-neon.test.ts`: **1/1 passed**
  - `tests/master-data.live-neon.test.ts`: **4/4 passed** (`196.96s`, verifying all 19 Master Data, Excel/CSV/Paste import, row correction, duplicate detection, export, KPI, audit log, and RBAC permission workflows against Neon `neondb`).
- **Backend Unit/API Tests:** `env.test.ts` (5/5), `auth.api.test.ts` (5/5), `dashboard.api.test.ts` (3/3) passed.
- **Frontend Vitest (`LoginAndNavigation`, `MasterDashboard`, `MasterData`):** **3/3 files, 7/7 tests passed**.
- **Playwright Real-Browser E2E (`E2E_DB_READY=1`):** **3/3 specs passed** (`2.3m`) against live servers and Neon `neondb`:
  - `tests/e2e/phase1-foundation.spec.ts`
  - `tests/e2e/master-dashboard.spec.ts`
  - `tests/e2e/master-data.spec.ts`

---

## 6. Known Limitations & Next Step

1. **Reference Screenshots Still Missing:** `D:\Desktop\AIMS FundsRoom\screenshots\` does not exist in the workspace yet. Side-by-side visual comparison of Module 1 and Module 2 against the original screenshots will be completed once screenshots are provided.
2. **Pending Modules:** Modules 3–10 have not been started.

---

## 7. HRMS Restructuring (Step 3 & Step 4)

Last Updated: 2026-12-07

### Completed
- **Step 3 — Collapsible HRMS Navigation:** Replaced flat HR navigation in [navigation.ts](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/config/navigation.ts) and [AppLayout.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/layouts/AppLayout.tsx) with 8 collapsible submodule groups (`1. HR Overview` through `8. HR Administration`), each with dedicated RBAC-protected routes in [App.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/App.tsx).
- **Step 4 — Separated HR Settings (6 Dedicated Routes):**
  - `/hr/settings/company` ([HrCompanySettingsPage.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/modules/hr/settings/HrCompanySettingsPage.tsx)) — Company profile, private logo vault, storage status, audit log.
  - `/hr/settings/id-card` ([HrIdCardSettingsPage.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/modules/hr/settings/HrIdCardSettingsPage.tsx)) — Employee ID prefix, primary/accent colors, emergency contact, footer note, auto-generate toggle.
  - `/hr/settings/offer-templates` ([HrOfferTemplateSettingsPage.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/modules/hr/settings/HrOfferTemplateSettingsPage.tsx)) — Offer approval requirement, default notice period, default probation months.
  - `/hr/settings/onboarding` ([HrOnboardingSettingsPage.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/modules/hr/settings/HrOnboardingSettingsPage.tsx)) — Onboarding checklist template CRUD & PPT assessment rubric weightings (100% sum enforced).
  - `/hr/settings/email` ([HrEmailSettingsPage.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/modules/hr/settings/HrEmailSettingsPage.tsx)) — Google OAuth / Gmail integration status & token encryption mode.
  - `/hr/settings/permissions` ([HrPermissionsSettingsPage.tsx](file:///d:/Desktop/AIMS%20FundsRoom/frontend/src/modules/hr/settings/HrPermissionsSettingsPage.tsx)) — HR Executive RBAC permissions management.
  - `/hr/settings` redirects to `/hr/settings/company`.

### Implementation Status Honesty
- **Implemented & Working:** Group 8 (`HR Administration` — all 6 settings routes + backend `/api/v1/hr/settings` endpoints).
- **Partially Implemented:** Group 7 (`ID Card Designer` — configuration & branding settings exist; end-to-end card generation, PDF/PNG export, and QR verification are pending Step 5).
- **Not Implemented:** Groups 1–6 (`HR Overview`, `Recruitment Management`, `Assessment & Interviews`, `Offers & Documentation`, `Employee Onboarding`, `Employee Management`) and remaining Group 7 routes (`Generate ID Cards`, `Issued ID Cards`, `QR Verification`).

### Test Results
- **Backend Unit/API Tests (`pnpm --filter backend test`):** **5/5 files passed (21 tests passed)**, 4 live-neon files skipped when `LIVE_NEON_TESTS` is unset.
- **Frontend HR Settings & Nav Tests (`HrSettingsAndNav.test.tsx`):** **2/2 tests passed** (verifying `SALES_MANAGER` block, 8 collapsible HR groups for `HR_MANAGER`, and direct navigation/saving across `/hr/settings/company`, `/hr/settings/onboarding`, and `/hr/settings/permissions`).
