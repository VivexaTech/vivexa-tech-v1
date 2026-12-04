# COMPLETE PROJECT TECHNICAL AUDIT REPORT

**Workspace:** `d:\vivexa tech`  
**Audited Codebases:**
1. `Vivexa-main` — Unified Admin Panel (co-hosts Website 2 CMS/HRM + Website 1 VIT ERP, `vivexa-admin-panel` v0.2.0, 329 files)
2. `VIT_adminPanel` — Legacy Standalone Website 1 (VIT) Admin Panel reference (172 files)
3. `Vivexa-Institude-of-Technology` — Website 1 Public SEO Site, Student LMS Portal & Staff Live-Class/SEO Portal (142 files)
4. `vivexatech` — Website 2 Corporate Marketing Website with Multi-Country Localization (129 files)

> **Audit Scope & Verification Notice:** This report is strictly read-only analysis grounded directly in source code inspection across all four repositories. No project files were modified, and no environment secret values were read or exposed. Findings reflect static inspection; runtime execution against live production Firebase/Cloudinary/Cloudflare/Resend tenants was **not** performed (`VIT_adminPanel` and `Vivexa-Institude-of-Technology` also lack local `node_modules/`). Where behavior depends on external console/hosting settings not stored in source code (e.g., Firebase Auth signup toggle, CORS/edge header stripping, deployed Firebase rules on each project), this is explicitly noted as unverified from code alone.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Complete Bug Analysis](#2-complete-bug-analysis)
3. [Functional Analysis](#3-functional-analysis)
4. [Frontend Audit](#4-frontend-audit)
5. [Backend & API Audit](#5-backend--api-audit)
6. [Database Audit](#6-database-audit)
7. [Security Audit](#7-security-audit)
8. [Performance Audit](#8-performance-audit)
9. [Architecture & Code Quality](#9-architecture--code-quality)
10. [Missing Features & Improvements](#10-missing-features--improvements)
11. [Priority-Based Action Plan](#11-priority-based-action-plan)
12. [Final Technical Assessment](#12-final-technical-assessment)

---

## 1. Executive Summary

### 1.1 Overall Project Condition
The `d:\vivexa tech` workspace comprises a multi-application ecosystem serving two distinct businesses — **Vivexa Institute of Technology (VIT)** (Website 1: public marketing site, student portal, live classroom/exam LMS, and institute ERP) and **Vivexa Tech** (Website 2: international corporate website and agency CMS/HRM) — unified under one centralized Next.js admin application (`Vivexa-main`) while retaining isolated Firebase projects (`"vit"` / `"vit-admin"` vs `"vivexa"` / `"vivexa-admin"`) and sharing one Cloudinary media account.

While individual subsystems contain substantial domain logic (fee calculation, stacked discounts, automated PDF receipts, ID card generation with cropping, TipTap rich-text authoring, multi-country routing, Cloudflare Stream signing, and dual-Firebase app isolation), the ecosystem as a whole is currently in an **early-to-mid integration / pre-production stabilization state** with several **Critical (P0) security exposures**, **broken cross-application contracts**, and **incomplete administrative workflows**.

### 1.2 Current Development Status
- **Unified Admin (`Vivexa-main`):** Functional dual-Firebase architecture (`getClientDb()`/`getClientAuth()` vs `getVitDb()`/`getVitAuth()`), unified navigation (`UnifiedShell`, `UnifiedSidebar`, `WebsiteSwitcher`), Overview KPI dashboard (`/`), `/global-settings`, and `/api/system/status` have been integrated alongside all 14 Website 2 route modules and 28 top-level VIT admin modules. However, several unified features remain partially wired (`useApprovalAction` is unused; `contacts`/`contactInquiries` has RBAC/rules but no UI; `firestore.indexes.json` and VIT `firestore.rules` are missing from the repo; strict server-side & rule-level RBAC is absent on Website 2).
- **Website 1 Public & Portal (`Vivexa-Institude-of-Technology`):** Public SEO site and 11 Gurugram neighborhood landing pages are structurally rich, while the Student Portal has live/recording playback regressions, an exam state/ID mismatch against the admin grading API, a broken Staff portal lookup (`staff/{uid}` vs admin `users/{email}`), and non-persistent Staff SEO tooling.
- **Website 2 Public (`vivexatech`):** Multi-country localization (`/` for India, `/uk`, `/us`, `/ca`, `/au`) and Turnstile/honeypot form pipelines are in place, but `/blog/[slug]` fails against Firestore security rules, `countries.pages` overrides are dropped by `Vivexa-main`, newly submitted `contactInquiries` have no viewer in `Vivexa-main`, and `GET /api/revalidate` is unauthenticated.
- **Legacy Reference (`VIT_adminPanel`):** Still referenced as the default `NEXT_PUBLIC_ADMIN_API_URL` fallback (`https://vitpanel.vivexatech.in`) in `Vivexa-Institude-of-Technology/lib/gradeTestApi.ts`. Should remain read-only until production cutover to unified `Vivexa-main` is verified and env vars are rotated/updated.
- **Version Control Hygiene:** None of the four directories contains an active `.git` repository (`VIT_adminPanel` has only an empty 0-byte `git` file), creating high operational risk for change tracking and rollbacks.

### 1.3 Technical Quality

| Dimension | Rating | Summary |
|---|---|---|
| **Multi-Tenant Firebase Isolation (`Vivexa-main`)** | Strong | Explicit named Firebase Client (`"vivexa"`, `"vit"`) and Admin (`"vivexa-admin"`, `"vit-admin"`) apps with explicit `projectId` collision guards. |
| **Security Posture** | **Critical Risk** | Unauthenticated Admin provisioning (`POST /api/vivexa/admin/users`), unauthenticated `/api/portal/recordings`, unauthenticated `/api/revalidate`, fail-open Cloudflare webhook without HMAC, and permissive `isSignedIn()` rules across all 14 Website 2 collections. |
| **Cross-App Schema & API Contracts** | Weak | Divergences in live-class playback (`youtube` vs `secure`), `/secure-admin/verify` field names, `/portal/exams/[testId]` grading ID, notification deep links, `countries.pages`, and `contactInquiries` handling. |
| **Frontend & UI Craft** | Moderate | Crisp Tailwind v4 + Manrope/Outfit/Sora/Geist visual systems, Framer Motion transitions, and custom print/canvas exporters, offset by mixed dual UI libraries in `Vivexa-main`, `dark:*` text contrast bugs on light cards, and incomplete client RBAC guards. |
| **Performance & Scalability** | Weak-Moderate | Frequent full-collection `onSnapshot`/scan queries for dashboard counts, O(N×M) attendance recalculation, sequential Cloudflare polling loops every 20s, and unchunked batches. |

### 1.4 Major Strengths
1. **Clean Dual-Firebase Separation in `Vivexa-main`:** Named SDK instances (`"vivexa"` / `"vivexa-admin"` and `"vit"` / `"vit-admin"`) with explicit `projectId` collision detection prevent cross-project data corruption while sharing one Cloudinary storage layer.
2. **Rich Domain Utilities (VIT ERP):** Sophisticated financial rules (`discountCalc.ts` stacked percentage/flat + manual discounts, `feeValidation.ts`, `feeSync.ts` mirroring, HTML/PDF receipts via `receiptTemplate.ts` + `receiptPdf.ts`, UPI `QRCodeSVG`), CSV importers (`courseCsv.ts`, `testCsv.ts`), and 3-gate certificate eligibility validation (`certificateEligibility.ts`).
3. **Strong Website 2 Content Primitives:** Structured TypeScript types across 14 modules, custom SVG-layered ID card designer (`IdCardDialog` + `react-easy-crop` + `jsPDF`), TipTap blog editor with sticky-draft autosave (`localStorage`), and strong SSR fallback resilience in `vivexatech`.
4. **Defensive Input Hardening in `vivexatech` Forms:** `lib/form-security.ts` combines HTML stripping (`sanitizeText`), honeypot (`website`), timing window (`startedAt`, 2s–8h), Turnstile verification, and structured Resend notifications.

### 1.5 Major Weaknesses
1. **Systemic Authorization Bypass on Website 2:** `POST /api/vivexa/admin/users` has zero authentication; `Vivexa-main/firestore.rules` permits any Firebase Auth user (`isSignedIn()`) to overwrite `admin_users/{uid}` with `isSuperAdmin: true`; `POST /api/upload` accepts any Auth user regardless of suspended status; 10 of 14 dashboard routes omit `<ModuleGuard>`.
2. **Public Exposure of Student Answers, Recordings & Employee PII:** `GET /api/portal/recordings` in `Vivexa-main`/`VIT_adminPanel` is unauthenticated; `VIT_adminPanel/firestore.rules` allows any signed-in user to read `institute_tests` (containing `correctAnswer`) and lets students update `students/{sid}/tests` without protecting `score`; `Vivexa-main/firestore.rules` grants public `get, list` on `employees` (leaking personal `phone` numbers).
3. **Broken Core User Journeys Across App Boundaries:** `vivexatech` `/blog/[slug]` 404s due to missing `status == "published"` filter; `contactInquiries` cannot be viewed anywhere in `Vivexa-main`; VIT live classes created in `Vivexa-main` (`youtube`) cannot play in `Vivexa-Institude-of-Technology` (`secure` Cloudflare HLS); `/secure-admin/verify` reads nonexistent certificate field names.
4. **Inconsistent Transactional Integrity & Audit Gaps:** Deleting/updating students, fees (via non-Super-Admin approval), certificates, tests, admissions, and users frequently leaves Firebase Auth users, subcollections, counters, or denormalized mirrors out of sync. Audit logging in Website 2 silently fails when `undefined` or `serverTimestamp()` enters `details` and omits 11 of 14 modules.

### 1.6 Overall Assessment
**Verdict: NOT READY FOR UNRESTRICTED PRODUCTION EXPOSURE.**  
Before serving live traffic or migrating `vitpanel.vivexatech.in` DNS to `Vivexa-main`, the P0 security holes (`POST /api/vivexa/admin/users`, Website 2 `firestore.rules`, `/api/portal/recordings`, `/api/revalidate`, webhook HMAC verification, and test answer protection) must be remediated immediately, followed by resolving P0/P1 cross-app schema and workflow breakages.

---

## 2. Complete Bug Analysis

Bugs are grouped by subsystem prefix:
- `BUG-UNI-*`: Unified Shell & Cross-Project Integration (`Vivexa-main`)
- `BUG-VX-*`: Website 2 Admin (`Vivexa-main` — `(dashboard)/*` & `vivexa/*`)
- `BUG-VIT-*`: Website 1 VIT Admin (`Vivexa-main` `/secure-admin/*`, `/api/{admin,portal,student}/*`, & `VIT_adminPanel`)
- `BUG-PORTAL-*`: Website 1 Public Site & Student/Staff Portal (`Vivexa-Institude-of-Technology`)
- `BUG-PUB-*`: Website 2 Corporate Site (`vivexatech`)

> *Note on Reproducibility:* Steps to reproduce reflect verifiable code paths observed in source files; live UI execution was not performed in this read-only audit.

---

### 2.1 Unified Shell & Cross-Site Integration Bugs (`Vivexa-main`)

#### BUG-UNI-01: Wrong `contactInquiries` Gap & Missing UI Module (`contacts`)
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\lib\constants.ts:75, 89`; `src\lib\permissions.ts:14, 72, 96, 128`; `src\components\layout\unified-sidebar.tsx`
- **Description:** Website 2 (`vivexatech/lib/inquiries.ts:15`) saves public contact form leads to Firestore collection `contactInquiries`. Although `Vivexa-main` defines the `"contacts"` module key, `CONTACT_INQUIRIES_COLLECTION`, permissions (e.g. `support.contacts = "read_write"`), and Firestore rules (`firestore.rules:95-122`), zero pages, services, hooks, or sidebar links exist for `contactInquiries`.
- **Why It Happens:** The unified admin inherited RBAC/schema definitions for `"contacts"` without implementing `/contacts` UI routes or a `src/lib/firebase/contacts.ts` service (and `/secure-admin/enquiries` belongs exclusively to Website 1's `institute_inquiries`).
- **Expected Behaviour:** Admins with `contacts` permissions can list, view, filter, respond to, and update status of `contactInquiries` submissions from `vivexatech`.
- **Actual Behaviour:** Inquiries submitted via `vivexatech` `/api/contact` sit in Firestore completely invisible in `Vivexa-main` (and `/api/contact` returns `{ ok: true }` even if Resend email is disabled or fails).
- **Steps to Reproduce:** Submit `vivexatech` contact form (`/contact`), sign in to `Vivexa-main`, inspect Website 2 sidebar -> no Contacts/Inquiries module exists.
- **Recommended Solution:** Create `src/lib/firebase/contacts.ts`, `src/hooks/use-contacts.ts`, `src/app/(dashboard)/contacts/page.tsx` (wrapped in `<ModuleGuard module="contacts">`), and add a Website 2 sidebar item.

#### BUG-UNI-02: Missing VIT `firestore.rules`, Missing `firestore.indexes.json`, and Incomplete Isolation Check
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\firebase.json:1-5`; `d:\vivexa tech\Vivexa-main\firestore.rules`; `src\app\api\system\status\route.ts:31-42`
- **Description:** `Vivexa-main` lacks `firestore.indexes.json` entirely, lacks any `vit.firestore.rules` copy for deploying/versioning Website 1 rules, and `/api/system/status` only compares `vitClient === vivexaClient` and `vitAdmin === vivexaAdmin` separately.
- **Why It Happens:** Merging `VIT_adminPanel` into `Vivexa-main` copied source under `src/` without porting index definitions or managing multi-target `firebase.json` configs.
- **Expected Behaviour:** Filtered queries (`approvals.ts`, `audit.ts`, `admission-enquiries`) have matching deployed composite indexes; both Firebase projects have versioned rules in repo; `isolated` checks all 4 project ID pairs (`vitClient`, `vitAdmin`, `vivexaClient`, `vivexaAdmin`).
- **Actual Behaviour:** `getApprovalRequests(status)` and `getAuditLogs(filters)` throw Firestore `FAILED_PRECONDITION: The query requires an index` when filtered; deploying Firebase from `Vivexa-main` cannot update Website 1 rules; `/api/system/status` would report `isolated: true` if `vitClientProjectId === vivexaAdminProjectId`.
- **Steps to Reproduce:** Filter `/approvals?status=pending` or `/audit-logs?module=users` against a fresh Firebase project with no indexes; inspect `firebase.json`.
- **Recommended Solution:** Add `firestore.indexes.json` for Website 2 + `vit.firestore.rules`/`vit.firestore.indexes.json` with Firebase deploy targets, and compare cross-pair project IDs in `/api/system/status`.

#### BUG-UNI-03: Sidebar Wrong Permission Key for `/applications`, Double-Active Highlight, and Hidden Create Links
- **Severity:** Medium
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\components\layout\unified-sidebar.tsx:131, 145-156, 222-225`
- **Description:**
  1. Line 131 tags `{ href: "/applications", module: "careers" }` instead of `"applications"`.
  2. `isVivexaItemActive` matches `pathname.startsWith("/employees/")` for `/employees`, highlighting both `"Employees"` and `"Add Employee"` on `/employees/new` (same for `/blogs` + `/blogs/new`).
  3. Line 223 hides `writeRequired` links whenever `!vivexaCan(item.module, "write")`, blocking `approval_required` users from `"Add Employee"` / `"Write Article"`.
- **Why It Happens:** Hardcoded module string typo, naive prefix matching without excluding sibling `/new` routes, and ignoring `"approval_required"` in nav visibility.
- **Expected Behaviour:** `/applications` checks `"applications"` permission; only one nav item highlights per route; `approval_required` roles see create actions.
- **Actual Behaviour:** Support staff (`careers: "none", applications: "read"`) lose `/applications` nav access; dual active pills appear on `/employees/new` & `/blogs/new`; `approval_required` roles must type `/new` URLs manually.
- **Steps to Reproduce:** Log in with Support department only -> Applications disappears from sidebar despite route access; navigate to `/employees/new` -> both items glow teal.
- **Recommended Solution:** Set `module: "applications"`, add `exact` or exclude `/new` from parent `match`, and check `vivexaCan(m, "write") || vivexaCan(m, "approval_required")`.

#### BUG-UNI-04: Website Switcher Persists Unused Scope Key & `not-found.tsx` Hardcodes `/dashboard`
- **Severity:** Low
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\components\layout\website-switcher.tsx:16, 42-46`; `src\app\not-found.tsx:10`
- **Description:** `WebsiteSwitcher` saves `vivexa_unified_last_scope` to `localStorage`, but no component ever reads it; `src/app/not-found.tsx` always links `"Back to Dashboard"` to `/dashboard` (Website 2) instead of `/`.
- **Why It Happens:** Leftover pre-unification 404 link and unconsumed switcher preference key.
- **Expected Behaviour:** 404 returns to `/` Unified Overview (or current site's home); switcher preference either informs quick-resume or is removed.
- **Actual Behaviour:** Clicking a broken `/secure-admin/*` URL sends a VIT user to Website 2 `/dashboard` login/guard.
- **Steps to Reproduce:** Visit `/secure-admin/nonexistent` while signed in only to VIT -> click `"Back to Dashboard"` -> redirected to `/login?next=/dashboard`.
- **Recommended Solution:** Point `not-found.tsx` CTA to `/` (or detect `/secure-admin` prefix via client wrapper) and remove dead `localStorage` write or read it on `/`.

---

### 2.2 Website 2 Admin Bugs (`Vivexa-main` — `(dashboard)/*` & `lib/firebase/*`)

#### BUG-VX-01: Unauthenticated Admin Creation, Account Overwrite & Auth-less Zombie Docs
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\api\vivexa\admin\users\route.ts:7-127`; `src\app\(dashboard)\users\new\page.tsx:38-76`
- **Description:** `POST /api/vivexa/admin/users` performs zero authentication/authorization checks, trusts `isSuperAdmin` and `actor` from JSON body, overwrites existing `admin_users/{existing.uid}` on `auth/email-already-exists` (L57-69), ignores `status !== "active"` (`disabled`), and returns `resetLink` in response (which `users/new/page.tsx` discards). Moreover, any error in `users/new/page.tsx` falls into `catch` (L67-75) and creates an Auth-less Firestore `admin_users` doc with `crypto.randomUUID()`.
- **Why It Happens:** Server handler was implemented without token verification (`verifyIdToken`) or caller privilege verification, plus an unsafe client fallback.
- **Expected Behaviour:** Requires active Super Admin Bearer token; returns `409` on duplicate email; syncs Auth `disabled` flag; displays/emails password setup link; surfaces errors instead of creating zombie Firestore records.
- **Actual Behaviour:** Anonymous external HTTP POST creates a Super Admin or overwrites any existing admin's `admin_users` document; UI errors silently create broken Auth-less admin records.
- **Steps to Reproduce:** Send unauthenticated `POST /api/vivexa/admin/users` with `{"email":"x@y.com","displayName":"X","initialPassword":"Password1","isSuperAdmin":true}` -> returns `200 { success: true }`.
- **Recommended Solution:** Verify Bearer ID token via Website 2 Admin Auth, validate active caller `isSuperAdmin` in `admin_users`, return `409` on existing user, pass `disabled: status !== "active"`, return `resetLink` only to authorized UI modal/email, and remove the client `catch` fallback.

#### BUG-VX-02: Country Subpage Content Overrides (`pages`) Dropped & Slug Edit Doc-ID Collision
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\lib\firebase\countries.ts:31-195, 220-238`; `src\components\countries\country-form.tsx:289, 312-333, 928-1065`
- **Description:**
  1. `CountryForm` and `Country` (`src/types/country.ts:61-84, 106`) collect `pages.{about,contact,services,faq}`, which `vivexatech` consumes, **but `mapCountry` and `writePayload` in `countries.ts` completely omit `pages`**.
  2. `createCountry` uses `payload.slug` as the Firestore document ID (`countries/{slug}`), while `updateCountry(id, data)` keeps doc ID `id` and changes `slug`. Editing `"a"` to `"b"` and later creating `"a"` passes `isCountrySlugTaken("a")` and overwrites doc `"a"` (country `"b"`).
  3. `country-form.tsx` exposes no inputs for `pages.about.storyHeading`, `pages.contact.directNote`, `seo.ogImage`, `contactInfo.mapsUrl`, or `contactInfo.mapsLabel`, and `contactInfo.emailHref` (`L289`) stops auto-updating once initialized.
- **Why It Happens:** Incomplete mapper/payload implementation in `countries.ts` and mixing natural keys (mutable `slug`) with doc IDs.
- **Expected Behaviour:** `pages` persists and loads cleanly; editing `slug` never collides with future creations; `emailHref` syncs when `email` changes.
- **Actual Behaviour:** All per-country subpage text overrides are silently discarded on every create/update; slug edits risk overwriting an existing country doc.
- **Steps to Reproduce:** Edit UK country -> fill `"About Eyebrow"` under Subpage Overrides -> Save -> reload Edit page -> field is blank and missing in Firestore.
- **Recommended Solution:** Map `pages` in `mapCountry`/`writePayload` (never writing `undefined`), use immutable doc IDs (`addDoc`) or treat `slug` as read-only after creation, add missing form fields, and auto-derive `emailHref`.

#### BUG-VX-03: Client-Side RBAC Missing on 10 of 14 Dashboard Modules & `PermissionMatrix` Wipes Department Inheritance
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\(dashboard)\{dashboard,employees,countries,logos,projects,services,careers,applications,blogs}/**`; `src\components\shared\permission-matrix.tsx:29-40`; `src\components\users\user-form.tsx:322-325`; `src\lib\permissions.ts:243-250`
- **Description:**
  1. `<ModuleGuard>` is only wrapped around `users`, `departments`, `approvals`, and `audit-logs`. The other 10 modules neither check `can(module, "view")` nor gate Create/Edit/Delete buttons with `can(module, "write" | "delete")`.
  2. Editing even one module override in `PermissionMatrix` initializes the remaining 13 modules to `"none"` and saves all 14 keys into `user.permissions`, causing `resolveUserPermissions` to override and erase all inherited department permissions!
- **Why It Happens:** `<ModuleGuard>` rollout stopped after RBAC system pages; `PermissionMatrix` lacks an `"inherit"` sentinel when used on `UserForm`.
- **Expected Behaviour:** Every module checks view/write/delete permissions cleanly; user-level overrides only save explicitly overridden modules while preserving department inheritance for untouched ones.
- **Actual Behaviour:** Read-only or restricted staff can open `/employees/new` or `/projects/[id]/edit` directly via URL and mutate live records; toggling one custom override on a user zeroes out all 13 other modules.
- **Steps to Reproduce:** Open `/users/[id]/edit` for an HR user -> override `blogs` to `"read"` -> Save -> inspect `admin_users/{id}.permissions` -> `employees: "none"` overwrote HR's `"full"`.
- **Recommended Solution:** Wrap all `(dashboard)` pages with `<ModuleGuard>`, gate table/form mutations on `can()`, and add `"inherit"` option inside `UserForm`'s `PermissionMatrix`.

#### BUG-VX-04: Deleted Admins Auto-Resurrect on Login & Suspended Users Retain Valid Auth Sessions
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\lib\firebase\admin-users.ts:154-249`
- **Description:** `deleteAdminUser` only deletes Firestore `admin_users/{uid}` without deleting the Firebase Auth account. When the deleted user signs back in, `ensurePrimaryAdmin` sees `!snap.exists()` and recreates `admin_users/{uid}` with `status: "active"`. Similarly, `updateUserStatus` (`suspended`/`revoked`/`inactive`) does not disable Firebase Auth (`disabled: true`), letting blocked users pass `firestore.rules` `isSignedIn()` and `/api/upload` `verifyUploadToken`.
- **Why It Happens:** Client-side Firestore mutations cannot manage Firebase Auth user states (`deleteUser` / `updateUser`).
- **Expected Behaviour:** Deleting or suspending an admin disables/deletes their Firebase Auth user server-side, and non-empty `admin_users` prevents auto-provisioning deleted accounts.
- **Actual Behaviour:** Deleted admins immediately log back in as active users; suspended users retain active Firebase tokens.
- **Steps to Reproduce:** Delete a user on `/users` -> sign in with their credentials -> `ensurePrimaryAdmin` recreates `admin_users/{uid}` as active.
- **Recommended Solution:** Move delete & status changes to authenticated server API endpoints calling `adminAuth.updateUser(uid, { disabled })` / `adminAuth.deleteUser(uid)` and stop auto-creating `admin_users` when `admin_users` already has >=1 doc.

#### BUG-VX-05: Dead `useApprovalAction` Hook, `"publish"` Ignored by `approveRequest`, Non-Atomic Apply & Management Approval Mismatch
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\hooks\use-approval-action.ts`; `src\lib\firebase\approvals.ts:219-250`; `src\app\(dashboard)\approvals\[id]\page.tsx:79`; `src\components\approvals\approval-table.tsx:138`; `src\lib\permissions.ts:86-112`
- **Description:**
  1. `useApprovalAction` is never imported anywhere — roles with `countries: "approval_required"` (`operations`, `seo`) bypass approvals and mutate `countries` directly.
  2. `approveRequest()` handles `"create"`, `"update"`, `"delete"`, **ignoring `"publish"`** (marks request `"approved"` with zero target Firestore write).
  3. Target mutation + approval status update + audit log run as separate unbatched calls.
  4. `approvals` UI checks `can(request.module, "approve")`, while `DEFAULT_DEPARTMENT_PERMISSIONS.management` sets `approvals: "full"` and `countries: "read"` — locking Management out of approving content requests.
- **Why It Happens:** Incomplete hook wiring, incomplete switch block in `approveRequest`, and inconsistent permission model (`approvals` module vs per-target-module `"approve"`).
- **Expected Behaviour:** `approval_required` actions route to pending queue; `"publish"` updates target `status: "published"` atomically in a transaction/batch; Management with `approvals: "full"` can approve requests.
- **Actual Behaviour:** Approval queue is bypassed by CRUD forms; `"publish"` approvals are no-ops; Management cannot approve department content requests.
- **Recommended Solution:** Wire `useApprovalAction` into CRUD handlers (backed by stricter `firestore.rules`), handle `"publish"` via `writeBatch` / `runTransaction`, and evaluate `can("approvals", "approve") || can(request.module, "approve")`.

#### BUG-VX-06: Audit Logs Silently Fail on `undefined` / `serverTimestamp()` Sentinels & Only Track 2 of 14 Modules
- **Severity:** Medium
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\lib\firebase\audit.ts:48-55`; `src\lib\firebase\admin-users.ts:145-146, 197`; `src\lib\firebase\approvals.ts:187`
- **Description:** `updateAdminUser`, `deleteAdminUser`, and `submitApprovalRequest` pass `undefined` values (`resourceName`, `targetDocId`) and `serverTimestamp()` inside `details` to `logAuditEvent()`. Without `ignoreUndefinedProperties`, Firestore `setDoc` throws an exception that `logAuditEvent` catches and swallows with `console.error`. All other 11 modules (`departments`, `employees`, `countries`, `logos`, `projects`, `services`, `careers`, `applications`, `blogs`, etc.) never log audits.
- **Why It Happens:** Firestore client SDK rejects `undefined` properties in objects unless stripped or configured, and `logAuditEvent` wasn't added to CMS/HR services.
- **Recommended Solution:** Recursively omit `undefined` and convert/omit `FieldValue` sentinels inside `logAuditEvent`, and emit audit events across all CRUD modules (or move sensitive writes server-side).

#### BUG-VX-07: `BlogForm` / `RichTextEditor` Draft Restore, Unsaved-Dirty, Validation & Publish Date Bugs
- **Severity:** Medium
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\components\blogs\blog-form.tsx:109-162, 360-369`; `src\components\blogs\rich-text-editor.tsx:70`; `src\lib\firebase\blogs.ts:128`; `src\hooks\use-blogs.ts:61`
- **Description:**
  1. `RichTextEditor` initializes TipTap from `value` only on mount; delayed `localStorage` draft restoration in `BlogForm` (`useEffect`) never updates editor HTML.
  2. Clicking `Cancel` leaves the `localStorage` draft key intact.
  3. `dirty` check skips `slug`, `category`, `author`, `featuredImage`, and SEO fields.
  4. `save()` runs `schema.safeParse` without RHF `trigger()`, suppressing inline validation errors.
  5. `blogs.ts:updateBlogStatus(id, "published")` overwrites existing `publishedAt` with today's date, conflicting with `useBlogs.ts` which preserves existing `publishedAt`.
- **Recommended Solution:** Sync TipTap content cleanly on external draft restore, clear `draftKey` on confirmed cancel, use RHF `isDirty` + `trigger()`, and preserve original `publishedAt` unless unset.

#### BUG-VX-08: `Employee` Edit Retains Old Uncropped Photo & Stale `verificationUrl` + Timezone Shift on `joinedDate`
- **Severity:** Medium
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\lib\firebase\employees.ts:141-156`; `src\components\employees\employee-form.tsx:89`
- **Description:** Editing an employee photo updates `profilePhoto` without updating/clearing `profilePhotoOriginal` or `photoCrop`, causing `IdCardDialog` -> `PhotoAdjuster` to crop the old original photo. `verificationUrl` baked at creation time (`http://localhost:3000/verify/...` if run locally) never updates on edit. `new Date(values.joinedDate).toISOString()` shifts date by 1 day in negative-UTC offsets.
- **Recommended Solution:** Reset `profilePhotoOriginal` and `photoCrop` when `profilePhoto` changes, compute verify URLs from canonical domain dynamically or refresh on save, and store ISO `YYYY-MM-DD` date strings.

#### BUG-VX-09: `ProjectForm` Missing `return;`, `CareerForm` Type Switch, `LogoForm` Validation, `departments` Cached Failure
- **Severity:** Medium / Low
- **Affected File & Location:** `src\components\projects\project-form.tsx:98-100`; `src\components\careers\career-form.tsx:220`; `src\components\logos\logo-form.tsx:113-140, 266-270`; `src\lib\firebase\departments.ts:131-159`
- **Description:**
  - `ProjectForm`: checks `if (values.status === "published" && !values.image) { toast.error(...); }` **without `return;`**, still publishing image-less projects.
  - `CareerForm`: switching Internship (`employmentType === ""`) to Job renders visual `"Full-time"` via fallback without calling `setValue("employmentType", "Full-time")`, saving `""`.
  - `LogoForm`: permits `!isGlobal` with empty `countries[]` (never shown anywhere), and auto-fills `altText` after the 1st character only.
  - `departments.ts`: module-level `seedPromise` caches rejections permanently per session if first pre-auth read fails (`seedPromise = null` never reset in `catch`).
- **Recommended Solution:** Add `return;` in `ProjectForm`, set `employmentType` on `"Job"` switch, validate non-empty `countries` when `!isGlobal`, and clear `seedPromise` on failure.

---

### 2.3 Website 1 VIT Admin Bugs (`Vivexa-main` `/secure-admin/*`, APIs & `VIT_adminPanel`)

#### BUG-VIT-01: `/secure-admin/verify` Broken Certificate Field Mapping
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\secure-admin\verify\page.tsx:90-165` vs `src\lib\vit\certificateService.ts:40-55`
- **Description:** Internal `/secure-admin/verify` reads `result.courseName`, `result.imageUrl`, `result.pdfUrl`, `result.email`, `result.phone`, and `result.completionDate`. Meanwhile `issueCertificate()` saves `course`, `certificateImage`, `certificatePdf` (with no `email`, `phone`, or `completionDate`).
- **Expected Behaviour:** Searching an issued `VIT-YYYY-XXX` certificate shows course name, issue date, preview image, and download link.
- **Actual Behaviour:** Displays blank course, `"Invalid Date"`, missing image/PDF, and no PDF button for every generated certificate.
- **Recommended Solution:** Normalize field reads (`result.course || result.courseName`, `result.certificateImage || result.imageUrl`, `result.certificatePdf || result.pdfUrl`, `result.issueDate || result.completionDate`).

#### BUG-VIT-02: Non-Super-Admin Fee Payment Approvals Skip Receipts, Emails & Notifications
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\secure-admin\fees\page.tsx:275-286` vs `src\lib\vit\approvalService.ts:199-221`
- **Description:** When a regular `Admin` submits a fee installment payment (`!isSuperAdmin`), `fees/page.tsx` creates an `approval_requests` (`fee_modification`) entry and exits. When a `Super Admin` approves it in `approvalService.ts`, `executeApprovalAction` updates `student_fees` and `syncStudentFeeMirror`, completely skipping `receipts/{receiptNo}`, receipt number increment, Resend receipt email, student `fee_receipt` notification, and `fee_updated` audit log.
- **Recommended Solution:** Either execute approved fee modifications through a server API route that runs the full receipt/email/notification/audit pipeline, or extract a shared fee-payment helper called on approval.

#### BUG-VIT-03: 2nd Admission for Existing Student Breaks `paymentStatus`, `installments`, Student App Mirror & Rollback
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\api\admin\admissions\route.ts:426-444, 628-634`; `src\app\secure-admin\fees\page.tsx:532`
- **Description:** Enrolling an existing student in a 2nd course increments `student_fees` amounts without updating `paymentStatus` (e.g., stays `"Paid"` even when `remainingFee > 0`, hiding the `"Add Payment"` button on `fees/page.tsx:532`!), skips appending to `installments[]`, skips `syncStudentFeeMirror()` (`students/{id}/fees/current`), and skips updating `students/{id}.stats.pendingFee`. Furthermore, failure rollback at L628-634 only deletes the Auth user and leaves orphaned Firestore docs/counters.
- **Recommended Solution:** Recalculate `paymentStatus`, append initial installment, sync `students/{id}/fees/current` and `stats.pendingFee`, and execute multi-doc creation cleanly / clean up Firestore docs in rollback.

#### BUG-VIT-04: Editing an Admission Wipes `batch`, `courseDuration`, `address`, `city`, `state`, `notes` & Parameter-Override IDOR
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\secure-admin\admissions\page.tsx:273-294, 680-693, 807-815`; `src\app\api\admin\admissions\[admissionId]\route.ts:32, 42, 98-103`
- **Description:**
  1. `openEditAdmission` does not bind `defaultValue` from `editingAdmission` onto `batch`, `courseDuration`, `address`, `city`, `state`, or `notes` fields; submitting `PATCH` sends `""` and clears existing fields in both `admissions` and `students`.
  2. Server `PATCH` takes `body.studentId || existing.studentId` (allowing caller override to another student doc), writes `body.email` into both `admissions.email` (normally synthetic `vit...@vivexatech.in`) and `students.personalEmail`, and updates `course`/`batch` without syncing `enrollments`, `enrolledCourses`, `batches`, or `student_fees`.
- **Recommended Solution:** Hydrate edit form defaults for every edited field or omit unchanged fields; force server `existing.studentId`; separate `personalEmail` from login email.

#### BUG-VIT-05: Missing Firestore Rules for `banners`, `discounts`, `notices`, `live_classes` & Trainer RBAC Contradiction
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\VIT_adminPanel\firestore.rules:10, 179-200, 328`; `Vivexa-main\src\lib\vit\rbac.ts:57`
- **Description:**
  1. `banners`, `discounts`, `notices`, `live_classes`, and `live_class_secrets` are omitted from `VIT_adminPanel/firestore.rules`, hitting default deny (`L328`) and breaking `/secure-admin/banners`, `/secure-admin/discounts`, `/secure-admin/notices`, and public hooks (`useBanners`, `useNotices`).
  2. `rbac.ts` grants `Trainer` (`Teaching Team`) `manage_tests`, **but `firestore.rules:179-200` restricts writes to `isAdminNotTrainer()`** — rejecting all Trainer test edits with `permission-denied`.
  3. `firestore.rules:10` looks up `users/$(request.auth.token.email)` by document ID while APIs store lowercased email IDs — any Auth user with mixed-case email fails rule checks.
- **Recommended Solution:** Add rules for `banners`, `discounts`, `notices`; allow Trainers on assigned-course tests or align `rbac.ts`; normalize emails cleanly or store by `uid` / custom claims.

#### BUG-VIT-06: Converting Mobile App Enquiries (`app_*`) Always Fails & `fees/[studentId]` Wastes Receipt Numbers on View
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\secure-admin\admission-enquiries\page.tsx:191`; `src\lib\vit\inquiryService.ts:178-182`; `src\app\secure-admin\fees\[studentId]\page.tsx:65-129`
- **Description:**
  1. Clicking Convert to Admission on a merged mobile app enquiry (`app_*`) routes to `?fromInquiry=app_XYZ`, but `getInquiryById` only queries `institute_inquiries/{id}`, throwing `"Inquiry not found."`.
  2. Opening `"View / Download Invoice"` on `fees/[studentId]` calls `await generateReceiptId()` on every click, permanently burning `metadata/receipt_counter_${year}` IDs without creating a `receipts` document.
- **Recommended Solution:** Detect `app_` prefix in `getInquiryById` and fetch `course_enquiries`; read existing `receipts` docs or use a non-mutating preview ID until payment creation.

#### BUG-VIT-07: Recording Delete Returns 404 When `cloudinaryPublicId` Empty + `approvalService.student_delete` Orphans Auth User
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\Vivexa-main\src\app\api\admin\recordings\delete\route.ts:17-20`; `src\lib\vit\recordingAdminService.ts:29-42`; `src\lib\vit\approvalService.ts:163-198`
- **Description:**
  1. `deleteRecordingFromFirestoreAdmin` deletes `recordings/{id}` then returns `cloudinaryPublicId`; if empty/null, `route.ts` responds `HTTP 404` even though it just deleted the document!
  2. Super-Admin-approved `student_delete` runs client-side in `approvalService.ts`, removing Firestore subcollections & docs while leaving Firebase Auth active (unlike `DELETE /api/admin/students/[studentId]`).
- **Recommended Solution:** Return `{ found: true, cloudinaryPublicId }` separately from existence check in recording deletion; execute approved student deletions via server API `DELETE /api/admin/students/[studentId]`.

#### BUG-VIT-08: Multiple Inconsistent Student IDs, Race Conditions & Orphaned Child Records Across VIT CRUD
- **Severity:** High / Medium
- **Affected File & Location:** `certificates/generate/page.tsx:169-191`; `certificates/page.tsx:51-55`; `tests/page.tsx:80-97, 114`; `tests/[testId]/page.tsx:220`; `fees/page.tsx:163-237, 401-406`; `materials/page.tsx:113-121`; `batches/page.tsx:99-103`; `{discount,notice,banner}Service.ts`
- **Description:**
  - `certificates/generate` computes next ID via `limit(1)` query instead of `generateCertificateId()` transaction; deleting a certificate leaves `students/{id}/certificates/{cid}` & `stats.certificates` intact.
  - Creating a test with an existing `testId` executes `setDoc(..., { questions: [] }, { merge: true })`, wiping all existing questions; test editor uses free-text `correctAnswer` input that fails strict equality grading on case/whitespace mismatch; deleting tests/assignments/courses/fees leaves orphaned child docs/mirrors.
  - Manual fee creation on `fees/page.tsx` bypasses `validateFeePayment` (allows negative balance) and emits no receipt.
  - `discountService`/`noticeService`/`bannerService` `clean()` drops empty fields so cleared optional fields (e.g., `expiryDate`, `usageLimit`) can never be removed on edit.
  - Student IDs vary across `VIT{YY}{NNN}`, `ST{NNNN}`, `ST{NNN}`, and placeholder typo `STO02`.
  - Editing study material clears `topicId`; changing batch trainer leaves stale `assignedBatchIds` on old trainer.
- **Recommended Solution:** Standardize transactional ID helpers, validate existence before creating IDs, select `correctAnswer` from option index/dropdown, write explicit `null`/`deleteField()` on cleared fields, and wrap deletes in server cascade handlers.

#### BUG-VIT-09: `RoleGuard` Pre-Redirect Frame Leak, `NotificationService` 404 Link & Admin API `.doc(email)` Mismatch
- **Severity:** Medium
- **Affected File & Location:** `src\components\admin\RoleGuard.tsx:13-21`; `src\lib\vit\notificationService.ts:61`; `src\app\api\admin\{auth\change-password,users\[userId],users\[userId]\reset-password}\route.ts`
- **Description:**
  - `RoleGuard` runs redirect in `useEffect`, rendering protected children (`audit-logs`, `approvals`) for 1 frame and launching unauthorized Firestore subscriptions before redirect.
  - `notificationService.ts:61` writes `route: "/profile/fee"` for fee receipts, which 404s in `Vivexa-Institude-of-Technology` (`/portal/fees`).
  - Admin user/password routes call `.doc(emailKey)` instead of querying `where("email", "==", emailKey)` like `verifyAdminRequest.ts`.
  - `POST /api/student/grade-test` runs non-transactionally (double submission race) and omits `OPTIONS` CORS preflight handler while `next.config.ts` declares `Allow-Methods: POST, OPTIONS`.
  - `testAssignmentService.ts:69-74` omits `marks` from `questionItems` (forcing 1 mark per question during grading).

---

### 2.4 Website 1 Public & Student/Staff Portal Bugs (`Vivexa-Institude-of-Technology`)

#### BUG-PORTAL-01: Live Classes Incompatible With `Vivexa-main` YouTube Mode & Early End Fails Until `endTime`
- **Severity:** Critical
- **Affected File & Location:** `lib/liveClasses/serialize.ts:46`; `lib/liveClasses/service.ts:242-244, 268, 282-284`; `lib/liveClasses/status.ts:25-47`; `lib/liveClasses/access.ts:44-47`
- **Description:**
  1. `Vivexa-main` (`/api/admin/live-classes`) **only** creates YouTube live classes (`playbackMode: "youtube"`). Website 1 `serialize.ts:46` coerces every mode except `"legacy"` to `"secure"`, `access.ts` checks `courseId` (ignoring `courseIds[]`), and `service.ts` blocks live playback (no `streamId`) and calls Cloudflare Stream `/stream/{id}/token` on recordings (500 error). `mux.ts` is also a non-functional stub that throws on all methods.
  2. `computeClassroomStatus` (`status.ts:26`) checks `storedStatus === "cancelled"` **but never `storedStatus === "completed"`**! Calling `POST .../end` leaves `uiStatus` as `"waiting_for_teacher"` until `endTime` passes.
- **Recommended Solution:** Support `playbackMode: "youtube"` + `youtubeVideoId` + `courseIds[]` in `Vivexa-Institude-of-Technology` (or restore Cloudflare Stream creation in `Vivexa-main` if HLS is desired), and check `if (storedStatus === "completed")` in `status.ts`.

#### BUG-PORTAL-02: Exam Player Empty Answers State, Timer Reset & Wrong `testDocId`
- **Severity:** Critical
- **Affected File & Location:** `app/portal/exams/[testId]/page.tsx:11-14`; `lib/gradeTestApi.ts:4-12`
- **Description:** `[testId]/page.tsx` initializes `answers` (`[]`) and `seconds` (`30*60`) once before `usePortalData()` finishes loading; `answers` never resizes to `questions.length`, so radio clicks (`answers.map(...)` on `[]`) save zero selections! Timer `useEffect` depends on `[seconds, submit]` (where `submit` depends on `answers`), resetting the interval on every click. Submission sends `test.instituteTestId ?? test.id`, whereas `/api/student/grade-test:50` looks up `students/{id}/tests/{testDocId}` by doc ID (`test.id`).
- **Recommended Solution:** Initialize `answers` & `seconds` when `test` loads, use a stable `useRef`/single timer effect, and submit `test.id` as `testDocId`.

#### BUG-PORTAL-03: Staff Portal Lockout (`staff/{uid}` vs `users/{email}`), Non-Persistent SEO Tool & Broken Client Env Check
- **Severity:** High
- **Affected File & Location:** `lib/portalAuth.ts:120`; `lib/liveClasses/access.ts:78`; `context/PortalAuthContext.tsx:34`; `app/portal/staff/layout.tsx:10`; `app/portal/staff/seo/page.tsx:194-220`; `lib/analyticsConfig.ts:19`
- **Description:** Admin accounts created in `Vivexa-main` live in `users/{email}` with roles `"Super Admin" | "Admin" | "Trainer" | "Teaching Team"`, whereas Website 1 `requireStaff` looks in `staff/{uid}` (`STAFF_ROLES` also omits `"super admin"`, `"trainer"`, `"teaching team"`), and `PortalAuthContext` only reads `students` where `uid == current.uid` — locking teachers/admins out on the client even if server API passes! Additionally, `staff/seo/page.tsx` saves route SEO edits strictly to temporary React state and reads server-only `GOOGLE_PAGESPEED_API_KEY` inside a `"use client"` component (always `"Not Set"`).
- **Recommended Solution:** Unify staff resolution against `users` (`where("uid", "==", ...)` / `where("email", "==", ...)`) and roles, add server persistence (e.g., `appConfig/seo`) for SEO edits, and expose config flags via server component props / API.

#### BUG-PORTAL-04: Public Course Cards 404, Broken `?course=` Prefill, Dead Syllabus Button & Attendance Hook Breakage
- **Severity:** High
- **Affected File & Location:** `app/courses/CoursesClient.tsx:160, 182`; `app/(public)/courses/[slug]/page.tsx:52`; `app/admissions/AdmissionClient.jsx:40-49, 475-477`; `hooks/useStudentPortalData.ts:52, 62, 84`
- **Description:**
  - `CoursesClient` links Firestore courses to `/courses/${course.id}` (e.g., `VXC-001` or `DCA`), while `courses/[slug]/page.tsx` only matches 10 lowercase `DETAILED_COURSES` slugs and returns `notFound()`.
  - `AdmissionClient` never reads `?course=` search param passed by links, sets mismatched short names from card clicks, and renders a no-op `"View Complete Syllabus"` `<button>`.
  - `useStudentPortalData.ts:62` reads only `snap.docs[0]` from `students/{id}/attendance`, failing whenever day-level docs (`${batchId}_${date}` lacking `present`/`absent` arrays) sort first ahead of monthly rollups (`${courseId}_${YYYY-MM}`).
- **Recommended Solution:** Map/render dynamic Firestore courses cleanly on `/courses/[slug]` (or match slug normalized), wire `useSearchParams()` + syllabus `<Link>`, and read/merge monthly rollup attendance docs explicitly.

#### BUG-PORTAL-05: `ClassroomPlayer` `hls.js` Restart Loop, `ClassesPage` `undefined` Crash & `VerifyClient` Edge Cases
- **Severity:** Medium
- **Affected File & Location:** `components/portal/ClassroomPlayer.tsx:78`; `app/portal/live-classes/[id]/page.tsx:120`; `app/portal/classes/page.tsx:27, 47-49`; `app/verify/VerifyClient.jsx:37-40, 83-137, 288`; `app/api/portal/recordings/route.ts:101`; `app/portal/fees/page.tsx:15`; `app/(public)/delete-account/page.tsx:14-24`
- **Description:** Inline `onOffline` triggers `hls.js` destroy/recreate on every parent state update; `ClassesPage` passes `undefined` metadata on leave submission causing Firestore SDK throw; `VerifyClient` doesn't uppercase `?id=`, fails CORS canvas PDF rendering, ignores `certificatePdf` URL & `status`, and breaks date parsing; `/api/portal/recordings` ignores `enrolledCourses[].batchId`; `portal/fees` computes historical receipts using current balances; `delete-account` lacks `try/catch`; `DELETE /api/admin/live-classes/[id]` orphans Cloudflare Live Inputs.
- **Recommended Solution:** Stabilize `onOffline` via `useRef`, sanitize undefined fields on leave requests, read `certificatePdf` + check `status === "Verified"` in `VerifyClient`, and wrap `delete-account` in error handling.

---

### 2.5 Website 2 Public Corporate Site Bugs (`vivexatech`)

#### BUG-PUB-01: Every `/blog/[slug]` and `/[country]/blog/[slug]` Page Returns 404 Under Firestore Rules
- **Severity:** Critical
- **Affected File & Location:** `d:\vivexa tech\vivexatech\lib\blogs.ts:97-110` vs `d:\vivexa tech\Vivexa-main\firestore.rules:51-55`
- **Description:** `getPublicBlog(slug)` runs `query(collection(getDb(), "blogs"), where("slug", "==", slug))` **without `where("status", "==", "published")`**. Because `Vivexa-main/firestore.rules:53` allows unauthenticated `list` only when `isPublished()` is provable (`resource.data.status == "published"`), Firestore rejects every blog detail query with `permission-denied`, caught by L106 returning `null` -> `notFound()` (404).
- **Recommended Solution:** Add `where("status", "==", "published")` to `getPublicBlog(slug)`.

#### BUG-PUB-02: Hardcoded `SUPPORTED_COUNTRY_SLUGS`, Broken International Links & CountrySelector Missing on Error/Loading
- **Severity:** High
- **Affected File & Location:** `d:\vivexa tech\vivexatech\middleware.ts:24-33, 42, 88-97`; `app/components/CountryLandingView.tsx:44, 116, 169, 197, 224, 260, 398`; `app/components/Hero.tsx:101, 118`; `app/not-found.tsx`; `app/{team,careers,careers/apply/[id]}/loading.tsx`
- **Description:**
  1. `middleware.ts` hardcodes `uk, us, ca, au` and `GEO_MAP`, so newly published countries in `Vivexa-main` never geo-redirect or set cookies (`/?country=uk` is also ignored).
  2. `CountryLandingView` and `Hero` emit unlocalized `/about`, `/work`, `/services`, `/contact`, `/projects/...` links on `/uk`, `/us`, `/ca`, `/au`, bouncing visitors back to India/INR pages.
  3. Loading and 404 boundaries pass empty `countries` to `PageShell`, hiding `CountrySelector`.
- **Recommended Solution:** Wrap every internal link in `localizeHref(..., country.slug)`, handle `/?country=` queries in middleware, read supported countries dynamically (or sync edge config), and supply fallback countries to loading/not-found shells.

#### BUG-PUB-03: Fake Newsletter Form, Turnstile Client-Navigation & Hydration Bug, Career Indian-Only Phone Validation
- **Severity:** High / Medium
- **Affected File & Location:** `app/components/Footer.tsx:234-256`; `app/components/FormGuard.tsx:15, 18-26`; `app/api/careers/apply/route.ts:60, 86-99`; `app/components/views/{CareerApplyView,CareersView}.tsx`; `lib/inquiries.ts:15`
- **Description:**
  - `Footer.tsx` newsletter only toggles React state `setSubscribed(true)` and discards the submitted email (contradicting `PrivacyView.tsx:28`).
  - `FormGuard` uses `Date.now()` in initial `useState` (SSR hydration mismatch) and aborts script loading when `<script data-turnstile>` already exists, leaving subsequent client-navigated forms without a rendered Turnstile widget.
  - `/api/careers/apply` hardcodes `normalizeIndianPhone()` on international `/uk|/us|/ca|/au` routes and uploads resumes to Cloudinary *before* checking/saving to Firestore (orphaning files on Firestore failure).
  - `/api/contact` discards `country` instead of saving it to `contactInquiries`.
- **Recommended Solution:** Implement real `/api/newsletter` persistence, reset/render Turnstile via `useEffect` widget lifecycle + client `startedAt` effect, use country-aware phone validation on international careers, and persist DB record after or with rollback cleanup.

#### BUG-PUB-04: Double Brand Suffix `<title>`, Hardcoded `en-IN` Schema, Unused Static Files & Boundary Mismatch
- **Severity:** Medium / Low
- **Affected File & Location:** `app/layout.tsx:40, 81`; 10 route `page.tsx` files (`blog`, `work`, `projects/web-design/[slug]`, `services/[slug]` + `[country]/*`); `lib/schema.ts:47, 64, 91`; `app/robots.ts:10`; `app/sitemap.ts`; `app/[country]/page.tsx:29`; `app/api/contact/route.ts` vs `firestore.rules:87-88, 116-117`
- **Description:** 10+ routes produce `<title>... | Vivexa Tech · Vivexa Tech</title>` due to missing `absoluteTitle: true`; `<html lang="en-IN">` and JSON-LD `inLanguage: "en-IN"` + Gurugram `areaServed` apply to `/uk`/`/us`/`/ca`/`/au`; `robots.ts` doesn't disallow `/*/careers/apply/`; `sitemap.ts` lacks `revalidate` (frozen at build); `route.ts` allows `name.length === 120` / `email.length === 200` whereas `firestore.rules` enforces strictly `< 120` / `< 200`; `Vivexa-main` never triggers `/api/revalidate`.

---

## 3. Functional Analysis

### 3.1 Verification Matrix by Status

| Subsystem / Feature | Status | Detailed Classification & Gaps |
|---|---|---|
| **Unified Switcher & Overview (`/`, `/global-settings`, `/api/system/status`)** | **Verified Working (with Minor Gaps)** | Correctly separates `"vit"`/`"vit-admin"` and `"vivexa"`/`"vivexa-admin"`, displays live KPI counts when signed into each Firebase tenant, verifies Cloudinary creds. *Gaps:* `/api/system/status` is unauthenticated; `isolated` skips cross-pair checks. |
| **Website 2 Content CRUD (`employees`, `projects`, `services`, `logos`, `careers`, `applications`, `blogs`)** | **Partially Working** | Full Firestore CRUD + Cloudinary uploads + ID card SVG/PDF export work when used by authorized staff. *Gaps:* 10/14 routes lack `<ModuleGuard>`, `BlogForm` draft restore fails to sync TipTap, `ProjectForm` publishes without image, `CareerForm` switch bug, zero audit logging, `Employee` missing `linkedin`/`endDate`. |
| **Website 2 Countries CMS (`countries`)** | **Partially Broken** | Basic hero/currency/contact/SEO save, **but `pages` subpage overrides are dropped on save**, slug edits risk doc-ID collision, `emailHref` goes stale, and `vivexatech` `middleware.ts` ignores newly added country slugs. |
| **Website 2 RBAC, Users, Approvals & Audits** | **Broken / Insecure** | `resolveUserPermissions` & conflict-of-interest checks exist in logic, **but** `/api/vivexa/admin/users` is wide open, `firestore.rules` uses `isSignedIn()`, `PermissionMatrix` wipes inherited perms, `useApprovalAction` is dead, `"publish"` is ignored, deleted admins resurrect, and audit logs drop `undefined`/`serverTimestamp()` values. |
| **Website 2 Contact Inquiries (`contacts` / `contactInquiries`)** | **Missing in Admin** | Rules, constants, and `vivexatech` writer work, **but UI/service/nav in `Vivexa-main` do not exist**. |
| **Website 1 Admissions, Stacked Discounts & Invoices** | **Partially Broken** | New student creation (`VIT{YY}{NNN}`), Auth creation, UPI QR, stacked discount calc, and first receipt work. **Broken:** 2nd course admission breaks `paymentStatus`/mirrors; edit form wipes `batch`/`duration`/`address`; converting `app_*` enquiry fails; `fees/[studentId]` burns receipt IDs on view; manual fee entry skips validation/receipts. |
| **Website 1 Approvals & Student Deletion** | **Partially Working / Flawed** | Non-Super-Admin requests queue cleanly, **but** approved `fee_modification` omits receipts/emails/notifications and approved `student_delete` orphans the Firebase Auth account. |
| **Website 1 Academics (`courses`, `categories`, `batches`, `attendance`, `holidays`, `leaves`, `materials`)** | **Verified Working (with N+1 & Cascade Gaps)** | Attendance marking + holiday blocking + CSV course import + leave approvals work. *Gaps:* Attendance recalculates O(N×M); deletes orphan children; editing materials drops `topicId`; cleared fields on notices/discounts/banners cannot save; `assignments` has create-only UI. |
| **Website 1 Certificates & Verification** | **Partially Broken** | 3-check eligibility and 3508×2480 PNG+PDF issuance work on `/secure-admin/certificates/generate` (with ID race & un-decremented delete), **but `/secure-admin/verify` is broken** due to mismatched field names. |
| **Website 1 Tests, Question Bank & Auto-Grading** | **Partially Working / Insecure** | Test creation, bank sync, CSV import/export, assignment, and grading API work for single-mark tests when doc ID matches. *Broken/Insecure:* `correctAnswer` sent to student client; multi-mark `marks` omitted from `questionItems`; portal exam page breaks on initial load & passes wrong ID; Trainer blocked by `firestore.rules`. |
| **Website 1 Live Classes & Recordings (Cross-App)** | **Broken Between Admin & Portal** | Admin creates YouTube live classes (`live_classes`), while Student Portal only plays Cloudflare Stream HLS; ending class early in portal doesn't transition until `endTime`; `/api/portal/recordings` in admin is unauthenticated; Cloudflare webhook is fail-open without HMAC; `mux.ts` is stubbed. |
| **Website 1 Public Site & Staff Portals (`Vivexa-Institude-of-Technology`)** | **Partially Working** | Public static pages, 11 Gurugram local SEO pages, FAQs, and `VerifyClient` mostly work. *Broken:* dynamic Firestore `/courses/${id}` links 404, `?course=` prefill broken, NAP/address conflicts, Staff portal locked out via `staff/{uid}`, Staff SEO editor non-persistent. |
| **Website 2 Public Site (`vivexatech`)** | **Partially Broken** | SSR fallbacks, service/work views, Turnstile/honeypot `/api/contact` & `/api/careers/apply` mostly work. *Broken:* `/blog/[slug]` 404s under rules, `/uk|/us|/ca|/au` links drop country prefix, newsletter is fake UI, double `<title>` suffix, `/api/revalidate` unauth. |

### 3.2 Incomplete Workflows, Missing Validations, Navigation & Data Handling Summary
- **Incomplete Workflows:** Website 2 `approval_required` interception (`useApprovalAction`); Website 2 `contactInquiries` triage; VIT Assignments grading/submission review; `Vivexa-main` -> `vivexatech` `/api/revalidate` webhook trigger; Staff SEO database persistence; Newsletter signup persistence.
- **Missing Validations:** Email/status/password schema on `POST /api/vivexa/admin/users`; MIME/magic-byte check on `POST /api/upload` and lenient `||` logic on `/api/careers/apply` resume upload; `^https?://` scheme validation on `careerApplications` URLs; server-side fee/discount verification in `/api/admin/admissions`; reCAPTCHA `action`/`hostname` validation in `Vivexa-Institude-of-Technology`; test existence/ID collision checks on `/secure-admin/tests`.
- **Broken Navigation:** `/applications` checked against `"careers"` module in Website 2 sidebar; `/secure-admin/enquiries` stale redirect stub linked from `RoleDashboard`; `/profile/fee` 404 link in VIT fee notifications; `/courses/${course.id}` 404 for Firestore courses on Website 1 public site; `/uk|/us|/ca|/au` internal links reverting to India root on `vivexatech`; `/not-found.tsx` in `Vivexa-main` redirecting VIT users to Website 2 `/dashboard`.
- **Explicitly Unverified Claims (Static Audit Boundary):** Actual deployed Firebase Console authentication settings (whether public email/password registration is disabled), actual live Firestore composite indexes currently provisioned in Firebase Console, live Cloudflare Stream / Resend / YouTube API key validity, and production Vercel/hosting edge header normalization (`x-forwarded-for`, `cf-ipcountry`) could not be verified from repository source alone.

---

## 4. Frontend Audit

### 4.1 Component Architecture & Dual UI Paradigm
- **Unified Admin (`Vivexa-main`):** Co-hosts two disparate UI component conventions under `src/components/`:
  - **Website 2 / Shell:** Lowercase shadcn/Radix UI primitives (`button.tsx`, `card.tsx`, `dialog.tsx`, `alert-dialog.tsx`, `select.tsx`, `tabs.tsx`, etc.) styled with semantic CSS variables (`--primary: #0f766e` teal, `--background: #f6f7f9`), `Manrope` body, `Outfit` display headings, and Framer Motion transitions.
  - **Website 1 (VIT) Ported Modules:** PascalCase modal/table wrappers (`AdminModal.tsx`, `ConfirmDialog.tsx`, `DataTable.tsx`, `PageHeader.tsx`, `Pagination.tsx`) consuming `src/lib/vit/theme.ts` (`--vit-primary: #6c3ce9` indigo/violet).
  - *Legacy UI Dead Weight:* `src/components/layout/sidebar.tsx` (270 lines) and `src/components/admin/{Sidebar,Header}.tsx` remain unused after `UnifiedShell`/`UnifiedSidebar` replaced them.
- **Website 1 Public & Portal (`Vivexa-Institude-of-Technology`):** Mixes legacy `.jsx` client views (`AboutClient.jsx`, `AdmissionClient.jsx`, `ContactClient.jsx`, `VerifyClient.jsx`, `Header.jsx`, `Footer.jsx`) with TypeScript portal & SEO views, locking `color-scheme: light only` in `app/globals.css`.
- **Website 2 Public (`vivexatech`):** Clean RSC-first architecture delegating UI to `app/components/views/*` with shared `PageShell` -> `Header`/`Footer` and Tailwind `@theme inline` design tokens (`#f3f1ec` warm cream canvas, `#07101c` navy, `#00c2e0` cyan accent, `Sora` headings, `Geist` body).

### 4.2 Routing & Navigation
- **Unified Scope Resolution (`src/lib/sites.ts:49-60`):** `resolveAdminScope` cleanly distinguishes `/global-settings`, `/secure-admin/*`, `/`, and Website 2 `(dashboard)/*` paths, mounting separate auth guards inside `(dashboard)/layout.tsx` (`AuthGuard`) and `secure-admin/layout.tsx` (`ProtectedRoute` + `RoleGuard`).
- **Broken Navigation:**
  - `UnifiedSidebar:131` checks `"careers"` instead of `"applications"` for `/applications`.
  - `UnifiedSidebar:145-156` double-highlights `"Employees"` + `"Add Employee"` on `/employees/new` and `"Articles"` + `"Write Article"` on `/blogs/new`.
  - `src/app/not-found.tsx:10` hardcodes `/dashboard`, misrouting broken `/secure-admin/*` URLs into Website 2 login.
  - `RoleDashboard.tsx:205` links quick actions to `/secure-admin/enquiries` (a redirect stub) instead of `/secure-admin/admission-enquiries`.
  - `Vivexa-main` VIT `notificationService.ts:61` sends `/profile/fee` routes (404 on Website 1 `/portal/fees`).
  - `Vivexa-Institude-of-Technology`: `CoursesClient.tsx` links `/courses/${course.id}` which 404s against 10 lowercase `DETAILED_COURSES` slugs; `HomeClient.tsx:601` `"Learn More"` buttons all route to `/courses` instead of individual courses; `/admissions?course=...` is ignored by `AdmissionClient.jsx`.
  - `vivexatech`: `CountryLandingView.tsx` and `Hero.tsx` emit bare `/about`, `/work`, `/services`, `/contact`, `/projects/...` links without `localizeHref()`, breaking country context on `/uk`, `/us`, `/ca`, `/au`. Also `/[country]/projects` renders duplicate work content while root `/projects` permanently redirects to `/work`.

### 4.3 State Management
- **Dual Auth Contexts (`Vivexa-main/src/app/layout.tsx`):** `VivexaAuthProvider` and `VitAuthProvider` listen to independent named Firebase Auth instances (`"vivexa"` and `"vit"`), allowing simultaneous independent sign-ins. However, `RoleGuard` (`src/components/admin/RoleGuard.tsx:13-21`) triggers `router.replace` inside `useEffect`, rendering protected components and launching unauthorized `onSnapshot` subscriptions for 1 frame before navigation.
- **Website 1 Portal State (`Vivexa-Institude-of-Technology`):** `PortalDataProvider` (`useStudentPortalData.ts`) keeps 14 real-time `onSnapshot` listeners active across all portal routes regardless of page needs. `loaded >= 14` counts cumulative callbacks rather than distinct listener completions. `[testId]/page.tsx` fails to synchronize `answers` array when `usePortalData()` finishes loading asynchronously.
- **Website 2 Local Storage & Drafts:** `BlogForm` uses 8s `localStorage` autosave (`vivexa-blog-draft-{id|new}`), which fails to update TipTap after mount and isn't cleaned on Cancel. `WebsiteSwitcher` stores `vivexa_unified_last_scope` without any reader.

### 4.4 Forms & Validation
- **Website 2 Forms (`Vivexa-main`):** Combine `react-hook-form` + `zod`, yet `BlogForm` calls `schema.safeParse` manually (bypassing RHF inline field errors), `ProjectForm` logs a toast without `return;` on missing cover images, `LogoForm` allows non-global logos with zero target countries, and `CareerForm` retains empty `employmentType` when switching Internship -> Job.
- **VIT ERP Forms:** `admissions/page.tsx` edit modal fails to populate `defaultValue` on 6 inputs (wiping data on PATCH); `fees/page.tsx` manual creation omits `validateFeePayment`; `tests/[testId]/page.tsx` uses free-text `correctAnswer` input instead of selecting an option key/index; `admissions`, `courses`, `categories`, `certificates`, `users`, `fees` mix browser-blocking `alert()` / `window.confirm()` dialogs with custom `ConfirmDialog` & `ToastContext`.
- **Public Forms (`vivexatech` & `Vivexa-Institude-of-Technology`):** `FormGuard.tsx` (`vivexatech`) causes React SSR hydration mismatch via `Date.now()` in `useState` and fails to re-render Turnstile widgets after client-side navigation. `CareerApplyForm` enforces Indian 10-digit phones even on international country routes. `AdmissionClient.jsx` & `ContactClient.jsx` execute Google reCAPTCHA v3 properly on submit.

### 4.5 Loading States, Error Handling, Responsiveness, Accessibility & SEO
- **Loading States & Layout Shift:** `DashboardSkeleton` (4 cards in `xl:grid-cols-4`) mismatches `DashboardPage` (8 cards in `xl:grid-cols-3`). `vivexatech` loading/404 pages omit `countries` prop, hiding `CountrySelector`. `Vivexa-Institude-of-Technology` `HomeClient.tsx` swaps static Hero cleanly *after* `bannersLoading` finishes, causing visible above-the-fold CLS.
- **Error Handling:** `Vivexa-main` `users/new/page.tsx` swallows API failures into creating orphan Firestore docs; `audit.ts` silently catches `Unsupported field value: undefined`; `vivexatech` API routes expose raw internal error strings (`RESEND_API_KEY`, Cloudinary hints) in `500` JSON.
- **Responsiveness:** In `Vivexa-main` VIT routes, wide tables on `tests/page.tsx`, `classes/page.tsx`, `tests/question-bank/page.tsx`, `assignments/page.tsx`, `holidays/page.tsx`, and `categories/page.tsx` lack `.admin-table-scroll` horizontal scroll wrappers, overflowing mobile viewports. ID card `.textField` (`id-card.module.css:56`) clips/overflows horizontally on long employee names/titles.
- **Accessibility & Contrast:**
  - `Vivexa-main/src/app/globals.css` has light-only `:root` tokens without `.dark` support, yet multiple components (`approval-table.tsx`, `audit-table.tsx`, `badge.tsx`, `permission-matrix.tsx`, `user-table.tsx`) apply `dark:text-*-400`, producing near-illegible pale text on `#ffffff` backgrounds when OS dark mode is active.
  - VIT ported components retain dark-theme classes on white surfaces: `CourseFormModal.tsx` (`text-gray-300`, `text-cyan-400`), `ImageUploadField.tsx` (`#050B14` dark input box inside light modals), and `analytics/page.tsx` (`stroke="#ffffff10"`, `stroke="#e5e7eb"` Recharts axis/gridlines on white cards).
  - `vivexatech`: Hidden mobile nav `#mobile-navigation` (`Header.tsx`) omits `inert` (keyboard-focusable offscreen); desktop dropdowns stay open on Tab blur; empty project thumbnail anchors omit `aria-label`; `ContactForm` chip buttons lack `aria-pressed`; `body::-webkit-scrollbar { display: none; }` suppresses scrollbar affordance; `Showreel.tsx` ignores `prefers-reduced-motion`.
- **SEO Audit:**
  - `vivexatech`: 10+ routes produce duplicate suffix `<title>... | Vivexa Tech · Vivexa Tech</title>`; `<html lang="en-IN">` and JSON-LD `inLanguage: "en-IN"` / Gurugram `areaServed` are hardcoded on UK/US/CA/AU routes; `robots.ts` allows `/*/careers/apply/*`; `sitemap.ts` freezes at build time; `Header.tsx`/`Footer.tsx` hardcode service nav links rather than reading dynamic `services`.
  - `Vivexa-Institude-of-Technology`: NAP conflicts across files (`+91 95821 94338` / `info@vivexatech.in` / Palam Vihar Phase 1 vs `+91 93544 86861` / `contact@vivexatech.in` vs `courses/[slug]/page.tsx` `"Vivek Institute of Technology"` typo & `"Ashok Vihar Ph 3 Ext"` address + 3 different Google Map coordinates); duplicate `BreadcrumbList` schemas on `faq` & `locations` pages; `<Script>` tags placed inside `<head>`; fixed `NoticeMarquee` top offset collides when scrolled; Staff SEO Manager (`/portal/staff/seo`) changes aren't persisted.

---

## 5. Backend & API Audit

Across active codebases (`Vivexa-main`: 23 routes; `Vivexa-Institude-of-Technology`: 11 routes; `vivexatech`: 3 routes), there are **37 Next.js Route Handlers** (`VIT_adminPanel` mirrors the 19 VIT routes in `Vivexa-main`).

### 5.1 Complete Backend Routes Inventory & Audit

#### A. Unified & Website 2 Routes (`Vivexa-main` — 4 Routes)
| Endpoint | Methods | Auth / Role Enforcement | Critical Audit Findings |
|---|---|---|---|
| `/api/system/status` | `GET` | **NONE (Public)** | Exposes both Firebase `projectId`s, Cloudinary `cloudName`, and integration readiness publicly. `isolated` check skips cross-pair collision (`vitClient === vivexaAdmin`). |
| `/api/upload` | `POST` | Bearer ID token (`identitytoolkit:lookup` on Website 2 API key) | Accepts *any* Auth account (including `suspended`/`revoked` or non-admin); lacks MIME allowlist & magic-byte validation; invalid `folder` silently falls back to `"employees"`; unsigned upload path omits crop transformations; VIT admins cannot call it. |
| `/api/verify/[employeeId]` | `GET` | Intentionally public | Strips PII (`phone`) cleanly via Admin SDK, **but** stale env error strings cite `FIREBASE_PROJECT_ID` instead of `VIVEXA_FIREBASE_PROJECT_ID`, and `firestore.rules` still lets anyone read `employees.phone` directly. |
| `/api/vivexa/admin/users` | `POST` | **NONE (CRITICAL EXPLOIT)** | Zero Bearer verification; trusts `isSuperAdmin` & `actor` from body; on `auth/email-already-exists` overwrites existing `admin_users/{existing.uid}`; fails to set Auth `disabled` on non-active status; leaks `resetLink`. |

#### B. Website 1 VIT Admin, Student & Portal Routes (`Vivexa-main` — 19 Routes, mirrored in `VIT_adminPanel`)
| Endpoint | Methods | Auth / Role Enforcement | Critical Audit Findings |
|---|---|---|---|
| `/api/admin/admissions` | `POST` | `verifyAdminNotTrainerRequest` (`Super Admin`, `Admin`) | Trusts client `totalCourseFee` & `discount` values without server DB verification; **2nd-course branch** fails to update `paymentStatus`, `installments[]`, `fees/current`, or `stats.pendingFee`; partial rollback leaves orphan Firestore docs; returns `403` for `Unauthorized`; stale `FIREBASE_PROJECT_ID` string. |
| `/api/admin/admissions/[admissionId]` | `PATCH` | `verifyAdminNotTrainerRequest` | Takes `body.studentId \|\| existing.studentId` (IDOR-style student doc override); confuses synthetic login email vs `personalEmail`; doesn't sync course/batch change into `enrollments`, `batches`, or `student_fees`. |
| `/api/admin/auth/change-password` | `POST` | `verifyAdminRequest` (all active staff) | Fragile `.doc(admin.email)` update vs `where("email", ...)` lookup; returns `500` on `Unauthorized`/`Forbidden`. |
| `/api/admin/categories` | `GET, POST, PATCH, DELETE` | `verifyAdminNotTrainerRequest` | Returns `403` on `Unauthorized`; `PATCH`/`DELETE` lack existence check (500 NOT_FOUND vs 404); renaming category doesn't update `slug` or cascade to `courses`. |
| `/api/admin/categories/seed` | `POST` | `verifyAdminNotTrainerRequest` | Returns `403` on `Unauthorized`; invoked automatically on `/secure-admin/courses` mount. |
| `/api/admin/fees/receipt` | `POST` | `verifyAdminNotTrainerRequest` | **HTML Email Relay Risk:** accepts arbitrary `to` & unsanitized `receiptHtml` without validating against `receipts`/`students`. Returns `403` on `Unauthorized`; no `studentName` validation. |
| `/api/admin/live-classes` | `GET, POST` | `verifyAdminRequest` + Trainer batch checks | `GET` executes N+1 `live_class_secrets` + Cloudflare HTTP checks; `POST` forces YouTube-only (incompatible with Website 1 portal player) and doesn't verify `batchIds` belong to `courseId`; `Unauthorized` -> `403`. |
| `/api/admin/live-classes/[id]/ingest` | `GET` | `verifyAdminRequest` + Trainer ownership | Dead endpoint in UI (only in `adminApi.ts:211`); `Unauthorized` -> `403`. |
| `/api/admin/live-classes/[id]/end` | `POST` | `verifyAdminRequest` + Trainer ownership | Missing existence check for Admins -> throws 500 instead of 404; doesn't update Cloudflare recording fields in `Vivexa-main`; `Unauthorized` -> `403`. |
| `/api/admin/live-classes/[id]/cancel` | `POST` | `verifyAdminRequest` + Trainer ownership | Same missing existence check for Admins -> 500 vs 404; `Unauthorized` -> `403`; absent in Website 1 portal API. |
| `/api/admin/recordings/delete` | `POST` | `verifyAdminRequest` (ANY Trainer) | **Deletes Firestore doc then returns 404** if `cloudinaryPublicId` is empty; any Trainer can delete any batch/course recording; `Unauthorized` -> `403`. |
| `/api/admin/students` | `POST` | `verifyAdminNotTrainerRequest` | **Unused**; generates `ST0001` instead of `VIT{YY}{NNN}`, omits `enrollments`, `student_fees`, `personalEmail`, `mustChangePassword`; stale `FIREBASE_PROJECT_ID` string; `Unauthorized` -> `403`. |
| `/api/admin/students/[studentId]` | `PATCH, DELETE` | `PATCH`: Admin; `DELETE`: `Super Admin` | Returns `500` on auth error; `PATCH` updates `email` without updating Firebase Auth; `DELETE` lacks >500 batch chunking, leaves `assignments`, `receipts`, `admissions`, `batches.studentIds` stale. |
| `/api/admin/students/[studentId]/reset-password` | `POST` | `verifyAdminNotTrainerRequest` | Dead strength validation (`if (err && len < 6)` allows weak 6-char passwords); returns `500` on auth error. |
| `/api/admin/users` | `POST` | `verifyAdminNotTrainerRequest` + Super Admin guard | Leaves Auth user orphaned if Firestore write/counter fails; doesn't validate `status` enum. |
| `/api/admin/users/[userId]` | `PATCH, DELETE` | `verifyAdminNotTrainerRequest` + Super Admin guard | Queries `.doc(emailKey)` vs `where("email", ...)`; returns `500` on auth error; redundant condition at L73. |
| `/api/admin/users/[userId]/reset-password` | `POST` | `verifyAdminNotTrainerRequest` + Super Admin guard | Same `.doc(emailKey)` mismatch; returns `500` on auth error. |
| `/api/portal/recordings` | `GET` | **NONE (CRITICAL AUTH BYPASS)** | Zero Bearer check; takes any `?batchId=` and returns private/unlisted YouTube playlist videos; lacks rate limiting or `isAdminConfigured()` 503 guard. |
| `/api/student/grade-test` | `POST` | `verifyStudentRequest` (Bearer token) | Read-check-write lacks Firestore transaction (double-submit race creates duplicate `testHistory`); missing `OPTIONS` preflight export despite `next.config.ts` CORS header; returns `403` on missing auth. |

#### C. Website 1 Portal & Public Routes (`Vivexa-Institude-of-Technology` — 11 Routes)
| Endpoint | Methods | Auth / Verification | Critical Audit Findings |
|---|---|---|---|
| `/api/admission` | `POST` | reCAPTCHA v3 (`score >= 0.5`) | Writes `institute_inquiries` via unauthenticated **Client SDK** (`lib/firebase.js`); skips reCAPTCHA `action`/`hostname` checks; unencoded query string; unescaped HTML interpolation in Resend email. |
| `/api/contact` | `POST` | reCAPTCHA v3 (`score >= 0.5`) | Same Client SDK DB write & reCAPTCHA gaps; fires `resend.emails.send` *before* DB write (email sends even when DB returns 500); unescaped HTML email injection; doesn't check `RESEND_API_KEY`. |
| `/api/webhooks/cloudflare-stream` | `POST` | Optional `?secret=` / `x-webhook-secret` | **Fail-open** when `CLOUDFLARE_STREAM_WEBHOOK_SECRET` unset; checks static secret header/query instead of HMAC-SHA256 `Webhook-Signature`; parses snake_case `data.live_input` instead of camelCase `liveInput`. |
| `/api/admin/live-classes` | `GET, POST` | `requireStaff` | Requires `staff/{uid}`, claims, or student role (locked out for `Vivexa-main` `users/{email}` admins); N+1 Cloudflare polling in `GET`. |
| `/api/admin/live-classes/[id]` | `GET, PATCH, DELETE` | `requireStaff` | `PATCH` fails to update `scheduledDate` or check `endTime > startTime`; `DELETE` orphans Cloudflare Live Input. |
| `/api/admin/live-classes/[id]/end` | `POST` | `requireStaff` | Updates DB `status: "completed"`, negated client-side by `status.ts` ignoring `"completed"`. |
| `/api/admin/live-classes/[id]/ingest` | `GET` | `requireStaff` | Returns RTMPS URL/stream key for Cloudflare Live Input (`live_class_secrets`). |
| `/api/portal/live-classes` | `GET` | `getPortalStudent` | Sequential `live_class_secrets` + Cloudflare API HTTP calls per live/waiting class every 20s poll. |
| `/api/portal/live-classes/[id]` | `GET` | `getPortalStudent` + `studentMayAccessLiveClass` | Ignores `live_classes.courseIds[]` array (checks scalar `courseId` only). |
| `/api/portal/live-classes/[id]/authorize-playback` | `POST` | `getPortalStudent` + `studentMayAccessLiveClass` | Fails on YouTube mode classes (`playbackMode` coerced to `"secure"` -> blocks live & calls Cloudflare on recordings). |
| `/api/portal/recordings` | `GET` | `getPortalStudent` | Triggers Cloudflare live-status polling just for completed recordings; misses `enrolledCourses[].batchId`. |

#### D. Website 2 Public Corporate Routes (`vivexatech` — 3 Routes)
| Endpoint | Methods | Auth / Verification | Critical Audit Findings |
|---|---|---|---|
| `/api/contact` | `POST` | `assertNotSpam` + optional Turnstile | Turnstile fails-open when env keys unset; in-memory `rateBuckets` ineffective on serverless & never evicts; discards `country`; `name`/`email` max lengths (`120`/`200`) exceed `firestore.rules` `< 120` / `< 200`; leaks raw error text on `500`. |
| `/api/careers/apply` | `POST` | `assertNotSpam` + optional Turnstile | Same spam/Turnstile/serverless rate-limit issues; enforces Indian-only phone on all countries; uploads resume to Cloudinary *before* Firestore write (orphaning on DB failure); leaks raw errors. |
| `/api/revalidate` | `GET` | **NONE (CRITICAL EXPLOIT)** | Zero secret/token auth; anyone can force `revalidatePath("/", "layout")` or `revalidateTag(...)` repeatedly to exhaust Firestore quotas. |

### 5.2 Cross-Cutting API Deficiencies
- **Middleware (`vivexatech/middleware.ts`):** Hardcodes `uk, us, ca, au`; uses Next.js 16 deprecated `middleware.ts` naming (`proxy.ts` convention warning); skips any path with `.`. Meanwhile `VIT_adminPanel/src/middleware.ts` was removed cleanly during migration.
- **Rate Limiting:** Completely **absent** across all 34 routes in `Vivexa-main` and `Vivexa-Institude-of-Technology`; `vivexatech` relies solely on a process-local `Map` in `lib/form-security.ts` that resets across serverless instances and lacks TTL eviction.
- **HTTP Status Semantics:** `Vivexa-main` VIT routes predominantly return `403` (`json({ error }, { status: 403 })`) or `500` when Bearer auth fails instead of `401 Unauthorized`, and `404` checks are frequently skipped on `PATCH`/`DELETE` routes.

---

## 6. Database Audit

The ecosystem connects to **two strictly isolated Cloud Firestore databases**:
1. **Firebase Project 2 (`vivexa` / Vivexa Tech Corporate & Admin):** 14 top-level collections (`admin_users`, `departments`, `employees`, `counters`, `projects`, `services`, `countries`, `clientLogos`, `blogs`, `careerOpportunities`, `careerApplications`, `contactInquiries`, `approval_requests`, `audit_logs`).
2. **Firebase Project 1 (`vit` / Vivexa Institute of Technology):** ~30+ top-level collections & subcollections (`users`, `approval_requests`, `audit_logs`, `students` + 12 subcollections, `admissions`, `student_fees`, `receipts`, `discounts`, `courses` + `topics`, `categories`, `batches`, `class_sessions`, `live_classes`, `live_class_secrets`, `attendance_records`, `institute_holidays`, `leave_requests`, `assignments`, `recordings`, `study_materials`, `institute_tests`, `question_bank`, `test_assignments`, `test_attempts`, `certificates`, `institute_inquiries`, `course_enquiries`, `banners`, `notices`, `appConfig`, `metadata`, plus 5 rules-only collections: `admission_enquiries`, `contact_messages`, `enquiries`, `accountDeletionRequests`, `course_discussions`).

### 6.1 Security Rules & Schema Defects
- **Website 2 (`Vivexa-main/firestore.rules`):**
  - Uses bare `isSignedIn()` (`request.auth != null`) for ALL 14 collections — zero RBAC enforcement, zero `admin_users.status == "active"` check, zero `isSuperAdmin` protection on `admin_users` & `departments`, zero requester/status integrity on `approval_requests` (even allows `allow delete: if isSignedIn()`), and unvalidated `actorId` on `audit_logs`.
  - Grants `allow get, list: if true` on `employees/{employeeId}`, exposing personal `phone` numbers to anyone querying with public API keys (defeating `/api/verify/[employeeId]`'s sanitization).
  - `careerApplications` and `contactInquiries` permit unauthenticated `create` directly from browsers with partial key validation (`resumeUrl`/`portfolioUrl` not checked for `https?://`, optional timestamps/fields untyped, `name < 120` off-by-one vs `api` max 120).
- **Website 1 (`VIT_adminPanel/firestore.rules` — absent from `Vivexa-main`):**
  - **Default-Deny Breakage:** `banners`, `discounts`, `notices`, `live_classes`, `live_class_secrets` have zero rules (all client reads/writes fail with `permission-denied`).
  - **Missing Email Case Normalization:** `adminUser()` looks up `users/$(request.auth.token.email)` while APIs store lowercased email IDs.
  - **Test Integrity Exposure:** `institute_tests` is readable by any signed-in student (`questions[].correctAnswer` plaintext); `students/{sid}/tests` allows student `update` without `affectedKeys().hasOnly(...)` (allowing `score`/`maxScore` tampering); `students/{sid}/testHistory` allows student `create` without checks; `test_attempts` allows any `isSignedIn()` user to `create`.
  - **Over-Broad Authenticated Reads:** `batches`, `class_sessions`, `course_discussions`, `assignments`, `recordings`, `study_materials` grant `read: if isSignedIn()` across all batches/courses.
  - **Rules vs RBAC Clash:** Trainers are allowed `manage_tests` in UI (`rbac.ts`), yet blocked by `isAdminNotTrainer()` in `firestore.rules`.

### 6.2 Missing Indexes & Query Scalability
- **Website 2 Missing `firestore.indexes.json`:** Filtered queries in `approvals.ts` (`status ASC, createdAt DESC`) and `audit.ts` (`module/actorId ASC, timestamp DESC`) lack any checked-in index file and will fail in unindexed environments.
- **Website 1 Unused `VIT_adminPanel/firestore.indexes.json`:** Defines 5 composite indexes (`approval_requests`, `admission_enquiries`, `institute_inquiries`), **all 5 unused** because code fetches full collections and sorts/filters client-side (`subscribePendingApprovals`, `findInquiriesByPhone`, `subscribeToInquiries`), while `Vivexa-main` omitted the file altogether.
- **Excessive Queries & Denormalization Drift:**
  - `attendanceService.ts` runs full `attendance_records` course scans *inside* a per-student loop (`O(N×M)` reads) and writes both day-level and monthly rollup docs to `students/{id}/attendance`, breaking `useStudentPortalData.ts` (`docs[0]`).
  - `testAssignmentService.ts` runs full `students` collection scan inside a loop over `courseIds`.
  - Denormalized data mirrors (`student_fees` <-> `students/{id}/fees/current` <-> `students.stats.pendingFee`, `courses` <-> `admissions` <-> `batches.studentIds` <-> `users.assignedBatchIds`, `certificates` <-> `students/{id}/certificates` <-> `stats.certificates`, `question_bank.usedInTests` <-> `institute_tests`) routinely go out of sync during partial edits, 2nd admissions, and non-cascading deletes.
  - Unchunked `writeBatch` calls in `testAssignmentService`, `recordingService` (remove path), `testService`, and `DELETE /api/admin/students/[studentId]` fail once targets exceed 250–500 documents.
  - Counter/ID races: `certificates/generate` computes next ID from `limit(1)` query; `fees/[studentId]` wastes `receipt_counter` numbers on invoice previews; `admissions` & `students` APIs use incompatible ID formats (`VIT{YY}{NNN}` vs `ST{NNNN}` vs `ST{NNN}`).

---

## 7. Security Audit

> **Secrets Hygiene Verification:** `.env` files exist locally inside `Vivexa-main`, `Vivexa-Institude-of-Technology`, and `vivexatech` (excluded via `.gitignore`). No `.env` secret values were read or logged during this audit. Only variable names from source code and `.env.example` / `env.streaming.example` were inspected.

### 7.1 Critical & High Security Vulnerabilities

| ID | Severity | Location | Vulnerability & Exploitation Impact |
|---|---|---|---|
| **SEC-01** | **Critical** | `Vivexa-main/src/app/api/vivexa/admin/users/route.ts` | **Unauthenticated Super-Admin Provisioning & Account Takeover:** Publicly reachable `POST` requires no auth header/token, accepts `isSuperAdmin: true`, overwrites existing `admin_users` docs when email exists in Auth, and leaks password reset links. |
| **SEC-02** | **Critical** | `Vivexa-main/firestore.rules:15-146` | **Universal `isSignedIn()` Privilege Escalation:** Any Firebase Auth user (or anyone registering if Firebase Console email/password signup is enabled, or any suspended admin) can directly promote themselves to `isSuperAdmin: true` in `admin_users`, alter `departments`, forge approvals/audits, and delete any business document. |
| **SEC-03** | **Critical** | `Vivexa-main` & `VIT_adminPanel` `/api/portal/recordings` | **Unauthenticated Recording Enumeration:** `GET /api/portal/recordings?batchId=...` has zero Bearer auth, exposing unlisted/private YouTube playlist videos and burning YouTube API quota. |
| **SEC-04** | **Critical** | `vivexatech/app/api/revalidate/route.ts` | **Unauthenticated Cache Purging:** Anyone on the internet can hit `GET /api/revalidate?path=/` repeatedly, busting Next.js ISR caches and causing Firestore read exhaustion. |
| **SEC-05** | **Critical** | `VIT_adminPanel/firestore.rules` & `testAssignmentService.ts` | **Exam Answer Leak & Score Tampering:** Plaintext `correctAnswer` is readable in both `institute_tests` and `students/{sid}/tests/{tid}.questionItems`; students can update `students/{sid}/tests` without protecting `score`, create `testHistory`, and create `test_attempts` for any student. |
| **SEC-06** | **High** | `Vivexa-Institude-of-Technology/app/api/webhooks/cloudflare-stream/route.ts` | **Fail-Open Unverified Webhook:** Unprotected when `CLOUDFLARE_STREAM_WEBHOOK_SECRET` is unset, uses wrong secret header instead of HMAC-SHA256 `Webhook-Signature`, and misreads `live_input` vs `liveInput` — letting attackers spoof class `"live"` status / recording IDs. |
| **SEC-07** | **High** | `Vivexa-main/firestore.rules:18-19` & `vivexatech/lib/employees.ts` | **Public Employee PII Exposure:** `employees` `allow get, list: if true` lets anyone with public `NEXT_PUBLIC_*` config query all employee personal `phone` numbers directly from Firestore. |
| **SEC-08** | **High** | `Vivexa-main/src/app/(dashboard)/applications/[id]/page.tsx` & `firestore.rules:63-93` | **Stored XSS via Public Application URLs:** `careerApplications` rules don't validate `^https?://` on `resumeUrl`/`portfolioUrl`; admin detail page renders unvalidated `href` in `<a>` (`javascript:` payload executes on admin click). |
| **SEC-09** | **High** | `Vivexa-main` `BlogForm`, `RichTextEditor` & `fees/receipt/route.ts`; `Vivexa-Institude-of-Technology` `/api/admission` & `/api/contact` | **Stored XSS & HTML Email Relay / Injection:** `BlogForm` uses unsanitized `dangerouslySetInnerHTML`; `RichTextEditor` builds raw HTML anchor strings unescaped; `POST /api/admin/fees/receipt` relays arbitrary client HTML to arbitrary `to` addresses from `noreply@vivexatech.in`; Website 1 admission/contact APIs interpolate unescaped user strings into Resend HTML emails. |
| **SEC-10** | **High** | `Vivexa-main` `/api/upload`, `admin-users.ts`, `approvalService.ts`; `vivexatech` `resume-upload.ts` & `form-security.ts` | **Auth/Upload & Revocation Gaps:** Website 2 `deleteAdminUser` & `updateUserStatus` leave Firebase Auth enabled (allowing suspended/deleted users to keep using `/api/upload` and Firestore, and deleted admins to resurrect); `/api/upload` lacks MIME/magic-byte check; `vivexatech` resume upload OR-check (`!allowedName && !ALLOWED_TYPES`) accepts `.html`/`.exe` with spoofed MIME; `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` enables direct unauthenticated Cloudinary uploads bypassing file size/type limits; Turnstile fails-open if env vars unset. |
| **SEC-11** | **Medium-High** | `Vivexa-Institude-of-Technology` `/api/admission`, `/api/contact`, `delete-account` | **Unauthenticated Direct DB Writes & Weak CAPTCHA:** Client SDK `addDoc` from server/browser leaves `institute_inquiries`, `contact_messages`, and `accountDeletionRequests` open to direct unauthenticated creation (bypassing reCAPTCHA); reCAPTCHA skips `action`/`hostname` checks & `encodeURIComponent`. |
| **SEC-12** | **Medium** | `Vivexa-main` `/api/admin/admissions`, `recordings/delete`, `RoleGuard`; `vivexatech` `sanitize-html.ts` & `next.config.ts` | Client-trusted financial fees/discounts in admissions API; any Trainer can delete any batch's recordings; `RoleGuard` single-frame subscription leak; `vivexatech` `next.config.ts` lacks CSP & HSTS headers, `sanitize-html` post-caption regex runs unescaped regex replacement on `title="..."` and permits `target="_blank"` without enforcing `rel="noopener noreferrer"`; `getClientIp` trusts spoofable `x-forwarded-for`. |

### 7.2 CORS & CSRF Assessment
- **CORS:** `Vivexa-main/next.config.ts` & `VIT_adminPanel/next.config.ts` apply `Access-Control-Allow-Origin: *` (`POST, OPTIONS`) on `/api/student/grade-test` for cross-origin calls from `vit.vivexatech.in`, but omit an `OPTIONS` handler in `route.ts` (and wildcard `*` is broader than `https://vit.vivexatech.in`).
- **CSRF:** Protected endpoints accept `Authorization: Bearer <FirebaseIDToken>` headers rather than cookies, making classic cookie-based CSRF non-applicable to those endpoints; however, unauthenticated endpoints (`/api/vivexa/admin/users`, `/api/revalidate`, `/api/portal/recordings`, fail-open webhooks) are directly exploitable via simple cross-origin requests or direct invocation.

---

## 8. Performance Audit

### 8.1 Excessive Database Reads & N+1 Query Patterns
1. **VIT Attendance Recalculation (`src/lib/vit/attendanceService.ts:53-74, 109-197`):** Marking attendance loops sequentially over every student (`for ...`), triggering full course `attendance_records` scans plus 2 `getDoc` reads and 3 sequential `setDoc` writes per student (**O(N×M)** reads). `attendance/page.tsx:70-77` also reads each student individually in a loop.
2. **Live-Class Polling Cascades (`Vivexa-Institude-of-Technology/lib/liveClasses/service.ts:61-88` & `Vivexa-main/src/lib/vit/liveClassAdminService.ts:141-154`):** Every 20s student poll (`useAuthorizedLiveClasses.ts:14`) calls `/api/portal/live-classes`, scanning up to 200 docs and running sequential Firestore `live_class_secrets` reads + external Cloudflare Stream HTTP requests for every active/waiting class. Website 1 `/api/portal/recordings` unnecessarily invokes the same live polling check.
3. **Test Assignment Full-Collection Scans (`src/lib/vit/testAssignmentService.ts:38-52`):** Iterating over `courseIds` runs `getDocs(collection(db, "students"))` (every student in database) on every iteration!
4. **Admin Overview & Department Reads (`Vivexa-main`):**
   - `src/app/(dashboard)/dashboard/page.tsx:25-30` downloads every document in `employees`, `projects`, `services`, `careers`, and `careerApplications` solely for KPI counts and 5 recent employees.
   - `RoleDashboard.tsx` downloads full `students`, `users`, `student_fees`, `admissions`, `institute_inquiries`, `courses`, `batches`, `institute_tests`, and `class_sessions` collections on load instead of `getCountFromServer()`.
   - `UnifiedSidebar` calls `getPendingApprovalsCount()` every 30s for *all* Website 2 users (downloading complete `approval_requests` documents including `currentData`/`proposedData`/`diff` JSON blobs instead of counting).
   - `departments.ts:58-66` downloads ALL `admin_users` on every login/mount inside `AuthContext` just to compute `memberCount`.
   - `holidays/page.tsx` and `materials/page.tsx` scan all `students` and fire unbounded parallel single-doc `setDoc` notifications without chunked `writeBatch`.
5. **14 Permanent Real-Time Portal Listeners (`Vivexa-Institude-of-Technology/hooks/useStudentPortalData.ts:54-69`):** Opens 14 concurrent `onSnapshot` listeners for every portal route, inflating read billing even on static Profile/Support pages.
6. **Uncached Duplicate SSR Queries (`vivexatech`):** `app/blog/[slug]/page.tsx`, `app/[country]/blog/[slug]/page.tsx`, and `careers/apply/[id]/page.tsx` call `getPublicBlog(slug)` and `getPublicCareer(id)` twice per request (`generateMetadata` + page render) without `React.cache()`.
7. **Missing Pagination:** Website 2 tables (except `BlogTable`) and VIT real-time listeners load unbounded collections into client state.

### 8.2 Memory Leaks, Orphaned Assets & Rendering Issues
- **Firestore Listener Leaks (`Vivexa-main`):** `src/app/secure-admin/assignments/page.tsx:21-25` and `src/app/secure-admin/recordings/page.tsx:45-49` omit unsubscribe cleanup functions inside `useEffect`, leaking 3 listeners each per mount/unmount cycle.
- **Unbounded In-Memory Map (`vivexatech/lib/form-security.ts:8-9, 95-106`):** `rateBuckets` stores client IP keys permanently without pruning expired buckets (ineffective on multi-instance serverless and leaks memory in long-running Node containers).
- **Streaming Video Re-Initialization (`Vivexa-Institude-of-Technology/components/portal/ClassroomPlayer.tsx:78`):** `onOffline` in `useEffect` deps destroys and re-initializes `hls.js` whenever the parent re-renders cleanly on 5-minute token refreshes.
- **Orphaned Cloudinary Assets:** Immediate upload-on-select in Website 2 (`PhotoUpload`, `ImageUpload`), immediate resume upload before Firestore persistence in `vivexatech` (`/api/careers/apply`), and skipped `cloudinary.uploader.destroy` on item edits/deletes leave orphaned media files accumulating storage usage. `PhotoAdjuster` runs canvas JPEG encoding synchronously on every crop drag/zoom movement.

### 8.3 Large Assets, Unoptimized Media, Dependencies & Build Opportunities
- **Asset & Rendering Drag:**
  - `vivexatech`: `Hero`/`PageHero` layer animated SVG `feTurbulence` noise over 3 continuous `blur-[80-100px]` drifting orbs; `Showreel.tsx` autoplays `/intro.mp4` without `poster` or `prefers-reduced-motion` check; `next/image` permits only 7 hostnames (crashing cleanly on third-party admin URLs without fallback or `dangerouslyAllowSVG`). `app/sitemap.ts` freezes at build time (`revalidate` missing).
  - `Vivexa-Institude-of-Technology`: Hotlinks external `transparenttextures.com` across `HomeClient`, `AboutClient`, and `CoursesClient`, hotlinks raw `<img>` Unsplash photos, sets `unoptimized` for non-Cloudinary `BannerCarousel` images, and swaps Hero on load causing CLS.
- **Unused Dependencies Inflating Bundles/Install:**
  - `Vivexa-main`: `html2canvas@^1.4.1` (VIT actually uses `html2canvas-pro`), `next-cloudinary@^6.16.0`, `@radix-ui/react-separator`.
  - `Vivexa-Institude-of-Technology`: `next-themes@^0.4.6`, `react-google-recaptcha-v3@^1.11.0`.

---

## 9. Architecture & Code Quality

### 9.1 System & Multi-Tenant Architecture Evaluation
- **Strengths:** Multi-Firebase app isolation (`"vivexa"` / `"vivexa-admin"` vs `"vit"` / `"vit-admin"`) inside `Vivexa-main` works structurally without SDK default-app collisions. Shared Cloudinary account configuration avoids credential duplication while keeping asset paths segmented (`vivexa/*` vs VIT course/recording folders).
- **Critical Architectural Weaknesses:**
  1. **Zero Server-Side Enforcement for Website 2 Data:** Whereas VIT ERP moved sensitive student/staff/admission operations behind verified `firebase-admin` API routes (`/api/admin/*`), Website 2 still executes almost all privileged CRUD, approval mutations, and user deletions directly from client components via Firebase Client SDK against wide-open `isSignedIn()` rules.
  2. **Duplicated Split-Brain Domains Across Repos:**
     - Live-class streaming, recording retrieval, and fee receipt HTML generation are duplicated incompatibly across `Vivexa-main`, `VIT_adminPanel`, and `Vivexa-Institude-of-Technology` (`youtube` vs Cloudflare `secure`, full A4 template vs 7-line summary, `/api/portal/recordings` signature & auth mismatch, `users/{email}` vs `staff/{uid}`).
     - Test grading lives inside `VIT_adminPanel` / `Vivexa-main` (`POST /api/student/grade-test`) while `Vivexa-Institude-of-Technology` calls hardcoded `https://vitpanel.vivexatech.in` over CORS `*` instead of hosting student portal APIs uniformly or sharing schema contracts.
  3. **Inconsistent Dual UI Libraries in `Vivexa-main`:** Half the unified app uses `@/components/ui/*` lowercase Radix primitives (`--primary` teal), while `/secure-admin/*` uses bespoke PascalCase `DataTable`/`AdminModal` (`--vit-primary` violet) with inline dark-mode bugs (`#050B14`, `text-gray-300`, `dark:*`).
  4. **No Automated Test Suite or Git VCS History:** None of the 4 repositories has `.git` initialized or unit/integration/security-rules tests (beyond `npm run typecheck`/`build`/`lint` scripts in `Vivexa-main`), and neither `VIT_adminPanel` nor `Vivexa-Institude-of-Technology` currently has `node_modules/` installed locally.

### 9.2 Unused Files, Dead Code, Clutter & Tight Coupling
- **Dead Files:**
  - `Vivexa-main`: `src/components/layout/sidebar.tsx`, `src/components/admin/{Sidebar,Header}.tsx`, `src/components/ui/separator.tsx`, `src/hooks/use-approval-action.ts`, `src/lib/vit/topicService.ts`, `New Text Document.txt` (0 bytes), stale `README.md` (Next.js 15 standalone copy).
  - `VIT_adminPanel`: Empty 0-byte `git` file.
  - `Vivexa-Institude-of-Technology`: `scripts/strip-dark-mode.mjs` (references non-existent `.jsx` targets), `lib/streaming/mux.ts` (non-functional stub), `New Text Document.txt`, duplicate icons across `app/` and `public/`.
  - `vivexatech`: `app/data/{blog,careers,services}.ts` (completely unimported), `app/data/home.ts` (`logos` unimported, placeholder `i.pravatar.cc` testimonials), `app/projects/page.tsx` (blocked by `/projects -> /work` permanent redirect), `New Text Document.txt`.
- **Unused Endpoints / Exports (`Vivexa-main`):** `POST /api/admin/students`, `GET /api/admin/live-classes/[id]/ingest`, `createLiveStream` (`lib/vit/streaming/cloudflare.ts`), `/secure-admin/enquiries` redirect page, `getEmployeeById`, `opportunityTypeLabel`, `ID_CARD_PRINT_PX`, `svgUnitToPercent`, `ensureSlug`, `generateStudentId`, `sendAdmissionEnquiryEmail`, `buildVideoThumbnailUrl`, `assignStudentsToBatch`, `updateBatchStatus`, `deleteAssignment`, `updateTestQuestions`, `importTestsFromCsv`, `testsToCsv`, `parseTestsCsv`, `getPendingApprovalCount`, `deleteRecordingFromFirestore`.
- **Tight Coupling & Magic Constants:** `vivexatech/app/components/team/TeamCards.tsx:95` hardcodes founder Vivek Singh's bio when `employeeId === "12701"`; `vivexatech/middleware.ts` hardcodes `SUPPORTED_COUNTRY_SLUGS` and `GEO_MAP`; `Vivexa-main` & `VIT_adminPanel` hardcode synthetic student login domain `@vivexatech.in` and stale env var error hints (`FIREBASE_PROJECT_ID`); `Vivexa-Institude-of-Technology` hardcodes `https://vitpanel.vivexatech.in` fallback.

---

## 10. Missing Features & Improvements

### 10.1 Incomplete or Missing Implemented Requirements
1. **Website 2 Contact Inquiries (`contacts`) Module (`Vivexa-main`):** Rules, permissions, and writer (`vivexatech`) already exist, but admin list/detail UI, status workflow, and service functions were never created.
2. **Website 2 Approval Interception (`useApprovalAction`):** Hook and queue exist, `"publish"` action type exists, `operations`/`seo` depts enforce `"approval_required"`, yet zero CMS/employee forms wire `useApprovalAction` or execute `"publish"` targets.
3. **Website 2 Client & Server RBAC Enforcement (`Vivexa-main`):** `ModuleGuard` on the remaining 10 modules, action-level button gating (`can("write")`/`can("delete")`), server-side admin verification on `/api/vivexa/admin/users` & `/api/upload`, and strict role-based `firestore.rules`.
4. **Country Subpage Override Persistence & Sync (`Vivexa-main` <-> `vivexatech`):** `pages.{about,contact,services,faq}` saving in `countries.ts`, plus rendering/editing `storyHeading`, `directNote`, `flagImage`, `Service.image`, `Project.tags`, and `Career.fullDescription`/`responsibilities`.
5. **Unified Cross-Site Live Class Streaming Alignment:** Reconciling YouTube live classes in `Vivexa-main` with Cloudflare Stream / YouTube playback inside `Vivexa-Institude-of-Technology` (`playbackMode: "youtube"` + `courseIds[]` + `completed` status fix).
6. **Multi-Target Firebase Rules & Index Files in `Vivexa-main`:** Adding missing `banners`, `discounts`, `notices` rules to VIT rules, keeping both `vivexa` and `vit` rules/indexes versioned inside `Vivexa-main`.
7. **Website 1 Portal Incomplete Flows:** Assignments grading/submission workflow (`AssignmentSubmission` type exists without UI), persisted Staff SEO configuration (`appConfig/seo`), real newsletter backend in `vivexatech/Footer.tsx`, and `/api/revalidate` trigger from `Vivexa-main` on Website 2 publish events.
8. **Legacy Cutover (`VIT_adminPanel` -> `Vivexa-main`):** Redirecting `NEXT_PUBLIC_ADMIN_API_URL` on `Vivexa-Institude-of-Technology` away from `vitpanel.vivexatech.in` to unified `admin.vivexatech.in` once APIs/CORS/security are hardened.

### 10.2 Recommended Technical & Architectural Improvements (Optional / Long-Term)
1. **Consolidate Admin UI Design System:** Incrementally unify Website 1 PascalCase modals/tables (`AdminModal`, `DataTable`) with Website 2 shadcn/Radix components to eliminate duplicate UI primitives and dark-mode contrast drift.
2. **Server-Side Verification & Read Proxy for Public PII (`vivexatech` & `/verify`):** Serve public employee/team directory via server Admin SDK route or split public vs private employee fields so Firestore `employees` collection never needs public `list: if true`.
3. **Distributed Rate Limiting & App Check:** Replace in-memory `rateBuckets` Map with Redis/Upstash or Vercel WAF / Firebase App Check across all form, upload, grading, and recording APIs.
4. **Shared TypeScript Contracts Package / Monorepo Validation:** Extract shared schemas (`zod`) for `live_classes`, `students/tests`, `certificates`, `countries`, `blogs`, and `contactInquiries` so cross-app schema drift (such as `/secure-admin/verify` or `grade-test`) is caught at compile time.
5. **Automated Firebase Emulator Rules & Integration Test Suite:** Add Vitest + `@firebase/rules-unit-testing` to verify Website 1 and Website 2 Firestore rules, RBAC boundaries, and approval workflows before every deploy.

---

## 11. Priority-Based Action Plan

| Priority | Issue ID(s) | System Scope | Issue | Impact | Recommended Action |
|---|---|---|---|---|---|
| **P0** | SEC-01, BUG-VX-01 | `Vivexa-main` (Website 2) | Unauthenticated `POST /api/vivexa/admin/users` + overwrites existing accounts | Immediate anonymous Super-Admin creation / full Website 2 takeover | Verify active Super Admin Bearer token, return `409` on duplicate email, sync Auth `disabled`, remove client fallback. |
| **P0** | SEC-02 | `Vivexa-main` (Website 2) | Permissive `firestore.rules` (`isSignedIn()`) across all 14 collections | Any Firebase Auth user (or suspended admin) can self-promote to Super Admin and mutate/delete all data | Rewrite rules inspecting active `admin_users/{uid}`, enforce Super Admin for `admin_users`/`departments`, tighten approvals/audits; disable public Auth signups. |
| **P0** | SEC-03 | `Vivexa-main` & `VIT_adminPanel` | Unauthenticated `GET /api/portal/recordings` | Exposes batch YouTube playlist videos publicly & drains API quota | Require verified Firebase student/staff Bearer token + batch enrollment authorization (matching portal route). |
| **P0** | SEC-04 | `vivexatech` | Unauthenticated `GET /api/revalidate` | Cache invalidation & Firestore read-exhaustion DoS | Enforce secret bearer/header verification (`REVALIDATE_SECRET`) via `POST` before invoking `revalidateTag`/`revalidatePath`. |
| **P0** | SEC-05, BUG-VIT-05 | `VIT_adminPanel` & `Vivexa-main` | Exam `correctAnswer` leaked to students; missing rules for `banners`/`discounts`/`notices`; score tampering | Students can inspect answer keys, spoof scores, and marketing/discount screens fail `permission-denied` | Strip `correctAnswer` before writing `students/{id}/tests`; lock `institute_tests` reads to staff; restrict `students/{id}/tests` `affectedKeys`; add `banners`/`discounts`/`notices` rules. |
| **P0** | BUG-PUB-01 | `vivexatech` | `getPublicBlog(slug)` omits `where("status", "==", "published")` | Every blog article page (`/blog/[slug]`) returns 404 in production | Add `where("status", "==", "published")` to `getPublicBlog()`. |
| **P0** | SEC-06 | `Vivexa-Institude-of-Technology` | Fail-open Cloudflare webhook without HMAC-SHA256 & wrong payload casing | Anonymous callers can spoof `"live"` classes & overwrite recordings | Require `CLOUDFLARE_STREAM_WEBHOOK_SECRET`, verify Cloudflare `Webhook-Signature` HMAC-SHA256 header, parse `data.liveInput`. |
| **P0** | BUG-UNI-01, BUG-VIT-01, BUG-VIT-02, BUG-VIT-03 | `Vivexa-main` | Missing `contactInquiries` UI; broken `/secure-admin/verify`; non-Super-Admin fee approvals skip receipts; 2nd admission breaks `paymentStatus`/mirrors | Leads lost/invisible; certificate check broken for all graduates; approved fees lack legal receipts; repeat students locked out of installment payments | Implement `contacts` module; align certificate fields in `verify/page.tsx`; route approved fees through full receipt/notification/email flow; recalculate 2nd-admission fee mirrors. |
| **P0** | BUG-PORTAL-01, BUG-PORTAL-02 | `Vivexa-Institude-of-Technology` | Live classes fail on admin `"youtube"` mode & early `/end`; portal exam player breaks on async load & passes wrong `testDocId` | Students cannot join admin-created live classes, ended classes stay `"live"`, and exams fail to record/grade answers | Support `youtube` live mode + `courseIds[]` + `storedStatus === "completed"` in portal; sync exam `answers` on load and pass `test.id`. |
| **P1** | SEC-07, SEC-08, SEC-09 | `Vivexa-main`, `Vivexa-Institude-of-Technology` | Public `employees.phone` exposure; Stored XSS in `careerApplications` & `BlogForm`/`RichTextEditor`; `fees/receipt` & contact HTML email injection/relay | Employee PII harvested; admin browser XSS; phishing via official domain; raw HTML email injection | Restrict `employees` Firestore `list` or split public fields; enforce `^https?://` + sanitize HTML (DOMPurify) + escape HTML email fields + validate receipt recipients server-side. |
| **P1** | SEC-10, SEC-11, BUG-VX-03, BUG-VX-04 | `Vivexa-main`, `vivexatech`, `Vivexa-Institude-of-Technology` | Missing `<ModuleGuard>` on 10/14 modules; `PermissionMatrix` inheritance wipe; Auth resurrection/upload bypass; resume upload OR bypass & fail-open Turnstile; Client SDK form DB writes | Unauthorized CRUD access; department rights wiped on user edit; deleted admins re-login; non-image/non-resume files uploaded | Add `<ModuleGuard>` & `can()` gates across all modules; add `"inherit"` option to `PermissionMatrix`; handle deletes/suspends & uploads via Admin SDK with MIME validation; move inquiry/admission DB writes to Admin SDK & fail-closed CAPTCHA. |
| **P1** | BUG-VX-02, BUG-VX-05 | `Vivexa-main` | `countries.ts` drops `pages`; country slug edit collision; `useApprovalAction` dead; `"publish"` ignored; Management approval blocked | International subpage CMS overrides lost; country doc overwrite risk; approval workflow bypassed | Persist `pages` in `countries.ts`; decouple doc ID from mutable slug; wire `useApprovalAction` & batch `"publish"` in `approveRequest`; fix approval check. |
| **P1** | BUG-VIT-04, BUG-VIT-06, BUG-VIT-07 | `Vivexa-main` | Editing admission wipes 6 fields + IDOR param; converting `app_*` inquiry fails; invoice view burns receipt IDs; `recordings/delete` 404s; `approvalService.student_delete` orphans Auth | Data corruption on student/admission edits, broken app-lead conversion, missing receipt sequence numbers, ghost Auth logins | Hydrate all edit inputs; enforce server `existing.studentId`; query `course_enquiries` for `app_*`; generate receipt IDs only on payment save; fix recording return value & delegate approved student deletes to API. |
| **P1** | BUG-PORTAL-03, BUG-PORTAL-04 | `Vivexa-Institude-of-Technology` | Staff portal locked out (`staff/{uid}` vs `users/{email}`); Firestore `/courses/${id}` 404; `?course=` ignored; attendance `docs[0]` bug; Staff SEO non-persistent | Teachers cannot open Staff Portal; course cards broken; students see 0% attendance when day docs exist | Unify staff auth on `users` collection & `STAFF_ROLES`; map Firestore courses by ID/slug cleanly; wire `useSearchParams` + monthly attendance merge + SEO persistence. |
| **P1** | BUG-PUB-02, BUG-PUB-03 | `vivexatech` | `middleware.ts` hardcoded slugs; `/uk|/us|/ca|/au` links revert to India; fake newsletter; Turnstile broken on client nav; career international phone reject | Broken multi-region UX, dead newsletter leads, failed form submissions on navigation | Wrap all internal links in `localizeHref`; load/sync supported countries; wire real newsletter API; fix Turnstile React mount & country phone rules. |
| **P2** | PERF-*, DB-*, UX-*, BUG-VX-06..09, BUG-VIT-08..09 | All Repos | O(N×M) attendance loops; missing `firestore.indexes.json`; listener leaks; 20s Cloudflare polling; non-transactional `grade-test`; `BlogForm` TipTap/draft bugs; `dark:*` & dark leftover contrast issues; audit log `undefined` crashes | High Firestore billing, latency spikes, silent audit losses, unreadable labels in OS dark mode / modals | Batch attendance calculations; deploy composite indexes; clean up `useEffect` listeners; cache live status / poll server-side via webhook; fix TipTap sync & light-theme tokens across modals/charts. |
| **P3** | ARCH-*, SEO-* | All Repos | Missing `.git` VCS history; dead files (`sidebar.tsx`, legacy VIT `Sidebar`/`Header`, unused exports/deps); double `<title>` suffixes; `en-IN` hardcoded on international pages; inconsistent NAP/coords; unused `vivexatech/app/data/*` | Maintenance confusion, degraded international SEO & accessibility compliance | Initialize Git repositories cleanly; prune confirmed dead files & unused npm deps; add `absoluteTitle: true` & dynamic country `<html lang>`/schema; standardize campus NAP details & accessibility attributes (`inert`, `aria-pressed`, `aria-label`). |

---

## 12. Final Technical Assessment

### 12.1 Production Readiness by Sub-Application

| Application | Current Verdict | Blocking Factors |
|---|---|---|
| **`Vivexa-main` (Unified Admin Panel)** | **Do Not Expose Publicly Until P0s Fixed** | Unauthenticated `POST /api/vivexa/admin/users`, permissive `Vivexa-main/firestore.rules`, unauthenticated `/api/portal/recordings`, missing `<ModuleGuard>`s, broken `/secure-admin/verify`, fee approval receipt gap, missing `contactInquiries` UI, missing VIT rules/index configs. |
| **`VIT_adminPanel` (Legacy VIT Admin)** | **Deprecate After Safe Cutover** | Shares `/api/portal/recordings` auth bypass and `firestore.rules` missing rules/test leaks. Keep running **only** with P0 API/rules patches until `Vivexa-Institude-of-Technology` (`NEXT_PUBLIC_ADMIN_API_URL`) switches cleanly to unified `Vivexa-main`. |
| **`Vivexa-Institude-of-Technology` (Website 1 Public & Portal)** | **Conditionally Ready (Public Static Pages) / Portal Needs P0 Fixes** | Static SEO/locations/FAQ pages work structurally (after NAP cleanup), **but Student & Staff Portal** requires fixes to exam grading ID/state, live-class YouTube compatibility + `completed` status, Cloudflare webhook HMAC, Staff `users/{email}` auth alignment, and Client-SDK submission hardening. |
| **`vivexatech` (Website 2 Corporate Site)** | **Fix P0 Blog/Revalidate Before Launch** | Multi-country shell and static fallbacks are solid, **but** every `/blog/[slug]` 404s under Firestore rules and `/api/revalidate` is publicly exploitable; also resolve international link prefix retention, fake newsletter, Turnstile navigation, and SEO title duplication. |

### 12.2 Summary Conclusion
Architecturally, combining both admin interfaces inside `Vivexa-main` with isolated named Firebase instances (`"vivexa"` / `"vivexa-admin"` and `"vit"` / `"vit-admin"`) and a single shared Cloudinary storage configuration **achieves the core multi-tenant separation goal cleanly without cross-project data leakage**. However, application-level authorization, Firestore security rules, cross-application API/schema synchronization, and lifecycle edge cases were left incomplete or inconsistent during fast feature iteration. Remediating the **10 P0 items** and **P1 items** in Section 11 will elevate the ecosystem from prototype stability to a secure, auditable, production-grade platform.
