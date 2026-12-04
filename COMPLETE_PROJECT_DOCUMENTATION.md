# COMPLETE PROJECT REVERSE-ENGINEERING & ARCHITECTURE DOCUMENTATION

**Workspace:** `d:\vivexa tech`  
**Document Scope:** Complete System Blueprint covering Unified Admin Panel (`Vivexa-main`), Legacy VIT Admin (`VIT_adminPanel`), Website 1 Public & Student/Staff Portal (`Vivexa-Institude-of-Technology`), and Website 2 Corporate Marketing Site (`vivexatech`).

> **Factual Grounding Notice:** Every file path, dependency version, API route, database collection, UI token, business rule, and configuration variable documented here reflects actual verified source code inspected across all four repositories. Where a feature is partially implemented, diverged across repos, or broken under current rules/runtime, it is explicitly marked (`[Partial]`, `[Broken]`, `[Legacy]`, or `[Missing]`). Secret values from `.env` files were never accessed and are omitted/redacted throughout.

---

## Table of Contents

1. [Project Introduction & System Overview](#1-project-introduction--system-overview)
2. [Complete Tech Stack](#2-complete-tech-stack)
3. [Complete Folder and File Structure](#3-complete-folder-and-file-structure)
4. [Complete System Architecture](#4-complete-system-architecture)
5. [Complete Module Documentation](#5-complete-module-documentation)
6. [Complete Database Documentation](#6-complete-database-documentation)
7. [Complete API Documentation](#7-complete-api-documentation)
8. [Authentication & Authorization](#8-authentication--authorization)
9. [Complete User Workflows](#9-complete-user-workflows)
10. [UI/UX Documentation](#10-uiux-documentation)
11. [Third-Party Integrations](#11-third-party-integrations)
12. [Environment Configuration](#12-environment-configuration)
13. [Installation & Setup Guide](#13-installation--setup-guide)
14. [Deployment Architecture](#14-deployment-architecture)
15. [Business Logic & Important Rules](#15-business-logic--important-rules)
16. [Complete Dependency Mapping](#16-complete-dependency-mapping)
17. [Rebuilding The Project From Scratch (Master Blueprint)](#17-rebuilding-the-project-from-scratch-master-blueprint)
18. [Final Project Blueprint](#18-final-project-blueprint)

---

## 1. Project Introduction & System Overview

### 1.1 Purpose of the Ecosystem
The `d:\vivexa tech` workspace powers two independent digital brands owned by Vivexa while centralizing operations in a single administration panel:

1. **Website 1 — Vivexa Institute of Technology (`Vivexa-Institude-of-Technology`, `vit.vivexatech.in`):** An educational training institute website, admissions funnel, certificate verification portal, Student Learning Management System (LMS) portal, and Staff live-class/SEO portal.
2. **Website 2 — Vivexa Tech (`vivexatech`, `www.vivexatech.in`):** An international corporate software/design agency marketing website with multi-region localization (India default at `/`, plus `/uk`, `/us`, `/ca`, `/au`), project case studies, service catalogs, blog articles, public team directory, and hiring portal.
3. **Unified Admin Panel (`Vivexa-main`, `admin.vivexatech.in`):** Consolidates the standalone Website 2 Admin (`(dashboard)/*`) and the Website 1 VIT ERP Admin (`/secure-admin/*`, originally in `VIT_adminPanel`) into a single unified Next.js shell with independent authentication, a live website switcher, an Overview KPI dashboard (`/`), and a system health view (`/global-settings`).

### 1.2 Architectural Separation Mandate
- **Two Separate Firebase Projects:**
  - **Firebase Project 1 (`vit` / `vit-admin`):** Houses all Website 1 institute students, courses, admissions, fees, receipts, live classes, recordings, exams, certificates, inquiries, banners, notices, and VIT staff users.
  - **Firebase Project 2 (`vivexa` / `vivexa-admin`):** Houses all Website 2 employees, projects, services, countries, client logos, blogs, careers, job applications, contact inquiries, RBAC departments, approval requests, and audit logs.
- **One Shared Cloudinary Account:** Both `Vivexa-main` (for Website 2 images and Website 1 course banners/videos) and `vivexatech` (for candidate resumes) upload to the same Cloudinary account (`cloud_name` configured via environment variables) segmented into distinct asset folders.

### 1.3 Target Users & Core Capabilities
| Actor | Application(s) | Core Workflows |
|---|---|---|
| **Vivexa Tech Admins / Department Staff** | `Vivexa-main` (`/(dashboard)/*`) | Manage Website 2 employees & SVG/PDF ID cards, multi-country localization pages, services, portfolio projects, client logos, TipTap blogs, job/internship postings, candidate applications, RBAC users/departments, and approval/audit logs. |
| **VIT Institute Staff (`Super Admin`, `Admin`, `Trainer`)** | `Vivexa-main` (`/secure-admin/*`) & `Vivexa-Institude-of-Technology` (`/portal/staff/*`) | Manage student admissions, stacked discounts, fee installments & PDF receipts, courses, categories, batches, daily attendance, holidays, leaves, live classes, recordings, study materials, question bank & MCQs, certificates, inquiries CRM, banners, notices, approvals, and staff accounts. |
| **VIT Students** | `Vivexa-Institude-of-Technology` (`/portal/*`) | View enrolled courses, join live classrooms / recordings, check attendance & academic calendar, download study materials, take online MCQ exams, view test results & certificates, download fee receipts, submit leave requests, and update preferences. |
| **Website Visitors & Applicants** | `vivexatech` & `Vivexa-Institude-of-Technology` | Browse localized services, projects, courses, blogs, FAQs, and Gurugram campus pages; verify employee IDs (`/verify/[id]`) or student certificates (`/verify?id=...`); submit agency contact inquiries, job applications + resumes, or institute admission enquiries. |

---

## 2. Complete Tech Stack

### 2.1 Technology Stack by Repository

| Layer | `Vivexa-main` (Unified Admin) | `VIT_adminPanel` (Legacy VIT Admin) | `Vivexa-Institude-of-Technology` (Website 1) | `vivexatech` (Website 2 Public) |
|---|---|---|---|---|
| **Framework** | Next.js `16.2.6` (App Router) | Next.js `16.2.6` (App Router) | Next.js `16.2.6` (App Router) | Next.js `16.3.1` (App Router) |
| **UI Runtime** | React `19.2.4`, React DOM `19.2.4` | React `19.2.4`, React DOM `19.2.4` | React `19.2.4`, React DOM `19.2.4` | React `19.2.8`, React DOM `19.2.8` |
| **Language** | TypeScript `^5` (`strict`, `ES2017`) | TypeScript `^5` | TypeScript `^5` (`strict`, `allowJs: true`) | TypeScript `^5` (`strict`, `ES2017`) |
| **Styling** | Tailwind CSS `^4` (`@tailwindcss/postcss`) | Tailwind CSS `^4` | Tailwind CSS `^4` (`@tailwindcss/postcss`) | Tailwind CSS `^4` (`@tailwindcss/postcss`) |
| **Component Primitives & Icons** | Radix UI (`alert-dialog`, `avatar`, `dialog`, `dropdown-menu`, `label`, `popover`, `select`, `separator` *[unused]*, `slot`, `tabs`, `tooltip`), `lucide-react` `^1.17.0`, `sonner` `^2.0.5`, `class-variance-authority`, `clsx`, `tailwind-merge` | Radix UI + bespoke `AdminModal`/`DataTable`, `lucide-react`, `recharts` | `lucide-react` `^1.16.0`, `react-icons` `^5.6.0`, `next-themes` `^0.4.6` *[unused]* | Custom RSC views + Tailwind components |
| **Animation** | `framer-motion` `^12.38.0` | `framer-motion` | `framer-motion` `^12.38.0` | `framer-motion` `^13.1.1` |
| **Database & Auth SDKs** | `firebase` `^12.13.0` (dual named apps `"vivexa"` & `"vit"`), `firebase-admin` `^14.2.0` (`"vivexa-admin"` & `"vit-admin"`), `jose` `4.15.9` override | `firebase` `^12.13.0`, `firebase-admin` | `firebase` `^12.13.0`, `firebase-admin` `^14.3.0`, `jose` `^6.2.10` | `firebase` `^12.18.0` (Client SDK only; no `firebase-admin`) |
| **Forms, Validation & Rich Text** | `react-hook-form` `^7.58.1`, `@hookform/resolvers` `^5.0.1`, `zod` `^3.25.67`, `@tiptap/react` `^3.31.3` + StarterKit/PM/Table/Image/Link/Placeholder/Underline | Controlled forms + validation helpers | Native React controlled forms + `zod` server helpers | Native `<form>` / `FormData` + custom `lib/form-security.ts` |
| **Media, Video & Documents** | `cloudinary` `^2.10.0`, `next-cloudinary` `^6.16.0` *[unused]*, `qrcode` `^1.5.4`, `qrcode.react` `^4.2.0`, `react-easy-crop` `^6.2.2`, `html-to-image` `^1.11.13`, `html2canvas-pro` `^2.0.4`, `html2canvas` `^1.4.1` *[unused]*, `jspdf` `^4.2.1`, `recharts` `^3.8.1`, `date-fns` `^4.1.0` | `cloudinary`, `qrcode.react`, `html2canvas-pro`, `jspdf`, `recharts` | `hls.js` `^1.7.1`, `jspdf` `^4.2.1`, YouTube Data API v3, Cloudflare Stream REST/JWT | Cloudinary REST upload API (`raw/upload`), `sanitize-html` `^2.17.7` |
| **Email & Anti-Bot** | `resend` `^6.14.0` (VIT emails) | `resend` | `resend` `^6.12.3`, Google reCAPTCHA v3 (`react-google-recaptcha-v3` `^1.11.0` *[unused]*, uses `window.grecaptcha`) | `resend` `^6.26.0`, Cloudflare Turnstile |
| **Tooling / Lint** | `eslint` `^9`, `eslint-config-next`, `scripts/dev-webpack.mjs` | `eslint` `^9` | `eslint` `^9` (`eslint-config-next` `16.2.6`), `scripts/strip-dark-mode.mjs` | `eslint` `^9` (`eslint-config-next` `16.3.1`) |

---

## 3. Complete Folder and File Structure

### 3.1 Workspace Overview (`d:\vivexa tech`)
```text
d:\vivexa tech\
├── Vivexa-main\                        # Unified Admin Panel (329 files; active)
├── VIT_adminPanel\                     # Legacy Standalone VIT Admin (172 files; deprecated reference)
├── Vivexa-Institude-of-Technology\     # Website 1 Public + Student/Staff Portal (142 files)
├── vivexatech\                         # Website 2 Public Agency Website (129 files)
├── PROJECT_AUDIT_REPORT.md             # Audit Report (this workspace deliverable)
└── COMPLETE_PROJECT_DOCUMENTATION.md   # Blueprint Documentation (this workspace deliverable)
```

### 3.2 `Vivexa-main` Structure (Unified Admin Panel — 329 files)
```text
Vivexa-main/
├── .env / .env.example / .gitignore    # Env vars (names only) & ignore rules
├── firebase.json / firestore.rules     # Website 2 Firestore rules config (14 collections)
├── next.config.ts                      # serverExternalPackages, Cloudinary remotePattern, headers, grade-test CORS
├── package.json / tsconfig.json        # Next 16.2.6, jose@4.15.9 override, @/* -> ./src/*
├── postcss.config.mjs / eslint.config.mjs / README.md / New Text Document.txt [0B]
├── scripts/
│   └── dev-webpack.mjs                 # Resolves Windows native path casing before next dev --webpack
├── public/
│   ├── certificate-template.svg        # 3508x2480 printable VIT certificate canvas SVG
│   └── id-card/{front,back}.svg        # Employee ID Card SVG templates
└── src/
    ├── app/
    │   ├── layout.tsx                  # Root layout mounting VivexaAuthProvider + VitAuthProvider + VitToastProvider + Toaster
    │   ├── globals.css                 # Unified light tokens, Manrope/Outfit/VIT gradients, .surface-grid, .glass
    │   ├── page.tsx                    # "/" Unified Overview Dashboard (live counts from both Firebase projects)
    │   ├── global-settings/page.tsx    # Firebase isolation health, Cloudinary status, active sessions
    │   ├── login/{layout,page}.tsx     # Website 2 sign-in & optional admin signup
    │   ├── not-found.tsx               # 404 fallback page
    │   ├── verify/
    │   │   ├── layout.tsx
    │   │   └── [employeeId]/{page,loading,error}.tsx # Public QR employee verification view
    │   ├── (dashboard)/                # Website 2 Protected Admin Area (AuthGuard + UnifiedShell)
    │   │   ├── layout.tsx / loading.tsx / error.tsx
    │   │   ├── dashboard/page.tsx      # Website 2 KPI overview
    │   │   ├── applications/{page,[id]/page}.tsx
    │   │   ├── approvals/{page,[id]/page}.tsx
    │   │   ├── audit-logs/page.tsx
    │   │   ├── blogs/{page,new,[id]/edit/page}.tsx
    │   │   ├── careers/{page,new,[id]/edit/page}.tsx
    │   │   ├── countries/{page,new,[id]/edit/page}.tsx
    │   │   ├── departments/{page,new,[id]/edit/page}.tsx
    │   │   ├── employees/{page,loading,new,[id]/page,[id]/edit/page}.tsx
    │   │   ├── logos/{page,new,[id]/edit/page}.tsx
    │   │   ├── projects/{page,new,[id]/edit/page}.tsx
    │   │   ├── services/{page,new,[id]/edit/page}.tsx
    │   │   └── users/{page,new,[id]/page,[id]/edit/page}.tsx
    │   ├── secure-admin/               # Website 1 VIT Protected Admin Area (ProtectedRoute + UnifiedShell + RoleGuard)
    │   │   ├── layout.tsx / page.tsx / login/page.tsx / change-password/page.tsx
    │   │   ├── admissions/page.tsx / admission-enquiries/page.tsx / enquiries/page.tsx [redirect stub]
    │   │   ├── analytics/page.tsx / approvals/page.tsx / audit-logs/page.tsx
    │   │   ├── assignments/page.tsx / attendance/page.tsx / banners/page.tsx / batches/page.tsx
    │   │   ├── categories/page.tsx / certificates/{page,generate/page}.tsx / classes/page.tsx
    │   │   ├── courses/page.tsx / discounts/page.tsx / fees/{page,[studentId]/page}.tsx
    │   │   ├── holidays/page.tsx / leaves/page.tsx / materials/page.tsx / notices/page.tsx
    │   │   ├── recordings/page.tsx / settings/page.tsx / students/page.tsx / users/page.tsx / verify/page.tsx
    │   │   └── tests/{page,question-bank/page,[testId]/page,[testId]/assign/page}.tsx
    │   └── api/
    │       ├── system/status/route.ts              # GET multi-Firebase & Cloudinary diagnostics
    │       ├── upload/route.ts                     # POST Website 2 Cloudinary uploader
    │       ├── verify/[employeeId]/route.ts        # GET Public employee verifier
    │       ├── vivexa/admin/users/route.ts         # POST Website 2 admin creator
    │       ├── portal/recordings/route.ts          # GET YouTube batch playlist items
    │       ├── student/grade-test/route.ts         # POST Auto-grader (CORS enabled)
    │       └── admin/                              # VIT Server Endpoints (17 route files)
    │           ├── admissions/{route,[admissionId]/route}.ts
    │           ├── auth/change-password/route.ts
    │           ├── categories/{route,seed/route}.ts
    │           ├── fees/receipt/route.ts
    │           ├── live-classes/{route,[id]/cancel/route,[id]/end/route,[id]/ingest/route}.ts
    │           ├── recordings/delete/route.ts
    │           ├── students/{route,[studentId]/route,[studentId]/reset-password/route}.ts
    │           └── users/{route,[userId]/route,[userId]/reset-password/route}.ts
    ├── components/
    │   ├── layout/{unified-shell,unified-sidebar,website-switcher,page-transition,sidebar[unused]}.tsx
    │   ├── auth/{auth-guard,module-guard}.tsx
    │   ├── applications/ / approvals/ / audit/ / blogs/ / careers/ / countries/ / dashboard/ / departments/ / employees/ / id-card/ / logos/ / projects/ / services/ / shared/ / users/
    │   ├── admin/                      # VIT Admin feature modals, RoleDashboard, ProtectedRoute, RoleGuard, Legacy Sidebar/Header [unused]
    │   └── ui/                         # 14 shadcn Radix primitives + 5 VIT PascalCase components
    ├── contexts/auth-context.tsx       # Website 2 VivexaAuthProvider
    ├── context/vit/{AuthContext,ToastContext}.tsx # Website 1 VitAuthProvider & Toast
    ├── hooks/{use-*,use-approval-action[unused]}.ts & hooks/vit/usePermissions.ts
    ├── lib/{constants,sites,permissions,cloudinary,authenticated-upload,verify-upload-auth,crop-image,id-card-layout,id-card-pdf,slug,utils,seed-*}.ts
    ├── lib/firebase/                   # Website 2 SDK singletons ("vivexa" / "vivexa-admin") + domain CRUD
    ├── lib/vit/                        # Website 1 SDK singletons ("vit" / "vit-admin") + 33 ERP services + streaming/
    └── types/                          # Domain TS interfaces (auth, approval, audit, blog, career, category, client-logo, country, course, department, employee, erp, inquiry, liveClass, marketing, project, rbac, service, test)
```

### 3.3 `VIT_adminPanel` Structure (Legacy Website 1 Admin — 172 files)
Mirrors `Vivexa-main`'s VIT files under `src/` (with legacy `@/lib/*` imports and single-Firebase initialization), PLUS standalone root configs that were NOT copied to `Vivexa-main`:
- `firestore.rules` (330 lines — VIT security rules)
- `firestore.indexes.json` (5 composite indexes for `approval_requests`, `admission_enquiries`, `institute_inquiries`)
- `firebase.json` / `env.streaming.example`
- `src/middleware.ts` (pass-through on `/secure-admin/:path*`)
- `git` (0-byte empty file)

### 3.4 `Vivexa-Institude-of-Technology` Structure (Website 1 Public & Portal — 142 files)
```text
Vivexa-Institude-of-Technology/
├── .env / .gitignore / AGENTS.md / CLAUDE.md / README.md / env.streaming.example / next.config.ts
├── firebase/live-classes.rules.snippet
├── scripts/strip-dark-mode.mjs         # Legacy helper
├── public/                             # Favicons, manifests, llms.txt
├── types/{liveClass,student}.ts
├── context/{PortalAuthContext,PortalDataContext}.tsx
├── hooks/{useAuthorizedLiveClasses,useBanners,useNotices,usePortalCourses,usePublicCourses,useStudentPortalData}.ts
├── components/
│   ├── {Breadcrumbs,FloatingEnquiry}.tsx
│   └── portal/{ClassroomPlayer,ClassroomState,EmptyState,LiveClassCard,PortalShell,PortalSidebar,PortalTopbar,ProgressBar,Skeleton,StatCard}.tsx
├── lib/
│   ├── {analyticsConfig,courseIcons,coursesData,faqsData,firebaseAdmin,gradeTestApi,locationsData,portalAuth,portalFetch,receiptHtml,seo,videoUrl}.ts
│   ├── {firebase,getPublicCourses,siteConfig}.js
│   ├── api/respond.ts
│   ├── liveClasses/{access,serialize,service,status}.ts
│   └── streaming/{cloudflare,index,mux,types}.ts
└── app/
    ├── layout.tsx / globals.css / HomeClient.tsx / robots.ts / sitemap.ts / manifest.json
    ├── (public)/{layout,page,about,admissions,contact,courses/[slug],delete-account,faq,locations/[slug],privacy,terms,verify}/page.tsx
    ├── components/{BannerCarousel,Footer,Header,NoticeMarquee,NoticePopup,Skeletons}.{jsx,tsx}
    ├── {about,admissions,contact,courses,faq,verify}/*Client.{jsx,tsx}
    ├── portal/
    │   ├── {layout,page,login,change-password,attendance,calendar,certificates,classes,exams/[testId],fees,materials,notifications,profile,progress,recordings/[id],results,settings,support,courses/[courseId],live-classes/[id]}/page.tsx
    │   └── staff/{layout,live-classes/page,live-classes/[id]/page,seo/page}.tsx
    └── api/
        ├── {admission,contact}/route.js
        ├── webhooks/cloudflare-stream/route.ts
        ├── admin/live-classes/{route,[id]/route,[id]/end/route,[id]/ingest/route}.ts
        └── portal/{recordings/route,live-classes/{route,[id]/route,[id]/authorize-playback/route}}.ts
```

### 3.5 `vivexatech` Structure (Website 2 Corporate Marketing Site — 129 files)
```text
vivexatech/
├── .env / .env.example / .gitignore / AGENTS.md / CLAUDE.md / README.md / next.config.ts / middleware.ts
├── public/{intro.mp4,logo.png,logo.svg}
├── lib/{blogs,careers,client-logos,countries,employees,firebase,form-security,inquiries,money,navigation,projects,resend,resume-upload,sanitize-html,schema,seo,services,site}.ts
└── app/
    ├── layout.tsx / globals.css / page.tsx / not-found.tsx / robots.ts / sitemap.ts / manifest.ts / icon.tsx / apple-icon.tsx / opengraph-image.tsx / twitter-image.tsx
    ├── {about,blog/[slug],careers/apply/[id],contact,faq,privacy-policy,projects/web-design/[slug],services/[slug],team,terms,work}/page.tsx
    ├── [country]/                      # Localized mirrors (about, blog/[slug], careers/apply/[id], contact, faq, page, privacy-policy, projects/web-design/[slug], services/[slug], team, terms, work)
    ├── api/{contact,careers/apply,revalidate}/route.ts
    ├── data/{blog,careers,home,services}.ts # Partially/mostly unused static data
    └── components/
        ├── {Button,CareerApplyForm,ContactDetails,ContactForm,CountriesWeWorkWith,CountryLandingView,CountrySelector,CtaBanner,EmployeePhoto,FaqAccordion,Footer,FormGuard,GoogleReviewsBadge,Header,Hero,JsonLd,LinkedInLink,LogoMarquee,PageHero,PageShell,Reveal,SectionEyebrow,SectionHeading,Showreel,TestimonialsSlider}.tsx
        ├── team/TeamCards.tsx
        └── views/{About,Blog,BlogPost,Careers,CareerApply,Contact,Faq,Privacy,ProjectDetail,Services,ServiceDetail,Team,Terms,Work}View.tsx
```

---

## 4. Complete System Architecture

### 4.1 High-Level Multi-Tenant Infrastructure Topology

```mermaid
flowchart TB
    subgraph PublicWebsites["Public & Portal Applications"]
        W1["Website 1: Vivexa Institute of Technology (vit.vivexatech.in)"]
        W2["Website 2: Vivexa Tech Corporate (www.vivexatech.in)"]
    end

    subgraph UnifiedAdmin["Unified Admin Panel (Vivexa-main: admin.vivexatech.in)"]
        Shell["UnifiedShell & WebsiteSwitcher"]
        VXUI["Website 2 Modules /(dashboard)/*"]
        VITUI["Website 1 Modules /secure-admin/*"]
        VXAPI["Website 2 & System APIs (/api/vivexa/*, /upload, /verify, /system/status)"]
        VITAPI["VIT ERP APIs (/api/admin/*, /portal/recordings, /student/grade-test)"]
    end

    subgraph FirebaseProj1["Firebase Project 1: VIT (vit / vit-admin)"]
        VitAuth["VIT Firebase Auth"]
        VitDB["VIT Cloud Firestore"]
    end

    subgraph FirebaseProj2["Firebase Project 2: Vivexa Tech (vivexa / vivexa-admin)"]
        VxAuth["Vivexa Firebase Auth"]
        VxDB["Vivexa Cloud Firestore"]
    end

    subgraph ExternalServices["External Third-Party Providers"]
        CLD["Shared Cloudinary Account"]
        Resend["Resend Email API"]
        CFStream["Cloudflare Stream (HLS + Webhooks)"]
        YT["YouTube Data API v3"]
        Bot["Cloudflare Turnstile & Google reCAPTCHA v3"]
    end

    W1 -->|REST / Client SDK / Admin SDK| VitAuth
    W1 -->|Client & Admin SDK| VitDB
    W1 -->|CORS grade-test POST| VITAPI
    W1 -->|Live Stream & Webhooks| CFStream
    W1 -->|Playlist Video Fetch| YT
    W1 -->|Enquiry Emails + Bot Check| Resend
    W1 --> Bot

    W2 -->|Client SDK RSC/API| VxDB
    W2 -->|Resume Raw Upload| CLD
    W2 -->|Lead Emails + Turnstile| Resend
    W2 --> Bot

    Shell --> VXUI
    Shell --> VITUI
    VXUI --> VXAPI
    VXUI -->|Named App: vivexa| VxAuth
    VXUI -->|Named App: vivexa| VxDB
    VXAPI -->|Named Admin: vivexa-admin| VxAuth
    VXAPI -->|Named Admin: vivexa-admin| VxDB
    VXAPI -->|Image Upload| CLD

    VITUI --> VITAPI
    VITUI -->|Named App: vit| VitAuth
    VITUI -->|Named App: vit| VitDB
    VITUI -->|Course Images & Videos| CLD
    VITAPI -->|Named Admin: vit-admin| VitAuth
    VITAPI -->|Named Admin: vit-admin| VitDB
    VITAPI -->|Receipt & Credential Emails| Resend
    VITAPI -->|Video Destroy| CLD
```

### 4.2 Dual Firebase Isolation Architecture (`Vivexa-main`)

```mermaid
sequenceDiagram
    participant App as Next.js Client / Route
    participant VX as Vivexa SDK ("vivexa" / "vivexa-admin")
    participant VIT as VIT SDK ("vit" / "vit-admin")

    Note over App,VIT: Client & Server Guard Checks Prevent Cross-Project Mixing
    App->>VX: getClientDb() / getAdminDb()
    VX->>VX: Compare projectId vs NEXT_PUBLIC_VIT_FIREBASE_PROJECT_ID
    alt Same projectId configured
        VX-->>App: Throws Explicit Isolation Error!
    else Distinct projectId
        VX-->>App: Returns isolated FirebaseApp("vivexa")
    end

    App->>VIT: getVitDb() / getVitAdminDb()
    VIT->>VIT: Compare projectId vs NEXT_PUBLIC_VIVEXA_FIREBASE_PROJECT_ID
    VIT-->>App: Returns isolated FirebaseApp("vit")
```

### 4.3 Multi-Country Routing & Localization Flow (`vivexatech`)

```mermaid
flowchart LR
    Req["Incoming HTTP Request"] --> Static{"Static asset or /api?"}
    Static -->|Yes| Pass["NextResponse.next()"]
    Static -->|No| Bot{"Known SEO Crawler UA?"}
    Bot -->|Yes| Pass
    Bot -->|No| InPrefix{"Starts with /in?"}
    InPrefix -->|Yes| RedirIn["301 Redirect to / + Set vivexa_country=in"]
    InPrefix -->|No| CountrySlug{"Starts with uk,us,ca,au?"}
    CountrySlug -->|Yes| SetCookie["Set vivexa_country cookie + Render /[country]/*"]
    CountrySlug -->|No| RootPath{"Path == / ?"}
    RootPath -->|No| Pass
    RootPath -->|Yes| Override{"?country=in or ?stay?"}
    Override -->|Yes| SetIn["Set vivexa_country=in + Render India Home"]
    Override -->|No| CookieCheck{"Cookie in supported slugs?"}
    CookieCheck -->|Yes| Redir307["307 Redirect to /{cookieCountry}"]
    CookieCheck -->|No| GeoHeader{"Geo Header (GB/US/CA/AU)?"}
    GeoHeader -->|Yes| RedirGeo["307 Redirect + Set cookie"]
    GeoHeader -->|No| IndiaHome["Render Default India Experience (/)"]
```

---

## 5. Complete Module Documentation

### 5.1 Unified Shell, Overview & Global Settings (`Vivexa-main`)

#### 1. Unified Shell & Website Switcher
- **Purpose:** Single administrative navigation frame wrapping both Website 1 (`/secure-admin/*`) and Website 2 (`/(dashboard)/*`), plus unified Overview (`/`) and `/global-settings`.
- **Files & Components:** `src/lib/sites.ts`, `src/components/layout/{unified-shell.tsx, unified-sidebar.tsx, website-switcher.tsx, page-transition.tsx}`.
- **Functions & Hooks:** `resolveAdminScope(pathname)` maps `/global-settings` -> `"global-settings"`, `/secure-admin*` -> `"vit"`, `/` -> `"overview"`, else `"vivexa"`; consumes `useAuth()` (Website 2) and `useVitAuth()` (Website 1).
- **Data Flow & State:** `UnifiedSidebar` polls `getPendingApprovalsCount()` every 30s when `vivexaUser` exists and subscribes to VIT `subscribePendingApprovals()` when `vitUser` is Super Admin. `WebsiteSwitcher` stores `vivexa_unified_last_scope` to `localStorage` and navigates to active session dashboard or site login route.
- **APIs & DB Ops:** None directly except child counters (`approval_requests` on both DBs).
- **Edge Cases / Caveats:** `/applications` nav link checks `"careers"` permission key instead of `"applications"`; `/employees/new` and `/blogs/new` trigger double active nav highlighting; `writeRequired` hides create actions for `"approval_required"` roles; `vivexa_unified_last_scope` is never read back on load; `src/components/layout/sidebar.tsx` and `src/components/admin/{Sidebar,Header}.tsx` are dead legacy chrome.

#### 2. Unified Overview (`/`), Global Settings (`/global-settings`) & Diagnostics API
- **Purpose:** Displays side-by-side live tenant KPIs, Firebase project isolation checks, and shared Cloudinary credential verification.
- **Files:** `src/app/page.tsx`, `src/app/global-settings/page.tsx`, `src/app/api/system/status/route.ts`.
- **Data Flow:** Fetches `GET /api/system/status`; runs parallel `getCountFromServer()` on VIT (`students`, `courses`, `admissions`, `certificates`) if `vitUser` signed in, and Website 2 (`employees`, `projects`, `services`, `careerApplications`) if `vivexaUser` signed in.
- **Edge Cases / Caveats:** `/api/system/status` is unauthenticated (exposes Firebase project IDs & Cloudinary cloud name publicly); `isolated` boolean omits cross-pair comparison (`vitClient === vivexaAdmin`).

---

### 5.2 Website 2 Admin Modules (`Vivexa-main` — `/(dashboard)/*`)

| Module | Routes & Main Files | State, Hooks & Services | Database Collections & Side Effects | Validations, Error Handling & Caveats |
|---|---|---|---|---|
| **Auth & RBAC** | `login/page.tsx`, `contexts/auth-context.tsx`, `components/auth/{auth-guard,module-guard}.tsx`, `lib/permissions.ts` | `VivexaAuthProvider` (`onAuthStateChanged`), `ensurePrimaryAdmin()`, `resolveUserPermissions()` | Reads/updates `admin_users/{uid}` and `departments` on `"vivexa"`. | **Caveats:** `ensurePrimaryAdmin` auto-resurrects deleted users; only 4 of 14 modules use `<ModuleGuard>`; `GranularCapabilities` UI missing; self-signup controlled by `NEXT_PUBLIC_ALLOW_ADMIN_SIGNUP`. |
| **Overview Dashboard** | `(dashboard)/dashboard/page.tsx`, `components/dashboard/{stat-card,quick-actions,recent-employees}.tsx` | Mounts `useEmployees`, `useProjects`, `useServices`, `useCareers`, `useApplications`. | Full reads of 5 collections to compute 8 KPI tiles and 5 recent employees. | **Caveats:** No `<ModuleGuard>`; `DashboardSkeleton` renders 4 cards while view renders 8; `recent-employees` uses `window.location.href` full reload. |
| **Employees, ID Cards & Verification** | `employees/{page,new,[id]/page,[id]/edit}`, `verify/[employeeId]/page.tsx`, `components/employees/*`, `components/id-card/*` | `useEmployees()`, `employees.ts`, `crop-image.ts`, `id-card-layout.ts`, `id-card-pdf.ts`, `authenticated-upload.ts` -> `/api/upload` & `/api/verify/[employeeId]`. | Transaction on `counters/employeeId` (`12701+`), writes `employees/{employeeId}`; Cloudinary folder `employees` (`800x800` crop); exports 2-page PDF via `html-to-image` + `jsPDF`. | **Caveats:** Public `employees` list rule leaks `phone` PII; `updateEmployee` fails to reset `profilePhotoOriginal` / `photoCrop` or update localhost `verificationUrl`; `.textField` overflows card edges on long names; missing `linkedin` & `endDate` expected by `vivexatech`. |
| **Countries Localization CMS** | `countries/{page,new,[id]/edit}`, `components/countries/*`, `hooks/use-countries.ts`, `lib/firebase/countries.ts`, `lib/seed-countries.ts` | RHF + Zod (`CountryForm`), `writePayload()`, `isCountrySlugTaken()`, starter seeder (5 countries). | Writes `countries/{slug}` (`status`, `isDefault`, `hero`, `currency`, `pricing`, `contactInfo`, `googleReviews`, `seo`). | **[Broken Contract]:** `countries.ts` drops `pages` (`about`/`contact`/`services`/`faq`) collected by `CountryForm`; slug edits create doc-ID overwrite collisions; `emailHref` fails to stay synced when `email` changes; `ogImage`/`mapsUrl`/`mapsLabel` lack UI fields. |
| **Client Logos** | `logos/{page,new,[id]/edit}`, `components/logos/*`, `hooks/use-client-logos.ts`, `lib/firebase/client-logos.ts` | Upload or external URL (blocks `javascript:`/`data:`/`vbscript:` schemes), `getClientLogos()`. | Writes `clientLogos/{autoId}` (`name`, `logoUrl`, `altText`, `websiteUrl`, `isGlobal`, `countries[]`, `sortOrder`, `status`). | **Caveat:** Allows `!isGlobal` with empty `countries[]`; `altText` auto-fill freezes after 1st char. |
| **Portfolio Projects** | `projects/{page,new,[id]/edit}`, `components/projects/*`, `hooks/use-projects.ts`, `lib/firebase/projects.ts`, `lib/seed-catalog.ts` | `ProjectForm`, `TagInput` (3 tags), `ImageUpload`, starter seeder (7 projects). | Writes `projects/{autoId}` (`slug`, `growth`, `focus`, `target`, `tags[]`, `category`, `status`). | **Caveat:** `if (status === "published" && !image)` missing `return;` (still publishes without cover image). |
| **Services Catalog** | `services/{page,new,[id]/edit}`, `components/services/*`, `hooks/use-services.ts`, `lib/firebase/services.ts`, `lib/seed-catalog.ts` | `ServiceForm` (features tag list, `sortOrder`), starter seeder (8 services). | Writes `services/{autoId}` (`name`, `slug`, `eyebrow`, `shortDescription`, `detailedDescription`, `image`, `category`, `features[]`, `status`, `sortOrder`). | **Caveat:** `vivexatech` fetches `image` without rendering it. |
| **Careers** | `careers/{page,new,[id]/edit}`, `components/careers/*`, `hooks/use-careers.ts`, `lib/firebase/careers.ts` | `CareerForm` toggling `Job` vs `Internship` fields (`duration`, `stipend` vs `employmentType`). | Writes `careerOpportunities/{autoId}`. | **Caveat:** Switching Internship -> Job keeps `employmentType: ""` visually showing `"Full-time"`. |
| **Applications** | `applications/{page,[id]/page}`, `components/applications/application-table.tsx`, `hooks/use-applications.ts`, `lib/firebase/applications.ts` | Read + status update (`new` -> `review` -> `shortlisted` -> `rejected` -> `selected`). `deleteApplication` unused. | Reads/updates `careerApplications/{autoId}`. | **Security Risk:** Renders unvalidated `resumeUrl`/`portfolioUrl` into `<a href>` (Stored XSS vector); Sidebar checks wrong module (`careers`). |
| **Blogs & Rich Text Editor** | `blogs/{page,new,[id]/edit}`, `components/blogs/{blog-form,blog-table,rich-text-editor}.tsx`, `hooks/use-blogs.ts`, `lib/firebase/blogs.ts`, `lib/seed-blogs.ts` | TipTap editor + 8s `localStorage` autosave (`vivexa-blog-draft-*`), `BlogTable` (10/page client pagination), starter seeder (3 blogs). | Writes `blogs/{autoId}` (`title`, `slug`, `excerpt`, `featuredImage`, `content` HTML, `tags[]`, `seo*`, `publishedAt`). | **Caveats:** Unsanitized preview `dangerouslySetInnerHTML` + unescaped CTA `insertButton`; TipTap ignores restored drafts after mount; Cancel keeps draft; `blogs.ts` overwrites `publishedAt`. |
| **Users (Website 2)** | `users/{page,new,[id]/page,[id]/edit}`, `components/users/*`, `lib/firebase/admin-users.ts`, `app/api/vivexa/admin/users/route.ts` | `<ModuleGuard module="users">`, `PermissionMatrix` override grid, `sendPasswordResetEmail`. | Reads/writes `admin_users/{uid}`, writes `audit_logs`, provisions Auth via `/api/vivexa/admin/users`. | **[Critical]:** Provisioning API has zero auth & overwrites duplicates; `users/new` fallback creates Auth-less UUID docs; `PermissionMatrix` wipes inherited dept rights to `"none"`; `deleteAdminUser` leaks Auth account. |
| **Departments** | `departments/{page,new,[id]/edit}`, `components/departments/*`, `lib/firebase/departments.ts` | `<ModuleGuard module="departments">`, seeds 5 default depts (`hr`, `support`, `operations`, `seo`, `management`). | Reads/writes `departments/{deptId}` + reads ALL `admin_users` to count `memberCount`. | **Caveats:** `seedPromise` caches failures forever; does not emit audit logs; blocks system dept deletion cleanly in UI (`!dept.isSystem`). |
| **Approvals** | `approvals/{page,[id]/page}`, `components/approvals/*`, `hooks/use-approval-action.ts` *[unused]*, `lib/firebase/approvals.ts` | `<ModuleGuard module="approvals">`, `computeDiff()`, `approveRequest()`, `rejectRequest()`, Conflict-of-interest `requesterId === approver.id` block. | Reads/updates `approval_requests/{id}` + target collection + `audit_logs`. | **Caveats:** `useApprovalAction` completely unused; `approveRequest` ignores `"publish"` & lacks transaction/batch; Management role locked out of content approvals (`can(request.module, "approve")`). |
| **Audit Logs** | `audit-logs/page.tsx`, `components/audit/audit-table.tsx`, `lib/firebase/audit.ts` | `<ModuleGuard module="audit_logs">`, filters (`module`, `actorId`), limit 100. | Writes/reads `audit_logs/{id}` (`timestamp`, `createdAt`). | **Caveats:** Crashes silently on `undefined`/`serverTimestamp()` inside `details`; only Users & Approvals log events; missing Firestore composite indexes. |
| **Contact Inquiries `[Missing]`** | Declared in `types/auth.ts`, `constants.ts`, `permissions.ts`, `firestore.rules:95-122` | **No hooks, services, pages, or sidebar items exist.** | Should read/update `contactInquiries/{id}` written by `vivexatech`. | Visitors' agency leads from `vivexatech` are currently invisible in `Vivexa-main`. |

---

### 5.3 Website 1 VIT Admin Modules (`Vivexa-main` — `/secure-admin/*`)

| Module Group & Routes | Key Files, Components & Services | Core Logic, API Calls & DB Operations | Caveats & Edge Cases |
|---|---|---|---|
| **VIT Auth, Staff, Approvals, Audit & Change Password** (`/login`, `/change-password`, `/users`, `/approvals`, `/audit-logs`, `/page.tsx`) | `VitAuthProvider`, `ProtectedRoute`, `RoleGuard`, `RoleDashboard`, `rbac.ts`, `verifyAdminRequest.ts`, `approvalService.ts`, `auditService.ts`, `serverAudit.ts`, `/api/admin/{users/**,auth/change-password}` | Staff profiles stored in `users/{email}` (`ADM-XXX` / `TRN-XXX` counters). `APPROVAL_REQUIRED_ACTIONS` routes sensitive deletes/cancels/fees by `Admin` into `approval_requests` reviewed by `Super Admin`. | **Caveats:** `rbac.ts` defaults unknown role strings to `Admin`; `RoleGuard` fires child listeners 1 frame before redirect; `users/[userId]` APIs use `.doc(emailKey)` vs `where("email")` lookup; `approvalService.student_delete` orphans Auth user; `approveRequest` for `fee_modification` skips receipts/emails; unassigned role permissions omit Assignments/Recordings/Settings for `Admin`. |
| **Admissions & Students** (`/admissions`, `/students`) | `StudentFormModal`, `CredentialsModal`, `ReceiptPreviewModal`, `studentIdUtils.ts`, `/api/admin/{admissions/**,students/**}` | New admission transacts `metadata/student_counter_${year}` (`VIT{YY}{NNN}`), creates Firebase Auth (`${id}@vivexatech.in`), `students`, `enrollments`, `admissions`, `student_fees`, `fees/current`, `batches.studentIds`, increments discount usage, resolves linked inquiries, writes `receipts` & emails credentials + receipt. | **Critical:** 2nd admission skips `paymentStatus`, `installments`, `fees/current`, `stats.pendingFee`; editing admission clears `batch`, `courseDuration`, `address`, `city`, `state`, `notes`; `/api/admin/students` (`ST{NNNN}`) is unused & inconsistent; rollback leaks Firestore docs; student delete fails >500 docs & leaves `assignments`/`receipts`/`batches.studentIds`. |
| **Fees, Discounts & Receipts** (`/fees`, `/fees/[studentId]`, `/discounts`) | `DiscountFormModal`, `discountService.ts`, `discountCalc.ts`, `feeValidation.ts`, `feeSync.ts`, `receiptTemplate.ts`, `receiptPdf.ts`, `firebaseUtils.ts`, `/api/admin/fees/receipt` | Stacks percentage-before-flat-before-manual discounts; validates `0 < payment <= remaining`; syncs `student_fees` <-> `students/{id}/fees/current` + `stats.pendingFee`; builds A4 HTML + `html2canvas-pro`/`jsPDF` PDF (`VIT-REC-YYYY-XXX`) + UPI QR (`QRCodeSVG`). | **Critical:** `fees/[studentId]` view burns `receipt_counter` IDs on open; manual fee creation bypasses `validateFeePayment` & skips receipts; `/api/admin/fees/receipt` relays unvalidated HTML to arbitrary recipients; `discounts` rules missing from `VIT_adminPanel/firestore.rules`; `discountService` edit cannot clear optional fields. |
| **Courses, Categories & Study Materials** (`/courses`, `/categories`, `/materials`) | `CourseFormModal`, `CourseViewModal`, `CsvImportModal`, `ImageUploadField`, `courseService.ts`, `courseCsv.ts`, `categoryService.ts`, `materialService.ts`, `/api/admin/categories/**`, `topicService.ts` *[unused]* | Course doc ID = uppercase `courseId` (`VXC-{NNN}` counter), `titleLower` uniqueness check, `\|`-delimited CSV batch importer, Cloudinary image uploads (`vivexa-courses`). Categories auto-seeded cleanly via API. Materials fan out `study_material` notifications. | **Caveats:** `CourseFormModal` & `ImageUploadField` suffer dark-mode contrast bugs (`text-gray-300`, `#050B14`); editing material wipes `topicId`; course delete leaves `topics`/`batches`/`materials`/`recordings`; `/api/admin/categories/seed` fires every `/courses` load. |
| **Batches, Attendance, Holidays & Leaves** (`/batches`, `/attendance`, `/holidays`, `/leaves`) | `batchService.ts`, `attendanceService.ts`, `holidayService.ts`, `leaveService.ts` | `batches/{BAT-ts}` syncs `trainerId` (`assignedBatchIds`) & `studentIds` (`enrolledCourses`). `attendance_records/{batchId}_{date}` blocked by `institute_holidays/{date}`; triggers `recalculateStudentAttendance()` updating student enrolled stats + day docs + monthly rollups. Leave approval notifies student. | **Caveats:** Attendance triggers O(N×M) full course scans in a loop; changing batch trainer leaves old `assignedBatchIds` stale; deleting batch orphans students' `enrolledCourses`; `holidays` fanout uses unbounded non-batched notifications. |
| **Live Classes, Meet, Recordings & Assignments** (`/classes`, `/recordings`, `/assignments`) | `liveClassAdminService.ts`, `youtube.ts`, `streaming/cloudflare.ts`, `classSessionService.ts`, `RecordingFormModal`, `VideoUploadField`, `recordingAdminService.ts`, `recordingService.ts`, `assignmentService.ts`, `/api/admin/{live-classes/**,recordings/delete}`, `/api/portal/recordings` | Schedules YouTube live classes (`playbackMode: "youtube"`) + legacy Google Meet `class_sessions`; uploads Cloudinary MP4/WebM/MOV (<=500MB) mirrored to `students/{id}/recordings`; creates `assignments` mirrored to `students/{id}/assignments`. | **Critical:** Live-class `youtube` mode incompatible with `Vivexa-Institude-of-Technology`; `/api/portal/recordings` unauthenticated; `recordings/delete` deletes DB then returns 404 when empty; `assignments` & `recordings` pages leak 3 `onSnapshot` listeners each; Trainers have unguarded delete access on all recordings; `assignments` lacks grading/edit/delete UI. |
| **Tests, Question Bank & Auto-Grading** (`/tests`, `/tests/[testId]`, `/tests/[testId]/assign`, `/tests/question-bank`) | `TestCsvImportModal`, `TestCsvExportModal`, `testService.ts`, `testCsv.ts`, `questionBankService.ts`, `testAssignmentService.ts`, `/api/student/grade-test` | Maintains `institute_tests/{testId}` + shared `question_bank/{questionId}`. Assigns to student/students/batch/course -> writes `students/{id}/tests`, `test_attempts`, `test_assignments`. Auto-grades MCQ answers via Admin API. | **Critical:** Plaintext `correctAnswer` copied onto `students/{id}/tests` & readable in `institute_tests`; omits `marks` per question; creating test with existing `testId` wipes questions; Trainer UI permission contradicted by rules; non-transactional `grade-test` double-submit race; free-text answer box fragile. |
| **Certificates & Verification** (`/certificates`, `/certificates/generate`, `/verify`) | `certificateEligibility.ts`, `certificateService.ts`, `/public/certificate-template.svg` | Verifies 3 eligibility gates (`Paid` fee + `100%` progress + 0 pending enabled tests). Renders 3508×2480 DOM + `QRCodeSVG` (`vit.vivexatech.in/verify?id=...`), uploads PNG to Cloudinary, writes `certificates/{VIT-YYYY-XXX}` & student mirror + counter + audit. | **Critical:** `/secure-admin/verify` broken (reads wrong field names `courseName`/`imageUrl`/`pdfUrl`/`completionDate`); `/generate` computes next ID without `generateCertificateId()` transaction; certificate delete fails to clean student subcollection or decrement counter. |
| **Inquiries CRM, Banners, Notices, Analytics & Settings** (`/admission-enquiries`, `/banners`, `/notices`, `/analytics`, `/settings`, `/enquiries` [stub]) | `Inquiry*` modals/overview/panel, `BannerFormModal`, `NoticeFormModal`, `{inquiry,banner,notice,settings}Service.ts`, Recharts analytics | Merges `institute_inquiries` (`INQ-YYYY-NNNN`) + mobile `course_enquiries` (`app_*`) with follow-ups & CRM funnel charts; manages hero `banners`, `notices` (marquee/popup/homepage flags), Recharts stats, and `appConfig/{institute,main}` branding & UPI settings. | **Caveats:** Converting `app_*` inquiry fails (`getInquiryById` ignores `course_enquiries`); `banners` & `notices` lack rules in `VIT_adminPanel/firestore.rules`; `analytics` chart uses near-invisible white-theme grid strokes (`#ffffff10`/`#e5e7eb`); edit modals cannot clear optional dates/links. |

---

### 5.4 Website 1 Public Site & Student/Staff Portal (`Vivexa-Institude-of-Technology`)

| Module | Routes & Files | Core Behavior & Integrations | Caveats & Broken Contracts |
|---|---|---|---|
| **Public Site & Local SEO** | `app/(public)/{page,about,admissions,contact,courses/[slug],faq,locations/[slug],verify,privacy,terms,delete-account}`, `BannerCarousel`, `NoticeMarquee`, `NoticePopup`, `FloatingEnquiry`, `lib/{coursesData,faqsData,locationsData,getPublicCourses,siteConfig}.*`, `api/{admission,contact}/route.js` | SSR fetches courses via Firestore REST (`revalidate: 300`); 10 static course curriculum pages & 11 Gurugram local SEO neighborhood pages (`LocalBusiness` + `FAQPage` JSON-LD); Google reCAPTCHA v3 + Resend enquiries; client SDK certificate check + `jsPDF` + LinkedIn deep link; direct `accountDeletionRequests`. | `courses/[slug]` 404s for Firestore `course.id` links; `AdmissionClient` ignores `?course=` & has dead syllabus button; `banners`/`notices` lack Firestore rules; Client SDK writes inside `api/{admission,contact}` require open DB write rules & interpolate unescaped HTML in emails; NAP/address/map coordinates conflict across 4+ files; `"Vivek Institute"` typo on `courses/[slug]`. |
| **Student LMS Portal** | `app/portal/{page,login,change-password,courses/**,classes,live-classes/[id],recordings/**,attendance,materials,exams/**,results,certificates,fees,calendar,notifications,progress,profile,support,settings}`, `PortalAuthContext`, `PortalDataContext`, `useStudentPortalData`, `useAuthorizedLiveClasses`, `ClassroomPlayer`, `gradeTestApi.ts` | Email/password login + forced password change; 14 live `onSnapshot` listeners; polls `/api/portal/live-classes` (20s); signed HLS live & recorded streams via `hls.js`; MCQ countdown exam -> cross-origin `POST /api/student/grade-test`; receipt preview/print via `receiptHtml.ts`; notification read batching. | `[Critical]` Live playback incompatible with Admin `youtube` mode & `status.ts` ignores `completed`; `[Critical]` `[testId]/page.tsx` answers array stays empty on async load & sends `instituteTestId` instead of `test.id`; `useStudentPortalData` reads only `attendance.docs[0]`; `ClassroomPlayer` restarts `hls.js` on parent re-render; `notificationService` links `/profile/fee` (404 vs `/portal/fees`); `ClassesPage` crashes on `undefined` batch/course fields; legacy `receiptHtml` lacks logo/signature/discount lines; `mux.ts` throws stub errors. |
| **Staff Live-Class & SEO Portals** | `app/portal/staff/{layout,live-classes/page,live-classes/[id]/page,seo/page}.tsx`, `lib/portalAuth.ts`, `lib/liveClasses/*`, `app/api/admin/live-classes/**`, `app/api/webhooks/cloudflare-stream/route.ts` | Staff live-class manager creates Cloudflare Stream live inputs & displays one-time RTMPS ingest keys; webhook updates status/recording; SEO tab panel previews SERP/JSON-LD/NAP/integrations across 8 tabs. | Locks out `Vivexa-main` staff (`staff/{uid}` doesn't exist; `users/{email}` does; `STAFF_ROLES` misses `trainer`/`teaching team`/`super admin`); webhook fails-open if secret unset & validates wrong secret header + snake_case `live_input`; Staff SEO changes vanish on reload & PageSpeed key always shows `"Not Set"` client-side; `DELETE /live-classes/[id]` orphans Cloudflare stream inputs. |

---

### 5.5 Website 2 Public Corporate Site (`vivexatech`)

| Module | Routes & Files | Core Behavior & Integrations | Caveats & Broken Contracts |
|---|---|---|---|
| **Localization & Middleware Engine** | `middleware.ts`, `lib/{countries,navigation,money,site,seo,schema}.ts`, `app/{layout,page,[country]/**}`, `CountrySelector`, `CountriesWeWorkWith` | Serves India on `/`; international hubs on `/uk`, `/us`, `/ca`, `/au`. Geo-IP (`x-vercel-ip-country`/`cf-ipcountry`) & `vivexa_country` cookie redirect visitors via `307`, `/in` -> `301`, SEO bots bypassed. `unstable_cache` loads `countries` (`60s`) with 5 hardcoded fallbacks. | `middleware.ts` hardcodes `uk,us,ca,au` slugs & `GEO_MAP`; `CountryLandingView` & `Hero` drop `/uk\|/us\|/ca\|/au` prefix on links; 10+ routes render double `\| Vivexa Tech · Vivexa Tech` `<title>`; `<html lang="en-IN">` & Gurugram schema hardcoded globally; `Country.pages` overrides dropped by `Vivexa-main`. |
| **Dynamic Content Views & Cache Sync** | `app/components/views/*`, `lib/{projects,services,blogs,careers,client-logos,employees,sanitize-html}.ts`, `app/api/revalidate/route.ts`, `TeamCards.tsx` | All content collections queried from Website 2 Firestore via `unstable_cache` (`60s–300s`) with static code fallbacks for projects/services/countries (`[]` for blogs/logos/careers). Sanitized HTML rendering via `sanitize-html` (`cleanHtml` + auto `<figure><figcaption>` image wrapper). | `/blog/[slug]` 404s under rules (missing `status == "published"` filter); `/api/revalidate` is unauthenticated; `Vivexa-main` never calls `/api/revalidate`; `TeamCards` hardcodes Vivek bio for `12701` and defaults LinkedIn/endDate missing from Admin; `sitemap.ts` lacks `revalidate`; uncached detail queries execute twice (`React.cache` missing). |
| **Public Forms & Resumes Pipeline** | `ContactForm`, `CareerApplyForm`, `Footer` (newsletter UI), `FormGuard`, `lib/{form-security,inquiries,resume-upload,resend}.ts`, `app/api/{contact,careers/apply}/route.ts` | Client `FormData` + honeypot `website` + `startedAt` timer (2s–8h) + Turnstile token. Contact writes `contactInquiries` + Resend email. Careers validates open job, uploads raw resume (`vivexa/resumes` on Cloudinary), writes `careerApplications`, emails HR. | Contact submissions invisible in `Vivexa-main` (no UI); Turnstile fails-open when env keys blank & breaks after client navigation + hydration `Date.now()` mismatch; `careers/apply` hardcodes Indian phone rules & uploads before DB check; resume extension check uses lenient OR logic; `Footer` newsletter is fake state-only UI. |

---

## 6. Complete Database Documentation

The platform uses **two strictly separated Google Cloud Firestore projects** (NoSQL document stores). No SQL/relational engine is used.

---

### 6.1 Database 1 — Firebase Project 2 (`vivexa` / Website 2: Vivexa Tech)

#### A. Entity Relationship Diagram (`vivexa`)

```mermaid
erDiagram
    DEPARTMENTS ||--o{ ADMIN_USERS : "grants defaultPermissions"
    ADMIN_USERS ||--o{ APPROVAL_REQUESTS : "requests / decides"
    ADMIN_USERS ||--o{ AUDIT_LOGS : "triggers actorId"
    COUNTERS ||--|| EMPLOYEES : "increments 12701+"
    COUNTRIES ||--o{ CLIENT_LOGOS : "targets country slugs"
    CAREER_OPPORTUNITIES ||--o{ CAREER_APPLICATIONS : "receives opportunityId"

    ADMIN_USERS {
        string id PK "Firebase Auth UID"
        string email
        string displayName
        string status "active|inactive|suspended|revoked"
        boolean isSuperAdmin
        string[] departments
        map permissions "AppModule overrides"
    }
    DEPARTMENTS {
        string id PK "hr|support|operations|seo|management|custom"
        string name
        boolean isSystem
        map defaultPermissions
    }
    EMPLOYEES {
        string employeeId PK "12701+"
        string name
        string designation
        string phone
        string employeeType "Employee|Intern"
        string status "Active|Inactive"
    }
    COUNTRIES {
        string slug PK "in|uk|us|ca|au"
        string code "IN|GB|US|CA|AU"
        boolean isDefault
        map currency
        map pricing
        map contactInfo
        map hero
        map seo
    }
    CAREER_OPPORTUNITIES {
        string id PK
        string title
        string type "Job|Internship"
        string status "draft|published|closed"
    }
    CAREER_APPLICATIONS {
        string id PK
        string opportunityId FK
        string resumeUrl
        string status "new|review|shortlisted|rejected|selected"
    }
    CONTACT_INQUIRIES {
        string id PK
        string name
        string email
        string phone
        string status "new"
    }
```

#### B. Collections & Schema Reference (`vivexa`)

| Collection | Doc ID Pattern | Fields (`name: type [req/opt] — notes`) | Rules (`Vivexa-main/firestore.rules`) |
|---|---|---|---|
| `admin_users` | Firebase Auth `uid` *(or UUID if API failed)* | `email: string [req]`, `displayName: string [req]`, `jobTitle: string [opt]`, `departments: string[] [req]`, `reportingManagerId: string [opt]`, `status: "active"\|"inactive"\|"suspended"\|"revoked" [req]`, `isSuperAdmin: boolean [req]`, `permissions: map [req]`, `capabilities: { canApprove?: bool, canDelete?: bool } [opt]`, `lastLoginAt: Timestamp [opt]`, `createdAt: Timestamp [req]`, `updatedAt: Timestamp [req]`, `createdById: string [opt]` | `read, write: isSignedIn()` *[Weak]* |
| `departments` | System key (`hr`, `support`, `operations`, `seo`, `management`) or slug | `name: string [req]`, `description: string [req]`, `status: "active"\|"inactive" [req]`, `defaultPermissions: Record<AppModule, PermissionLevel> [req]`, `isSystem: boolean [req]`, `createdAt: Timestamp [req]`, `updatedAt: Timestamp [req]` | `read, write: isSignedIn()` *[Weak]* |
| `employees` | Auto-increment string (`"12701"+`) | `employeeId: string [req]`, `name: string [req]`, `designation: string [req]`, `phone: string [req]`, `employeeType: "Employee"\|"Intern" [req]`, `profilePhoto: string [opt]`, `profilePhotoOriginal: string [opt]`, `photoCrop: { x, y, zoom } [opt]`, `joinedDate: string [req]`, `status: "Active"\|"Inactive" [req]`, `verificationUrl: string [req]`, `createdAt: Timestamp [req]`, `updatedAt: Timestamp [req]` *(Public site also checks optional `linkedin`, `endDate`)* | `get, list: true`; `write: isSignedIn()` *[Exposes `phone` publicly]* |
| `counters` | `"employeeId"` | `value: number [req]` (transactional counter starting at `12701`) | `read, write: isSignedIn()` |
| `countries` | Initial `slug` (`"in"`, `"uk"`, `"us"`, `"ca"`, `"au"`) | `slug: string [req]`, `name: string [req]`, `code: string [req]`, `flag: string [req]`, `flagImage: string [opt]`, `image: string [opt]`, `shortDescription: string [req]`, `status: "published"\|"draft" [req]`, `isDefault: boolean [req]`, `showOnHomepage: boolean [req]`, `sortOrder: number [req]`, `destinationUrl: string [req]`, `hero: map`, `currency: map`, `pricing: map`, `contactInfo: map`, `googleReviews: map`, `seo: map`, `pages?: map` *(dropped by `countries.ts`)*, `createdAt`, `updatedAt` | `read: isSignedIn() \|\| isPublished()`; `write: isSignedIn()` |
| `clientLogos` | Auto ID | `name: string [req]`, `logoUrl: string [req]`, `altText: string [req]`, `websiteUrl: string [opt]`, `status: "published"\|"draft" [req]`, `sortOrder: number [req]`, `isGlobal: boolean [req]`, `countries: string[] [req]`, `createdAt`, `updatedAt` | `read: isSignedIn() \|\| isPublished()`; `write: isSignedIn()` |
| `projects` | Auto ID | `name: string [req]`, `slug: string [req]`, `description: string [req]`, `location: string [req]`, `country: string [req]`, `growth: string [req]`, `focus: string [req]`, `target: string [req]`, `websiteUrl: string [opt]`, `tags: string[] [req]`, `image: string [opt]`, `category: string [req]`, `status: "published"\|"draft" [req]`, `createdAt`, `updatedAt` | `read: isSignedIn() \|\| isPublished()`; `write: isSignedIn()` |
| `services` | Auto ID | `name: string [req]`, `slug: string [req]`, `eyebrow: string [req]`, `shortDescription: string [req]`, `detailedDescription: string [req]`, `image: string [opt]`, `category: string [req]`, `features: string[] [req]`, `status: "published"\|"draft" [req]`, `sortOrder: number [req]`, `createdAt`, `updatedAt` | `read: isSignedIn() \|\| isPublished()`; `write: isSignedIn()` |
| `blogs` | Auto ID | `title: string [req]`, `slug: string [req]`, `excerpt: string [req]`, `featuredImage: string [opt]`, `featuredImageAlt: string [opt]`, `category: string [req]`, `tags: string[] [opt]`, `author: string [req]`, `content: string (HTML) [req]`, `status: "draft"\|"published" [req]`, `publishedAt: string [opt]`, `seoTitle`, `seoDescription`, `focusKeyword`, `canonicalUrl`, `createdAt`, `updatedAt` | `read: isSignedIn() \|\| isPublished()`; `write: isSignedIn()` |
| `careerOpportunities` | Auto ID | `title: string [req]`, `type: "Job"\|"Internship" [req]`, `department: string [req]`, `location: string [req]`, `workType: "On-site"\|"Hybrid"\|"Remote" [req]`, `employmentType: string [opt]`, `shortDescription`, `fullDescription`, `responsibilities: string[]`, `requirements: string[]`, `openings: number`, `deadline: string`, `keepOpen: boolean`, `duration?: string`, `stipend?: string`, `status: "draft"\|"published"\|"closed"`, `createdAt`, `updatedAt` | `read: isSignedIn() \|\| isPublished()`; `write: isSignedIn()` |
| `careerApplications` | Auto ID | `opportunityId: string [req]`, `opportunityTitle: string [req]`, `opportunityType: string [req]`, `name: string [req]`, `email: string [req]`, `phone: string [req]`, `location: string [req]`, `resumeUrl: string [req]`, `portfolioUrl: string [opt]`, `coverLetter: string [opt]`, `status: "new"\|"review"\|"shortlisted"\|"rejected"\|"selected" [req]`, `createdAt`, `updatedAt` | `read, update, delete: isSignedIn()`; `create: public` with key/length checks (`name < 120`, `email < 200`, `status == "new"`) |
| `contactInquiries` | Auto ID | `name: string [req]`, `email: string [req]`, `phone: string [req]`, `company: string [opt]`, `subject: string [req]`, `message: string [req]`, `services: string[] [opt]`, `budget: string [opt]`, `status: "new" [req]`, `createdAt`, `updatedAt` *(No Admin UI yet)* | `read, update, delete: isSignedIn()`; `create: public` with key/length checks |
| `approval_requests` | Auto ID | `module`, `action ("create"\|"update"\|"delete"\|"publish")`, `targetCollection`, `targetDocId?`, `title`, `summary?`, `requesterId`, `requesterName`, `requesterEmail`, `requesterDepartmentId?`, `status ("pending"\|"approved"\|"rejected")`, `currentData?`, `proposedData?`, `diff[]`, `decision?`, `rejectionReason?`, `appliedAt?`, `createdAt`, `updatedAt` | `read, create, delete: isSignedIn()`; `update: status != "approved" \|\| requesterId != uid` |
| `audit_logs` | Auto ID | `actorId`, `actorName`, `actorEmail`, `action`, `module`, `resourceType`, `resourceId?`, `resourceName?`, `details?`, `approvalRequestId?`, `timestamp`, `createdAt` | `read, create: isSignedIn()`; `update, delete: false` |

- **Required Website 2 Indexes (Missing `firestore.indexes.json` in `Vivexa-main`):**
  1. `approval_requests`: `(status ASC, createdAt DESC)` (`approvals.ts:102-106`)
  2. `audit_logs`: `(module ASC, timestamp DESC)`, `(actorId ASC, timestamp DESC)`, `(module ASC, actorId ASC, timestamp DESC)` (`audit.ts:64-75`)

#### C. Sample JSON Structures (`vivexa`, Fictional Illustrative Payloads)
```json
// countries/uk
{
  "slug": "uk",
  "name": "United Kingdom",
  "code": "GB",
  "flag": "🇬🇧",
  "status": "published",
  "isDefault": false,
  "showOnHomepage": true,
  "sortOrder": 2,
  "destinationUrl": "/uk",
  "currency": { "code": "GBP", "symbol": "£", "name": "British Pound" },
  "pricing": { "budgetOptions": ["Under £2,500", "£2,500 - £7,500", "£7,500+"], "samplePricingNote": "Illustrative ranges in GBP" }
}
```

---

### 6.2 Database 2 — Firebase Project 1 (`vit` / Website 1: Vivexa Institute of Technology)

#### A. Entity Relationship Diagram (`vit`)

```mermaid
erDiagram
    COURSES ||--o{ BATCHES : "groups courseId"
    COURSES ||--o{ ADMISSIONS : "enrolls into"
    USERS ||--o{ BATCHES : "trains (trainerId)"
    BATCHES ||--o{ ATTENDANCE_RECORDS : "tracks daily roll"
    BATCHES ||--o{ LIVE_CLASSES : "broadcasts batchIds"
    BATCHES ||--o{ RECORDINGS : "stores VOD batchId"
    STUDENTS ||--|| STUDENT_FEES : "tracks ledger"
    STUDENT_FEES ||--o{ RECEIPTS : "issues invoice"
    DISCOUNTS ||--o{ ADMISSIONS : "reduces fee"
    STUDENTS ||--o{ CERTIFICATES : "earns verified cert"
    INSTITUTE_INQUIRIES ||--o| ADMISSIONS : "converts inquiryId"
    INSTITUTE_TESTS ||--o{ QUESTION_BANK : "references questions"
    INSTITUTE_TESTS ||--o{ TEST_ATTEMPTS : "records scores"

    STUDENTS {
        string studentId PK "VIT26001 or ST0001"
        string uid "Firebase Auth UID"
        string email "synthetic login email"
        string personalEmail
        string courseId FK
        string batchId FK
        map stats
    }
    ADMISSIONS {
        string id PK
        string studentId FK
        string[] courses
        number discount
        string status "active|cancelled"
    }
    STUDENT_FEES {
        string studentId PK
        number originalFee
        number discount
        number totalFee "net payable"
        number paidAmount
        number remainingFee
        string paymentStatus "Pending|Partial|Paid"
        array installments
    }
    COURSES {
        string courseId PK "VXC-001"
        string title
        number price "selling"
        number originalPrice "MRP"
    }
    LIVE_CLASSES {
        string id PK
        string courseId FK
        string[] courseIds
        string[] batchIds
        string playbackMode "youtube|secure|legacy"
        string status "upcoming|live|completed|cancelled"
    }
```

#### B. Top-Level Collections & Subcollections (`vit`)

| Collection Path | Doc ID Format | Core Fields & Subcollections | Rules (`VIT_adminPanel/firestore.rules`) |
|---|---|---|---|
| `users` | Lowercase email *(API)* | `uid`, `staffId` (`ADM-XXX`/`TRN-XXX`), `email`, `fullName`, `role` (`Super Admin`/`Admin`/`Trainer`/`Teaching Team`), `status`, `mustChangePassword`, `assignedBatchIds[]`, `createdBy`, `lastPasswordResetBy`, `createdAt`, `updatedAt` | `read: owner \|\| activeAdmin`; `write: Super Admin` *(looks up `users/$(token.email)`, case-sensitive risk)* |
| `approval_requests` | Auto ID | `actionType` (`student_delete`, `fee_modification`, `admission_cancel`, `certificate_cancel`, `batch_delete`, `course_delete`), `status`, `requestedBy`, `targetId`, `payload`, `reviewedBy`, `createdAt` | Read/Create: `isActiveAdmin()`; Update: `Super Admin` |
| `audit_logs` | Auto ID | `userId`, `userEmail`, `userName`, `role`, `action`, `resource`, `resourceId`, `details`, `ip`, `status`, `performedBy`, `createdAt` | Read: `Super Admin`; Create: `isActiveAdmin()`; Update/Delete: `false` |
| `students` | `VIT{YY}{NNN}` or `ST{NNNN}` | `uid`, `studentId`, `fullName`, `parentName`, `email` (login), `personalEmail`, `phone`, `course`, `courseDisplayName`, `courseId`, `batch`, `batchId`, `address`, `city`, `state`, `joinDate`, `status`, `role`, `enrolledCourse`, `enrolledCourses[]`, `stats`, `preferences`, `mustChangePassword`, `studentPhotoUrl`, `aadhaarUrl` | Read: `activeAdmin \|\| owner`; Owner Update limited to `preferences`, `updatedAt`, `mustChangePassword`; Delete: `Super Admin` |
| `students/{sid}/enrollments` | `courseId` | `courseId`, `title`, `instructor`, `batch`, `batchId`, `progress`, `totalClasses`, `completedClasses`, `attendancePercentage`, `isLiveNow`, `liveTopic` | Subcollection rule (`activeAdmin` write; `owner` read) |
| `students/{sid}/fees` | `"current"` | `totalFee`, `paidAmount`, `dueAmount`, `remainingFee`, `dueDate`, `nextDueDate`, `paymentStatus`, `installmentType`, `transactions[]`, `syncedAt` | Subcollection rule (`activeAdmin` read / `isAdminNotTrainer` write; `owner` read) |
| `students/{sid}/certificates` | `VIT-YYYY-XXX` | `id`, `courseId`, `courseName`, `issueDate`, `issueMonth`, `issueYear`, `certificateUrl`, `thumbnailUrl`, `grade`, `verifyUrl` | Read: `admin \|\| owner` |
| `students/{sid}/notifications` | Auto ID | `type`, `title`, `message`, `time`, `isRead`, `readAt`, `route`, `createdAt` | Owner update `['isRead','readAt']` |
| `students/{sid}/tests` | `testId` | `title`, `courseId`, `type`, `dueDate`, `questions`, `questionItems[]` *(plaintext `correctAnswer`)*, `duration`, `timeLimitInSeconds`, `maxScore`, `passingMarks`, `status`, `enabled`, `assigned`, `instituteTestId`, `score`, `completedAt` | Owner update without key restrictions *[Vulnerability]* |
| `students/{sid}/testHistory` | `${instituteTestId}_{ts}` | `courseId`, `title`, `date`, `score`, `maxScore`, `type`, `passed`, `testId`, `createdAt` | Owner create allowed *[Vulnerability]* |
| `students/{sid}/attendance` | `${batchId}_{date}` & `${courseId}_{YYYY-MM}` | Day summary & monthly arrays (`present[]`, `absent[]`, `late[]`, `upcoming[]`, `percentage`) | Read: `admin \|\| owner` |
| `students/{sid}/classes`, `recordings`, `assignments`, `achievements`, `calendarEvents`, `progress/summary` | Composite / `ASG-ts` / `REC-ts` / `summary` | Mirrors of class Meet links, recordings, assignments, progress | Subcollection rule (`activeAdmin \|\| owner` read) |
| `admissions`, `student_fees`, `receipts`, `discounts` | Auto ID / `studentId` / `VIT-REC-YYYY-XXX` / Auto ID | Full admission record; `student_fees` ledger (`installments[]`); A4 `receipts`; `discounts` promo rules | `student_fees` & `receipts`: `isAdminNotTrainer()`; **`discounts` missing from rules!** |
| `courses`, `courses/{cid}/topics`, `categories`, `batches`, `study_materials` | `VXC-{NNN}` / `TOP-{ts}` / `slug` / `BAT-{ts}` / `MAT-{ts}` | Catalog, curriculum topics (`topicService` unused), categories, batch schedules/studentIds, study resources | `courses`/`categories`: `read: true`; `batches`/`materials`: `read: isSignedIn()` |
| `live_classes`, `live_class_secrets`, `class_sessions` | Auto ID / `liveClassId` / `${batchId}_{date}` | Live stream metadata (`youtube` vs `cloudflare`), ingest secret keys (Admin-only), legacy Google Meet links | `live_classes` & `live_class_secrets` omitted from `VIT_adminPanel/firestore.rules` (Admin SDK only per snippet) |
| `attendance_records`, `institute_holidays`, `leave_requests`, `assignments`, `recordings` | `${batchId}_{date}` / `YYYY-MM-DD` / Auto / `ASG-{ts}` / `REC-{ts}` | Attendance sheets, holiday calendar, leave workflow, assignments, Cloudinary VOD library | `attendance`/`holidays` by `isActiveAdmin`; `leave_requests` student create; `assignments`/`recordings` `read: isSignedIn()` |
| `institute_tests`, `question_bank`, `test_assignments`, `test_attempts` | `testId` / `questionId` / composite | Quiz bank, MCQ templates *(contains `correctAnswer`!)*, batch assignment logs, attempt grades | `institute_tests` `read: isSignedIn()`; `test_attempts` `create: isSignedIn()` *[Vulnerable]* |
| `certificates`, `institute_inquiries`, `course_enquiries`, `banners`, `notices`, `appConfig`, `metadata` | `VIT-YYYY-XXX` / Auto / `"institute","main"` / Counter IDs | Issued certs, Web (`INQ-YYYY-NNNN`) & Mobile (`course_enquiries`) CRM leads, Hero banners, Marquee/popup notices, branding/UPI, 8 atomic counters | `certificates`/`appConfig` `read: true`; `inquiries` `create: true`; **`banners` & `notices` missing from rules!** |
| *(Rules-only / No UI)* | Various | `admission_enquiries`, `contact_messages`, `enquiries`, `accountDeletionRequests`, `course_discussions` | Declared in `VIT_adminPanel/firestore.rules` (written by Website 1 site or legacy mobile app) |

- **`VIT_adminPanel/firestore.indexes.json` (5 Composite Indexes):** `approval_requests (status ASC, createdAt DESC)`, `admission_enquiries (status ASC, createdAt DESC)`, `institute_inquiries (phoneNormalized ASC, createdAt DESC)`, `institute_inquiries (status ASC, createdAt DESC)`, `institute_inquiries (nextFollowUpDate ASC, status ASC)`. *(Currently absent from `Vivexa-main`.)*

---

## 7. Complete API Documentation

Across all active codebases there are **37 route handler files**: **23** in `Vivexa-main`, **11** in `Vivexa-Institude-of-Technology`, and **3** in `vivexatech`. (`VIT_adminPanel` contains 19 VIT routes matching `Vivexa-main`.)

### 7.1 API Summary Directory

#### A. Unified & Website 2 APIs (`Vivexa-main` — 4 Endpoints)
1. `GET /api/system/status` (`src/app/api/system/status/route.ts`) — Public *[Gap]* — Returns Firebase project IDs, isolation boolean, and integration config flags.
2. `POST /api/upload` (`src/app/api/upload/route.ts`) — Bearer token (`identitytoolkit:lookup`) — Validates blob <=5MB and uploads base64 image to Cloudinary (`employees` 800×800 or 1600 limit).
3. `GET /api/verify/[employeeId]` (`src/app/api/verify/[employeeId]/route.ts`) — Public — Reads Website 2 Admin SDK `employees/{employeeId}` and returns redacted `PublicEmployee`.
4. `POST /api/vivexa/admin/users` (`src/app/api/vivexa/admin/users/route.ts`) — **Unauthenticated `[Critical]`** — Provisions Firebase Auth user + overwrites `admin_users/{uid}` + writes `audit_logs`.

#### B. Website 1 VIT APIs inside `Vivexa-main` (19 Endpoints)
5. `POST /api/admin/admissions` — `verifyAdminNotTrainerRequest` — Creates Auth user + `students/{VITyyNNN}` + `enrollments` + `admissions` + `student_fees` + `receipts` + email notifications.
6. `PATCH /api/admin/admissions/[admissionId]` — `verifyAdminNotTrainerRequest` — Updates admission & basic student profile fields.
7. `POST /api/admin/auth/change-password` — `verifyAdminRequest` — Changes Firebase Auth staff password & clears `mustChangePassword`.
8. `GET, POST, PATCH, DELETE /api/admin/categories` — `verifyAdminNotTrainerRequest` — Full CRUD on `categories/{slug}`.
9. `POST /api/admin/categories/seed` — `verifyAdminNotTrainerRequest` — Idempotently seeds 5 `DEFAULT_COURSE_CATEGORIES`.
10. `POST /api/admin/fees/receipt` — `verifyAdminNotTrainerRequest` — Emails `receiptHtml` to `to` via Resend (`emailService.ts`).
11. `GET, POST /api/admin/live-classes` — `verifyAdminRequest` + Trainer batch checks — Lists up to 200 live classes; creates YouTube-mode `live_classes`.
12. `GET /api/admin/live-classes/[id]/ingest` — `verifyAdminRequest` — Fetches Cloudflare RTMPS ingest details from `live_class_secrets/{id}` *(unused in UI)*.
13. `POST /api/admin/live-classes/[id]/end` — `verifyAdminRequest` — Ends Cloudflare stream if present & sets `status = "completed"`.
14. `POST /api/admin/live-classes/[id]/cancel` — `verifyAdminRequest` — Sets `live_classes/{id}.status = "cancelled"`.
15. `POST /api/admin/recordings/delete` — `verifyAdminRequest` — Deletes student recording mirrors, `recordings/{id}`, and Cloudinary video asset.
16. `POST /api/admin/students` — `verifyAdminNotTrainerRequest` — Legacy `ST{NNNN}` creator *(unused in UI)*.
17. `PATCH, DELETE /api/admin/students/[studentId]` — `PATCH`: Admin; `DELETE`: `Super Admin` — Edits profile/Auth disabled or purges student + subcollections + Auth user + `student_fees`.
18. `POST /api/admin/students/[studentId]/reset-password` — `verifyAdminNotTrainerRequest` — Updates student password + sets `mustChangePassword: true`.
19. `POST /api/admin/users` — `verifyAdminNotTrainerRequest` (Super Admin required for Super Admin role) — Creates staff Auth user (`ADM-XXX`/`TRN-XXX`) + `users/{emailLower}`.
20. `PATCH, DELETE /api/admin/users/[userId]` — `verifyAdminNotTrainerRequest` + Super Admin/self guard — Suspends/reactivates or deletes staff account.
21. `POST /api/admin/users/[userId]/reset-password` — `verifyAdminNotTrainerRequest` + guards — Sets temporary staff password & `mustChangePassword: true`.
22. `GET /api/portal/recordings` — **Unauthenticated `[Critical]`** — Fetches batch YouTube playlist videos (`?batchId=`).
23. `POST /api/student/grade-test` — `verifyStudentRequest` (CORS enabled) — Grades submitted `answers` against `students/{id}/tests/{testDocId}`, updates test, `testHistory`, `test_attempts`.

#### C. Website 1 Portal & Public APIs (`Vivexa-Institude-of-Technology` — 11 Endpoints)
24. `POST /api/admission` (`app/api/admission/route.js`) — reCAPTCHA v3 (`>= 0.5`) — Writes `institute_inquiries` via Client SDK + emails via Resend.
25. `POST /api/contact` (`app/api/contact/route.js`) — reCAPTCHA v3 (`>= 0.5`) — Emails via Resend + writes `contact_messages` via Client SDK.
26. `POST /api/webhooks/cloudflare-stream` — Optional `?secret=` / `x-webhook-secret` — Applies Cloudflare live/recording status updates to `live_classes`.
27. `GET, POST /api/admin/live-classes` — `requireStaff` — Lists/creates Cloudflare Stream `live_classes` + `live_class_secrets`.
28. `GET, PATCH, DELETE /api/admin/live-classes/[id]` — `requireStaff` — Manages individual Cloudflare live class docs.
29. `POST /api/admin/live-classes/[id]/end` — `requireStaff` — Stops Cloudflare live input & sets `status: "completed"`.
30. `GET /api/admin/live-classes/[id]/ingest` — `requireStaff` — Reads RTMPS server URL & key from `live_class_secrets`.
31. `GET /api/portal/live-classes` — `getPortalStudent` — Filters authorized classes (`now`, `upcoming`, `recorded`) for student.
32. `GET /api/portal/live-classes/[id]` — `getPortalStudent` — Returns sanitized student live class metadata.
33. `POST /api/portal/live-classes/[id]/authorize-playback` — `getPortalStudent` — Generates signed expiring HLS URL via Cloudflare Stream (`live` or `recording`).
34. `GET /api/portal/recordings` — `getPortalStudent` — Returns `classroomRecordings` + batch YouTube playlist videos (`youtube`, `youtubeError`).

#### D. Website 2 Public Corporate APIs (`vivexatech` — 3 Endpoints)
35. `POST /api/contact` (`vivexatech/app/api/contact/route.ts`) — Honeypot + timestamp + rate limit + Turnstile — Stores `contactInquiries` + notifies via Resend.
36. `POST /api/careers/apply` (`vivexatech/app/api/careers/apply/route.ts`) — Honeypot + timestamp + rate limit + Turnstile — Uploads resume raw file to Cloudinary (`vivexa/resumes`) + stores `careerApplications` + notifies via Resend.
37. `GET /api/revalidate` (`vivexatech/app/api/revalidate/route.ts`) — **Unauthenticated `[Critical]`** — Calls `revalidateTag(tag, { expire: 0 })` and `revalidatePath(path || "/", "layout")`.

---

### 7.2 Detailed Endpoint Contracts (Core & Critical Endpoints)

#### 1. `POST /api/vivexa/admin/users` (`Vivexa-main`)
- **Purpose:** Provision Website 2 admin user in Firebase Auth `"vivexa-admin"` and write Firestore profile.
- **Auth Required:** **NONE in current code** *(Must require Website 2 Super Admin Bearer token)*.
- **Request Body (`application/json`):** `{ email, displayName, jobTitle?, departments?: string[], reportingManagerId?, status?: "active"|"inactive"|"suspended"|"revoked", isSuperAdmin?: boolean, permissions?: object, initialPassword?: string, actor?: { id, name, email } }`.
- **Responses:**
  - `200 OK`: `{ success: true, uid, resetLink }` (`resetLink` populated only if `!initialPassword` and Auth created).
  - `400 Bad Request`: `{ error: "Email and display name are required." }` (or invalid status/missing fields).
  - `500 Internal Server Error`: `{ error: string }`.
- **DB & Dependencies:** `getAdminAuth()`, `getAdminDb()` (`src/lib/firebase/admin.ts`) -> creates Auth user, overwrites `admin_users/{uid}`, writes `audit_logs`.

#### 2. `POST /api/upload` (`Vivexa-main`)
- **Purpose:** Upload Website 2 media (`employees`, `projects`, `services`, `blogs`, `countries`, `logos`) to Shared Cloudinary.
- **Auth Required:** `Authorization: Bearer <Website2-Firebase-ID-Token>` checked via Google Identity Toolkit REST (`src/lib/verify-upload-auth.ts`).
- **Request Body (`multipart/form-data`):** `file` (`Blob`, max `5 MB`), `folder` (`string`).
- **Responses:** `200 { url }`, `400 { error }` (missing blob / >5MB), `401 { error: "Unauthorized" }`, `500 { error }`.
- **Dependencies:** `ensureSharedCloudinaryConfig()` (`src/lib/cloudinary.ts`) or unsigned `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` fallback.

#### 3. `GET /api/verify/[employeeId]` (`Vivexa-main`)
- **Purpose:** Public QR ID card lookup.
- **Request Params:** `employeeId` (string path param, trimmed).
- **Responses:**
  - `200`: `{ employeeId, name, designation, employeeType, profilePhoto, joinedDate, status }` (`phone` omitted).
  - `400`: `{ error: "missing_employee_id" }`, `404`: `{ error: "not_found" }`, `503`: `{ error: "admin_not_configured", message }`, `500`: `{ error }`.

#### 4. `POST /api/admin/admissions` (`Vivexa-main`)
- **Purpose:** Transactional student onboarding or multi-course re-enrollment with fees, discounts, and receipts.
- **Auth Required:** `Authorization: Bearer <VIT-Firebase-ID-Token>` -> `users` role `Super Admin` or `Admin`.
- **Request Body (`application/json`):** `fullName`, `parentName`, `email`, `phone`, `courses[]` (`[{ courseId, courseName, price, duration }]`) or `courseId`, `batch`, `batchId`, `qualification`, `address`, `city`, `state`, `admissionDate`, `nextDueDate`, `totalCourseFee`, `discount`, `discountIds[]`, `manualDiscount`, `discountBreakdown`, `admissionFee`, `paymentMethod`, `transactionId`, `installmentType`, `studentPhotoUrl`, `aadhaarUrl`, `inquiryId`, `password?`.
- **Validations:** `validateFeePayment()` (`paid <= payableFee`); requires course + contact fields.
- **Responses:** `200` (with student ID, password if new, `receiptNo`, `receiptHtml`, `emailSent`), `400` validation error, `403` auth error, `500` unexpected error.
- **DB Ops & Dependencies:** `metadata/student_counter_${year}`, `metadata/receipt_counter_${year}`, Auth `createUser`, `students/{id}`, `students/{id}/enrollments/{cid}`, `admissions/{auto}`, `student_fees/{id}`, `students/{id}/fees/current`, `batches/{bid}.studentIds`, `discounts/{did}.usedCount`, `institute_inquiries/{iid}`, `receipts/{receiptNo}`, `students/{id}/notifications`, `emailService.ts` (`resend`), `serverAudit.ts`.

#### 5. `POST /api/student/grade-test` (`Vivexa-main` / `VIT_adminPanel`)
- **Purpose:** Server-side MCQ auto-grading callable cross-origin by Website 1 Student Portal.
- **Auth Required:** `Authorization: Bearer <VIT-Student-ID-Token>` verified in `students` where `uid == decoded.uid`.
- **Headers:** CORS `Access-Control-Allow-Origin: *` (`next.config.ts`).
- **Request Body:** `{ testDocId: string, answers: string[] }`.
- **Validations:** Checks `testData.enabled !== false` and `testData.status === "pending"`.
- **DB Ops:** Updates `students/{sid}/tests/{testDocId}`, creates `students/{sid}/testHistory/{tid}_${ts}`, updates `test_attempts/{tid}_${sid}`.
- **Responses:** `200 { score, maxScore, passingMarks, passed, totalQuestions }`, `400`/`403`/`404`/`409`/`500`.

#### 6. `GET /api/portal/recordings` (`Vivexa-main` vs `Vivexa-Institude-of-Technology`)
- **`Vivexa-main` Version:** Public `GET ?batchId=...` -> queries `batches` -> parses YouTube playlist ID -> calls YouTube Data API v3 (`youtube/v3/playlistItems`) -> returns `200 { videos }`. *(CRITICAL: No Auth check.)*
- **`Vivexa-Institude-of-Technology` Version:** Authenticated `GET` (`Bearer <StudentToken>`) -> reads `listLiveClassesForStudent()` + student's batch playlist -> returns `200 { classroomRecordings, youtube, youtubeError }`.

#### 7. `POST /api/portal/live-classes/[id]/authorize-playback` (`Vivexa-Institude-of-Technology`)
- **Purpose:** Issue time-limited Cloudflare Stream HLS playback URL for live or recorded sessions.
- **Auth Required:** `Bearer <StudentToken>` -> `getPortalStudent()` + `studentMayAccessLiveClass()`.
- **Request Body:** `{ kind?: "live" | "recording" }`.
- **Responses:** `200 { liveClass, authorization: { liveClassId, kind, protocol: "hls", playbackUrl, expiresAt, provider }, message? }`, `401`/`403`/`404`/`500`.
- **Dependencies:** `lib/liveClasses/{access,serialize,service,status}.ts`, `lib/streaming/cloudflare.ts` (`jose` `SignJWT` or Cloudflare `/token`).

#### 8. `POST /api/webhooks/cloudflare-stream` (`Vivexa-Institude-of-Technology`)
- **Purpose:** Receive Cloudflare Stream live input/video status webhooks.
- **Auth Required:** Checks optional `?secret=` / `x-webhook-secret` against `CLOUDFLARE_STREAM_WEBHOOK_SECRET` *(Bug: skips check if env unset; omits HMAC `Webhook-Signature`)*.
- **DB Ops:** Queries `live_class_secrets` -> updates `live_classes/{id}` `status`, `recordingId`, `recordingStatus`.

#### 9. `POST /api/contact` & `POST /api/careers/apply` (`vivexatech`)
- **Purpose:** Protected public agency inquiry and candidate job/internship application handlers.
- **Auth / Guard Pipeline:** `assertNotSpam()` (honeypot `website` empty, UA length >= 10, elapsed `2s <= now - startedAt <= 8h`, IP bucket max 5/15m) + `verifyTurnstile()`.
- **`/api/contact` Body (`FormData`):** `country?`, `name`, `email`, `phone`, `company`, `subject`, `message`, `budget`, `services`, `website`, `startedAt`, `cf-turnstile-response`. Writes `contactInquiries` (`lib/inquiries.ts`) + Resend notification -> `200 { ok: true }` / `400` / `429` / `500`.
- **`/api/careers/apply` Body (`FormData`):** `opportunityId`, `name`, `email`, `phone` (Indian 10-digit enforced), `location`, `portfolioUrl`, `coverLetter`, `resume` (`File <= 5MB`), plus spam/Turnstile fields. Validates open job (`getPublicCareer`) -> uploads raw file to Cloudinary `vivexa/resumes` -> writes `careerApplications` -> Resend email -> `200 { ok: true }` / `400` / `409` / `429` / `500`.

#### 10. `GET /api/revalidate` (`vivexatech`)
- **Purpose:** On-demand Next.js ISR cache purge (`tag` + `path`).
- **Auth Required:** **NONE `[Critical]`**.
- **Query Params:** `?tag=<string>&path=<string>`.
- **Operations:** Calls `revalidateTag(tag, { expire: 0 })` and `revalidatePath(path || "/", "layout")` -> `200 { revalidated: true, tag, path, now }` / `500`.

---

## 8. Authentication & Authorization

### 8.1 Multi-Tenant Identity Separation
`Vivexa-main` mounts two independent React context providers at the application root (`src/app/layout.tsx`):
- **`VivexaAuthProvider`** (`src/contexts/auth-context.tsx`): Binds `onAuthStateChanged` to named Firebase Auth `"vivexa"`. Guards all `(dashboard)/*` routes via `AuthGuard` and redirects unauthenticated traffic to `/login`.
- **`VitAuthProvider`** (`src/context/vit/AuthContext.tsx`): Binds `onAuthStateChanged` to named Firebase Auth `"vit"`. Guards all `/secure-admin/*` routes via `ProtectedRoute` + `RoleGuard`, redirecting unauthenticated traffic to `/secure-admin/login` or forcing password change to `/secure-admin/change-password` when `mustChangePassword === true`.

An administrator may be logged into Website 1 only, Website 2 only, or **both simultaneously** without token or session collisions.

### 8.2 Website 2 RBAC Matrix (`Vivexa-main/src/lib/permissions.ts`)
- **Permission Levels (Ascending Rank):** `"none" (0)` < `"read" (1)` < `"approval_required" (2)` < `"read_write" (3)` < `"full" (4)`.
- **Resolution Algorithm (`resolveUserPermissions`):**
  1. If `adminUser.isSuperAdmin === true` -> `"full"` on all 14 `AppModule`s.
  2. If `adminUser.status !== "active"` (`inactive`/`suspended`/`revoked`) -> `"none"` on all modules.
  3. Otherwise, takes the highest rank across all active departments in `adminUser.departments[]`, then overwrites with any key present in `adminUser.permissions[module]`.
  4. Optional `GranularCapabilities`: `{ canApprove?: boolean, canDelete?: boolean }` *(currently lacks UI controls in `UserForm`)*.

| AppModule | `hr` | `support` | `operations` | `seo` | `management` |
|---|---|---|---|---|---|
| `dashboard` | `read` | `read` | `read` | `read` | `read` |
| `employees` | `full` | `read` | `read` | `none` | `read` |
| `countries` | `none` | `read` | `approval_required` | `approval_required` | `read` |
| `logos` | `none` | `read` | `read_write` | `read_write` | `read` |
| `projects` | `none` | `read` | `read_write` | `read_write` | `read` |
| `services` | `none` | `read` | `read_write` | `read_write` | `read` |
| `careers` | `full` | `none` | `read` | `none` | `read` |
| `applications` | `full` | `read` | `read` | `none` | `read` |
| `contacts` *(No UI)* | `none` | `read_write` | `read` | `none` | `read` |
| `blogs` | `none` | `none` | `read` | `full` | `read` |
| `users` | `none` | `none` | `none` | `none` | `read` |
| `departments` | `none` | `none` | `none` | `none` | `read` |
| `approvals` | `none` | `none` | `none` | `none` | `full` |
| `audit_logs` | `none` | `none` | `none` | `none` | `read` |

### 8.3 Website 1 VIT Staff RBAC Matrix (`Vivexa-main/src/lib/vit/rbac.ts`)
- **Role Normalization (`normalizeRole`):** Accepts `"Super Admin"`, `"Trainer"` / `"Teaching Team"`, and normalizes `"Admin"` *(plus unknown role strings fallback to `Admin` `[Weakness]`)*.
- **Roles & Route Access:**
  - **`Super Admin`:** Full access to all modules including `manage_settings`, `manage_staff`, `view_audit_logs`, `view_analytics`, `approve_requests`, direct deletions, and fee approvals.
  - **`Admin`:** `manage_dashboard`, `manage_students`, `manage_admissions`, `manage_inquiries`, `manage_fees`, `manage_discounts`, `manage_courses`, `manage_categories`, `manage_batches`, `manage_classes`, `manage_attendance`, `manage_holidays`, `manage_leaves`, `manage_materials`, `manage_tests`, `manage_certificates`, `manage_banners`, `manage_notices`, `verify_certificates`, `view_analytics`. *(Missing `manage_assignments`, `manage_recordings`, `manage_settings`; requires Super Admin approval for `APPROVAL_REQUIRED_ACTIONS`: `student_delete`, `fee_modification`, `admission_cancel`, `certificate_cancel`, `batch_delete`, `course_delete`).*
  - **`Trainer` (`Teaching Team`):** `manage_dashboard`, `manage_batches`, `manage_classes`, `manage_attendance`, `manage_holidays`, `manage_leaves`, `manage_assignments`, `manage_materials`, `manage_recordings`, `manage_tests` *(note: blocked by `VIT_adminPanel/firestore.rules`!)*.

### 8.4 Website 1 Student & Portal Staff Auth (`Vivexa-Institude-of-Technology`)
- **Students:** Sign in with synthetic email (`${studentId.toLowerCase()}@vivexatech.in` or `personalEmail`) in VIT Firebase Auth. `PortalAuthContext` looks up `students` where `uid == user.uid`. First login routes to `/portal/change-password` when `mustChangePassword === true`. Server APIs call `getPortalStudent()` (`lib/portalAuth.ts`).
- **Portal Staff (`/portal/staff/*`):** Client gate requires `isStaffRole(studentData?.role)`, while server `requireStaff()` checks Firebase custom claims (`admin`, `role`), student `role`, or `staff/{uid}` — **diverging from `Vivexa-main`'s `users/{email}` collection**.

---

## 9. Complete User Workflows

```mermaid
sequenceDiagram
    actor Admin as Super Admin / Staff
    actor Student as VIT Student
    participant UI as Vivexa-main (/secure-admin)
    participant API as POST /api/admin/admissions
    participant Auth as VIT Firebase Auth
    participant DB as VIT Firestore
    participant Mail as Resend Email

    Admin->>UI: Select Inquiry / Fill Admission + Courses + Stacked Discounts
    UI->>API: POST Bearer Token + Admission & Payment Payload
    API->>DB: Transact metadata/student_counter_YY -> VIT26001
    API->>Auth: createUser(vit26001@vivexatech.in, 6-digit pwd)
    API->>DB: Write students, enrollments, admissions, student_fees, fees/current
    API->>DB: Increment discount.usedCount, update batches.studentIds, close inquiry
    API->>DB: Transact metadata/receipt_counter_YY -> VIT-REC-YYYY-XXX & write receipts
    API->>Mail: Send Credential Email + A4 Fee Receipt HTML
    API-->>UI: 200 OK (Student Credentials + Receipt Preview Modal)
    Student->>Auth: Sign in with VIT26001@vivexatech.in + Temp Pwd
    Auth-->>Student: Redirect /portal/change-password (mustChangePassword)
```

1. **Admin Website Switching (`Vivexa-main`):** Open `/` -> Overview fetches `/api/system/status` -> Click `"Open Website 1 (VIT)"` or `"Open Website 2 (Vivexa Tech)"` (or use header `WebsiteSwitcher`) -> Switcher checks whether target Firebase Auth (`vitUser` or `vivexaUser`) is active -> routes directly to `/secure-admin` / `/dashboard` or target `/login`.
2. **Employee Onboarding & QR Verification (Website 2):** HR opens `/employees/new` -> selects photo -> `PhotoUpload` posts to `POST /api/upload` (`employees` 800×800 Cloudinary crop) -> submits form -> transaction allocates `employeeId` (`12701+`) & writes `employees/{id}` -> opens `IdCardDialog` -> optional crop via `PhotoAdjuster` (`react-easy-crop`) -> exports 2-page PDF (`id-card-pdf.ts`) with QR pointing to `/verify/{id}` -> anyone scanning QR loads public `/verify/{id}` -> fetches `/api/verify/{id}` (strips `phone`).
3. **Agency Contact & Candidate Application (`vivexatech` -> `Vivexa-main`):** Visitor selects country `/uk` -> visits `/uk/contact` or `/uk/careers/apply/[id]` -> `FormGuard` runs timing + Turnstile -> `POST /api/contact` writes `contactInquiries` + Resend email; `POST /api/careers/apply` uploads raw resume to Cloudinary (`vivexa/resumes`) + writes `careerApplications` + emails HR -> HR reviews status on `Vivexa-main` `/applications/[id]` (`new` -> `review` -> `shortlisted` -> `selected`). *(Agency `contactInquiries` UI pending in `Vivexa-main`.)*
4. **VIT Fee Installment Collection & Receipts:** Staff opens `/secure-admin/fees` -> clicks `"Add Payment"` -> `validateFeePayment` bounds installment against `remainingFee` -> if `Super Admin`: updates `student_fees`, mirrors `students/{id}/fees/current` + `stats.pendingFee`, increments `receipt_counter`, saves `receipts/{id}`, emails Resend receipt & notifies student; if non-Super-Admin: creates `approval_requests` (`fee_modification`).
5. **VIT Attendance, Eligibility & Certificate Generation:** Faculty selects Batch + Date on `/secure-admin/attendance` -> blocks save if `institute_holidays/{date}` exists -> writes `attendance_records/{batchId}_{date}` -> `recalculateStudentAttendance` updates `enrolledCourses`, day & monthly student docs -> once Fee is `"Paid"`, Progress == `100%`, and zero enabled tests are `"pending"`, staff opens `/secure-admin/certificates/generate`, captures 3508×2480 DOM over `/certificate-template.svg`, uploads PNG to Cloudinary, writes `certificates/{VIT-YYYY-XXX}` & student mirror -> graduates verify via `vit.vivexatech.in/verify?id=...`.
6. **Live Classroom & Exam Flow (`Vivexa-Institude-of-Technology`):** Staff schedules class (`POST /api/admin/live-classes`) -> student `/portal/classes` polls `/api/portal/live-classes` every 20s -> opens `/portal/live-classes/[id]` -> calls `authorize-playback` -> `ClassroomPlayer` plays signed HLS URL via `hls.js` with auto token refresh 5m pre-expiry. On `/portal/exams/[testId]`, timer ticks down and posts answers to `vitpanel.vivexatech.in/api/student/grade-test`.

---

## 10. UI/UX Documentation

### 10.1 Design Tokens & Color Palettes

| Brand / Scope | Surface & Background Tokens | Accent & Status Tokens | Font Stack |
|---|---|---|---|
| **Unified Shell & Website 2 Admin (`Vivexa-main/src/app/globals.css`)** | `--background: #f6f7f9`, `--card: #ffffff`, `--foreground: #0f172a`, `--muted: #f1f5f9`, `--muted-foreground: #64748b`, `--border: #e2e8f0`, `.glass`: `rgba(255,255,255,0.78) + blur(16px)` | `--primary: #0f766e` (Teal), `--accent: #ecfdf5`, `--destructive: #dc2626`, `--success: #059669`, `--warning: #d97706` | `Manrope` (`--font-sans`), `Outfit` (`--font-display`) |
| **VIT Admin Modules (`Vivexa-main` `globals.css` & `lib/vit/theme.ts`)** | Light slate tables (`bg-white`), legacy modal leaks `#050B14` (`ImageUploadField`) | `--vit-primary: #6c3ce9` (Indigo/Violet), `--vit-primary-light: #ede7ff`, `.brand-gradient`: `#6C3CE9 -> #9B5DE5` | `Manrope` / `Outfit` |
| **Website 1 Public & Portal (`Vivexa-Institude-of-Technology/app/globals.css`)** | Light-locked (`color-scheme: light only`), `--background: #f8fafc`, `--foreground: #0f172a`, `--card-bg: #ffffff`, `--border-color: #e2e8f0` | `--color-cyan: #00e6f7`, `--color-blue: #3672f8`, ReCAPTCHA purple email header `#6C3CE9` | `Geist` (`--font-geist-sans`), `Geist Mono` (`--font-geist-mono`) |
| **Website 2 Public (`vivexatech/app/globals.css`)** | `--background: #f3f1ec` (Warm Cream), `--foreground / --ink: #0a1628`, `--muted: #5c6b7c`, `.surface-card` subtle shadows | `--accent: #00c2e0`, `--accent-strong: #0098b5`, `--navy: #07101c`, `--navy-deep: #050b14` | `Geist` body, `Sora` (`--font-heading`), `Geist Mono` |

### 10.2 Spacing, Shape, Elevation & Component Conventions
- **Radii (`Vivexa-main`):** `--radius: 0.875rem (14px)`, buttons `rounded-xl` (`sm: rounded-lg`), cards `rounded-2xl`, badges `rounded-full`.
- **Elevation:** `--shadow-soft` (`0 1px 2px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)`) and `--shadow-lift` (`0 4px 6px rgba(15,23,42,0.03), 0 16px 40px rgba(15,23,42,0.08)`).
- **Button Styles (`src/components/ui/button.tsx`):** `default` (`h-11 px-5 bg-primary`), `secondary` (`bg-secondary`), `outline` (`border bg-card`), `ghost`, `destructive`, `soft` (`bg-accent`), `active:scale-[0.98]`, `focus-visible:ring-2`.
- **Navigation & Responsive Breakpoints:** Fixed left sidebar (`w-72`) visible at `lg` (`>= 1024px`) with `lg:pl-72` workspace offset; below `lg`, collapses into a Framer Motion spring slide-over drawer (`stiffness: 320, damping: 32`) toggled from sticky frosted header (`h-16`–`72px`). Data tables wrap in horizontal scroll containers (`min-w-[750px..980px]`), using `hidden md:table-cell` / `lg:table-cell` for lower-priority metadata.

---

## 11. Third-Party Integrations

| Integration | Used By | Integration Mechanism & Operations |
|---|---|---|
| **Google Firebase (Client + Admin)** | All 4 repos (`vit` & `vivexa`) | Named Client apps (`"vivexa"`, `"vit"`) + Admin SDK (`"vivexa-admin"`, `"vit-admin"`). Rest-based SSR fetches in Website 1 (`firestore.googleapis.com/v1`), Client SDK SSR/actions in `vivexatech`, Identity Toolkit `accounts:lookup` in `Vivexa-main /api/upload`. |
| **Cloudinary (Shared Media Account)** | `Vivexa-main`, `VIT_adminPanel`, `vivexatech` | Signed uploads (`cloudinary` SDK in Node) with unsigned upload preset fallback. Folders: `employees` (`800x800 fill face`), `projects`/`services`/`blogs`/`countries`/`logos` (`1600 limit`), `vivexa/resumes` (`raw`), `vivexa-courses`, `recordings`, `course-recordings`, `live-class-recordings`. `Vivexa-Institude-of-Technology` configures `res.cloudinary.com` image whitelist + `/upload/q_auto:good,f_auto/` transforms. |
| **Resend** | `Vivexa-main`, `VIT_adminPanel`, `Vivexa-Institude-of-Technology`, `vivexatech` | Sends transactional admission welcome credentials, A4 HTML fee receipts (`/api/admin/fees/receipt`), website enquiry alerts (`/api/contact`, `/api/admission`), and HR candidate application alerts (`/api/careers/apply`). |
| **Cloudflare Stream** | `Vivexa-Institude-of-Technology`, `Vivexa-main` *(legacy poll/end)* | Live Input creation (`requireSignedURLs: true`, `recording.mode`, `allowedOrigins`), live status polling (`GET /stream?liveInput={id}`), ingest secrets, local `RS256` JWT signing (`jose`) or remote `/token` signing, webhook events (`/api/webhooks/cloudflare-stream`). |
| **YouTube Data API v3** | `Vivexa-main`, `VIT_adminPanel`, `Vivexa-Institude-of-Technology` | Parses batch `playlistUrl` / `youtubePlaylist` -> fetches up to 50 items/page (`youtube/v3/playlistItems`) for `/api/portal/recordings`; Website 1 embeds via `youtube-nocookie.com`. VIT Admin also schedules live classes with YouTube watch links. |
| **Cloudflare Turnstile & Google reCAPTCHA v3** | `vivexatech` (Turnstile); `Vivexa-Institude-of-Technology` (reCAPTCHA v3) | Bot protection on `/contact` & `/careers/apply` (`challenges.cloudflare.com/turnstile/v0/siteverify`) and `/admissions` & `/contact` (`google.com/recaptcha/api/siteverify`, `score >= 0.5`). |
| **Google Analytics 4, Microsoft Clarity, GSC, Bing & PageSpeed** | `Vivexa-Institude-of-Technology` | Injects GA4 & Clarity scripts in root layout, renders search verification `<meta>` tags, links out to Google PageSpeed Insights from Staff SEO Console. |

---

## 12. Environment Configuration

All environment variable names below were verified directly from source code (`process.env.*`) and `.env.example` / `env.streaming.example` files. **No secret values are displayed.**

### 12.1 `Vivexa-main` (Unified Admin Panel) & `VIT_adminPanel`

| Variable Name | Scope | Purpose | Format / Example (Redacted) |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Shared / Website 2 | Canonical admin URL used in ID card verify links | `https://admin.vivexatech.in` |
| `NEXT_PUBLIC_ALLOW_ADMIN_SIGNUP` | Website 2 | Enables `/login` signup toggle (`"true"` / `"false"`) | `"false"` |
| `NEXT_PUBLIC_VIVEXA_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | Website 2 Client | Firebase Project 2 Web SDK credentials (`vivexa`) | `AIzaSy...`, `vivexatech-xxx.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_*` *(6 keys fallback)* | Website 2 / Legacy VIT | Fallback keys in Website 2 client & canonical in standalone `VIT_adminPanel` | Same pattern as above |
| `VIVEXA_FIREBASE_PROJECT_ID`, `_CLIENT_EMAIL`, `_PRIVATE_KEY` | Website 2 Server | Firebase Project 2 Admin SDK service account (`vivexa-admin`) | `proj-id`, `sa@proj.iam.gserviceaccount.com`, `"-----BEGIN PRIVATE KEY-----\n..."` |
| `FIREBASE_PROJECT_ID`, `_CLIENT_EMAIL`, `_PRIVATE_KEY` *(fallback)* | Legacy Server | Legacy fallback env names | Same service account format |
| `NEXT_PUBLIC_VIT_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | Website 1 VIT Client | Firebase Project 1 Web SDK credentials (`vit`) | `AIzaSy...`, `vit-xxx.firebaseapp.com` |
| `VIT_FIREBASE_PROJECT_ID`, `_CLIENT_EMAIL`, `_PRIVATE_KEY` | Website 1 VIT Server | Firebase Project 1 Admin SDK service account (`vit-admin`) | `vit-proj-id`, `sa@vit.iam.gserviceaccount.com`, PEM |
| `FIREBASE_ADMIN_PROJECT_ID`, `_CLIENT_EMAIL`, `_PRIVATE_KEY` *(fallback)* | VIT Admin Fallback | Legacy VIT Admin fallback names | Same format |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Shared Cloudinary | Cloud name & unsigned upload preset fallback | `drkvub4nq`, `unsigned_preset_name` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Shared Cloudinary Server | Signed image/video upload & deletion credentials | `<cloud>`, `<numeric-key>`, `<secret-redacted>` |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `INSTITUTE_EMAIL` | VIT Transactional Mail | Resend key, verified sender, & fallback institute contact email | `re_...`, `noreply@vivexatech.in` |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_STREAM_API_TOKEN`, `CLOUDFLARE_STREAM_ALLOWED_ORIGINS` | VIT Streaming | Cloudflare account/token & allowed stream domains | `<32-char-id>`, `<token>`, `vit.vivexatech.in,localhost` |
| `YOUTUBE_API_KEY` | VIT Recordings | Server-side YouTube Data API v3 key | `AIzaSy...` |

### 12.2 `Vivexa-Institude-of-Technology` (Website 1 Public & Portal)

| Variable Name | Purpose | Format / Example (Redacted) |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_*` (6 keys) & `FIREBASE_ADMIN_*` (3 keys) | VIT Firebase Client & Admin SDKs | Standard Firebase Web & Service Account |
| `NEXT_PUBLIC_ADMIN_API_URL` | Target admin API origin for cross-origin test grading (`gradeTestApi.ts`) | `https://admin.vivexatech.in` *(defaults to `https://vitpanel.vivexatech.in`)* |
| `STREAMING_PROVIDER` | Active streaming provider (`"cloudflare"` or `"mux"`) | `"cloudflare"` |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_STREAM_API_TOKEN`, `CLOUDFLARE_STREAM_CUSTOMER_CODE`, `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`, `CLOUDFLARE_STREAM_ALLOWED_ORIGINS`, `CLOUDFLARE_STREAM_SIGNING_KEY_ID`, `CLOUDFLARE_STREAM_SIGNING_KEY_PEM`, `CLOUDFLARE_STREAM_WEBHOOK_SECRET` | Cloudflare Stream Live Inputs, local/API JWT signing & webhook secret | IDs, PEM key, comma-separated domains |
| `YOUTUBE_API_KEY`, `NEXT_PUBLIC_YOUTUBE_API_KEY` | Batch playlist fetching | `AIzaSy...` |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` | Google reCAPTCHA v3 verification | Site key & secret |
| `RESEND_API_KEY`, `INSTITUTE_EMAIL` | Enquiry notifications | `re_...`, email address |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`, `GOOGLE_PAGESPEED_API_KEY` | Analytics, search console tags, SEO status indicator | `G-...`, verification tokens |

### 12.3 `vivexatech` (Website 2 Corporate Public Site)

| Variable Name | Purpose | Format / Example (Redacted) |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for SEO, OpenGraph, & JSON-LD | `https://www.vivexatech.in` |
| `NEXT_PUBLIC_FIREBASE_*` (6 keys) | Website 2 Firestore Client SDK configuration | Standard Firebase Project 2 Web keys |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_NOTIFICATION_EMAIL` | Lead & HR notification email config | `re_...`, sender/recipient addresses |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile anti-bot keys | Turnstile sitekey & secret |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Shared Cloudinary resume raw upload config | `<cloud>`, `<key>`, `<secret>` |

---

## 13. Installation & Setup Guide

### 13.1 Prerequisites
- **Runtime:** Node.js `>= 20` (`Vivexa-main/package.json` `engines.node`) and `npm`
- **Firebase Projects (x2):**
  1. Website 1 Project (`vit`): Firestore enabled, Firebase Auth Email/Password enabled, Service Account JSON generated
  2. Website 2 Project (`vivexa`): Firestore enabled, Firebase Auth Email/Password enabled, Service Account JSON generated
- **Shared Cloudinary Account:** Cloud name + API Key/Secret (plus unsigned preset if using fallback uploads)
- **Supporting Accounts:** Resend API key (verified sender domain), Cloudflare Stream API token/account (for HLS live classes), YouTube Data API v3 key, Google reCAPTCHA v3 keys (Website 1), Cloudflare Turnstile keys (Website 2)

> **Local Workspace Note:** At audit time, `Vivexa-main` and `vivexatech` have `node_modules/` installed locally (`Vivexa-main` passes `npm run typecheck` and `npm run build` cleanly), whereas `VIT_adminPanel` and `Vivexa-Institude-of-Technology` require `npm install` before running locally.

### 13.2 Step-by-Step Local Setup

#### 1. Unified Admin Panel (`d:\vivexa tech\Vivexa-main`)
```powershell
cd "d:\vivexa tech\Vivexa-main"
npm install
# Copy .env.example to .env and populate distinct Project 1 (VIT) & Project 2 (VIVEXA) keys
npm run typecheck
npm run lint
npm run build
# Start local development server (use dev:webpack on Windows for canonical path casing):
npm run dev:webpack
```

#### 2. Website 1 Public Site & Student/Staff Portal (`d:\vivexa tech\Vivexa-Institude-of-Technology`)
```powershell
cd "d:\vivexa tech\Vivexa-Institude-of-Technology"
npm install
# Create .env.local using env.streaming.example + Firebase/reCAPTCHA/Resend keys
# Point NEXT_PUBLIC_ADMIN_API_URL to http://localhost:3000 (Vivexa-main) for local grading tests
npm run dev
```

#### 3. Website 2 Corporate Site (`d:\vivexa tech\vivexatech`)
```powershell
cd "d:\vivexa tech\vivexatech"
npm install
# Copy .env.example to .env.local with Website 2 Firebase keys, Cloudinary, Resend, Turnstile
npm run dev
```

### 13.3 Data Initialization & Seeding Workflows (Verified in Code)
- **Website 2 Departments (`Vivexa-main`):** Automatically seeded on first load via `seedDefaultDepartments()` (`src/lib/firebase/departments.ts`) creating `hr`, `support`, `operations`, `seo`, `management`.
- **Website 2 Primary Super Admin (`Vivexa-main`):** First Firebase Auth user logging into `/login` when `admin_users` is empty is auto-created by `ensurePrimaryAdmin()` with `isSuperAdmin: true` and `departments: ["management"]`.
- **Website 2 Starter Catalog & Countries (`Vivexa-main`):** Optional in-UI importer buttons call `seed-countries.ts` (5 countries), `seed-catalog.ts` (7 projects, 8 services), and `seed-blogs.ts` (3 articles).
- **Website 1 Categories (`Vivexa-main`):** Automatically calls `POST /api/admin/categories/seed` on `/secure-admin/courses` mount to create 5 default course categories.
- **Website 1 Super Admin (`vit`):** Initial staff user must be seeded directly in VIT Firebase Auth + Firestore `users/{email}` (`role: "Super Admin"`, `status: "active"`), as there is no empty-collection auto-bootstrap in VIT `AuthContext`.

---

## 14. Deployment Architecture

### 14.1 Next.js Application Build & Runtime Topology
All active projects run on **Next.js App Router** (Node.js runtime on API routes where `firebase-admin`, `cloudinary`, or `crypto` are used):
1. **`Vivexa-main` (Unified Admin — target host `admin.vivexatech.in`):**
   - `next.config.ts` marks Firebase Admin / GCS / `google-gax` / `jwks-rsa` / `jose` in `serverExternalPackages`.
   - Applies global security headers on `/(.*)` (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`) and cross-origin CORS headers (`*`) specifically on `/api/student/grade-test`.
   - `images.remotePatterns` permits `https://res.cloudinary.com/**`.
   - Replaces legacy standalone hosting (`vitpanel.vivexatech.in` in `VIT_adminPanel`) once DNS / `NEXT_PUBLIC_ADMIN_API_URL` env on Website 1 is updated cleanly to `admin.vivexatech.in`.
2. **`Vivexa-Institude-of-Technology` (`vit.vivexatech.in`):**
   - `serverExternalPackages: ["firebase-admin"]`, AVIF/WebP image optimization for `res.cloudinary.com/**`, plus 5 permanent 301 SEO redirects (`/course`, `/admission`, `/faqs`, `/location`, `/certificate-verification`).
   - Homepage/Catalog uses REST SSR caching (`next: { revalidate: 300 }`) paired with live client `onSnapshot` subscriptions.
3. **`vivexatech` (`www.vivexatech.in`):**
   - Server-rendered public pages backed by `unstable_cache` (`countries`/`clientLogos`/`blogs` `60s`, `careers` `120s`, `projects`/`services`/`team` `300s`) and `/api/revalidate` for ISR purges.
   - `middleware.ts` performs edge-header geo-detection (`x-vercel-ip-country` / `cf-ipcountry` / `x-country-code`), 301 canonicalizing `/in` -> `/`, and 307 regional routing.
   - Configures 7 `images.remotePatterns` hosts and 3 permanent 301 redirects (`/contacts`, `/internship`, `/projects`).

### 14.2 Firebase Rules & Indexes Deployment
- `Vivexa-main/firebase.json` currently targets only Website 2 `firestore.rules` (and misses `firestore.indexes.json`).
- `VIT_adminPanel/firebase.json` configures VIT `firestore.rules` and `firestore.indexes.json` *(note: currently missing `banners`, `discounts`, `notices`, and `live_classes` rules)*.
- **Deployment Requirement:** Maintain separate Firebase CLI targets (`firebase use vit` vs `firebase use vivexa`) so rules and indexes for Firebase Project 1 and Firebase Project 2 never deploy to the wrong project.

---

## 15. Business Logic & Important Rules

### 15.1 Transactional ID Sequences & Formats

| Entity | Format | Counter Document | Code Reference |
|---|---|---|---|
| Website 2 Employee ID | `12701`, `12702`, ... | `counters/employeeId` (`vivexa`) | `Vivexa-main/src/lib/firebase/employees.ts` |
| Website 1 Student ID (Primary Admissions) | `VIT{YY}{NNN}` (e.g., `VIT26001`) | `metadata/student_counter_{YYYY}` (`vit`) | `Vivexa-main/src/lib/vit/studentIdUtils.ts` & `admissions/route.ts` |
| Website 1 Student ID (Legacy Unused) | `ST{NNNN}` / `ST{NNN}` | `metadata/global_student_counter` (`vit`) | `api/admin/students/route.ts` / `firebaseUtils.ts` |
| Website 1 Staff IDs | `ADM-XXX` / `TRN-XXX` | `metadata/staff_{admin\|trainer}_counter` | `Vivexa-main/src/app/api/admin/users/route.ts` |
| Website 1 Course ID (Auto) | `VXC-{NNN}` | `metadata/global_course_counter` | `Vivexa-main/src/lib/vit/courseService.ts` |
| Website 1 Fee Receipt ID | `VIT-REC-{YYYY}-{XXX}` | `metadata/receipt_counter_{YYYY}` | `firebaseUtils.ts` / `admissions/route.ts` |
| Website 1 Certificate ID | `VIT-{YYYY}-{XXX}` | `metadata/cert_counter_{YYYY}` *(bypassed by `/generate` query)* | `firebaseUtils.ts` vs `certificates/generate/page.tsx` |
| Website 1 Inquiry ID | `INQ-{YYYY}-{NNNN}` (Portal API: `INQ-{YYYY}-W...`) | `metadata/inquiry_counter_{YYYY}` | `inquiryService.ts` vs `api/admission/route.js` |

### 15.2 Core Financial, Academic & Security Calculations
1. **Stacked Discount Algorithm (`src/lib/vit/discountCalc.ts`):**
   - Eligible codes satisfy `active === true`, `minFee <= gross`, `expiryDate >= today` (or unset), and `usedCount < usageLimit` (or unlimited).
   - Evaluates sequentially on remaining fee balance: **all `"percentage"` discounts** (`min(remaining, round(remaining * pct / 100), maxDiscount)`) first, then **`"flat"` discounts** (`min(remaining, flatValue)`), then **`manualDiscount`** capped by remaining payable balance.
2. **Fee Payable & Payment Bounds (`src/lib/vit/feeValidation.ts`):**
   - `payableFee = Math.max(0, totalFee - discount)`; every installment requires `0 < amount <= remainingFee` and `paidAmount + amount <= payableFee`.
   - Legacy mirrored summary `students/{id}.stats.pendingFee` formats in `en-IN` currency (`₹...`).
3. **3-Gate Certificate Eligibility (`src/lib/vit/certificateEligibility.ts`):**
   - Gate 1: `student_fees/{id}` exists with `paymentStatus === "Paid"` OR (`remainingFee <= 0 && paidAmount >= totalFee`).
   - Gate 2: `students/{id}` exists with `progress >= 100`.
   - Gate 3: All docs in `students/{id}/tests` are either `enabled === false`, `status === "completed"`, or `status === "disabled"`.
4. **Student Portal Performance Score (`Vivexa-Institude-of-Technology/hooks/useStudentPortalData.ts`):**
   - Weighted formula: `Math.round(attendancePct * 0.3 + avgTestScorePct * 0.4 + avgCourseProgressPct * 0.3)`.
5. **Approval Conflict-of-Interest Invariant (`Vivexa-main`):**
   - Both Website 2 (`approvals.ts`) and Website 1 (`approvalService.ts`) prohibit `requesterId === approver.id` from self-approving pending `approval_requests`.
6. **Public Form Anti-Spam Bounds (`vivexatech/lib/form-security.ts`):**
   - Honeypot (`website`) must be empty; `User-Agent >= 10` chars; form elapsed time `2,000 ms <= now - startedAt <= 8 hours`; per-IP bucket `<= 5 requests / 15 minutes`; India mobile regex `/^[6-9]\d{9}$/`.

---

## 16. Complete Dependency Mapping

```mermaid
flowchart LR
    subgraph AdminUI["Vivexa-main UI Pages"]
        VX_Pages["(dashboard)/** Modules"]
        VIT_Pages["/secure-admin/** Modules"]
    end

    subgraph HooksServices["Hooks & Lib Services"]
        VX_Hooks["use-* + firebase/*"]
        VIT_Svcs["vit/*Services + adminApi"]
    end

    subgraph Backend["Route Handlers"]
        VX_API["/api/vivexa/admin/users, /api/upload, /api/verify/*"]
        VIT_API["/api/admin/*, /api/portal/recordings, /api/student/grade-test"]
    end

    subgraph PublicApps["Public & Portal Consumers"]
        W1_Site["Vivexa-Institude-of-Technology (Site + /portal/*)"]
        W2_Site["vivexatech (Corporate + /[country]/*)"]
    end

    VX_Pages --> VX_Hooks
    VX_Hooks -->|"vivexa Client SDK"| VxDB[(Vivexa Firestore)]
    VX_Pages --> VX_API
    VX_API -->|"vivexa-admin SDK"| VxDB
    VX_API --> CLD[(Shared Cloudinary)]

    VIT_Pages --> VIT_Svcs
    VIT_Svcs -->|"vit Client SDK"| VitDB[(VIT Firestore)]
    VIT_Svcs --> VIT_API
    VIT_Svcs --> CLD
    VIT_API -->|"vit-admin SDK"| VitDB
    VIT_API --> Mail[(Resend)]
    VIT_API --> YT[(YouTube API)]

    W1_Site -->|"vit Client/Admin SDK"| VitDB
    W1_Site -->|"POST grade-test"| VIT_API
    W1_Site --> CF[(Cloudflare Stream)]
    W1_Site --> YT

    W2_Site -->|"vivexa Client SDK"| VxDB
    W2_Site -->|"Resume Raw Upload"| CLD
    W2_Site --> Mail
```

### Cross-Repository Contract Matrix

| Producer | Shared Collection / Endpoint | Consumer | Alignment Status |
|---|---|---|---|
| `Vivexa-main` (`/countries`, `/blogs`, `/projects`, `/services`, `/logos`, `/careers`, `/employees`) | Website 2 Firestore collections | `vivexatech` SSR & `[country]` views | **Aligned** except `countries.pages` dropped by `Vivexa-main`, `employees` missing `linkedin`/`endDate`, `/blog/[slug]` 404 query, and missing ISR `/api/revalidate` trigger. |
| `vivexatech` (`POST /api/contact`) | `contactInquiries` | `Vivexa-main` *(intended)* | **Broken:** Writer live; `Vivexa-main` lacks UI/service to read it. |
| `vivexatech` (`POST /api/careers/apply`) | `careerApplications` + `vivexa/resumes` | `Vivexa-main` `/applications` | **Aligned** (except 120/200 length boundary and `^https?://` XSS hardening needed). |
| `Vivexa-main` (`admissions`, `fees`, `attendance`, `courses`, `tests`, `certificates`, `banners`, `notices`, `live_classes`) | Website 1 Firestore collections + `POST /api/student/grade-test` | `Vivexa-Institude-of-Technology` | **Partially Broken:** `youtube` live mode fails in portal; `/profile/fee` notification link 404s; `staff/{uid}` vs `users/{email}` mismatch; exam `testDocId` & `correctAnswer` leaks; `banners`/`notices` missing rules. |

---

## 17. Rebuilding The Project From Scratch (Master Blueprint)

Follow these 10 ordered phases to cleanly rebuild and harden the complete dual-business platform without carrying over legacy debt:

- **Phase 1 — Repository & Monorepo Workspace Initialization:** Initialize Git repositories (or a Turborepo/pnpm workspace with shared `packages/contracts` Zod schemas and 3 apps: `admin`, `vit-web`, `vivexa-web`), Node `>=20`, Next.js 16 App Router, TypeScript strict mode, Tailwind CSS v4, and ESLint.
- **Phase 2 — Dual-Firebase & Shared Cloudinary Core:** Create dedicated named Firebase SDK modules (`"vivexa"` / `"vivexa-admin"` and `"vit"` / `"vit-admin"`) with startup `projectId` collision assertions, plus one canonical server-side Cloudinary signed upload/destroy module enforcing MIME/magic-byte verification.
- **Phase 3 — Database Schemas, Composite Indexes & Least-Privilege Security Rules:** Provision both `vivexa` and `vit` `firestore.rules` + `firestore.indexes.json` from day one:
  - Lock `vivexa` rules to active verified `admin_users` roles (`isSuperAdmin` on users/depts; self-approval forbidden; remove public `list` on `employees`; remove public `create` on `careerApplications`/`contactInquiries` by moving writes through Admin SDK endpoints).
  - Lock `vit` rules with case-insensitive role helpers, include `banners`/`discounts`/`notices`/`live_classes`, strip `correctAnswer` from student-facing `students/{sid}/tests`, disallow student writes to `score`/`testHistory`/`test_attempts`, and deploy all composite indexes.
- **Phase 4 — Authentication & Unified RBAC Layer:** Provision server-side verified user management (`POST/PATCH/DELETE` syncing Firebase Auth `disabled` + custom claims + Firestore `users` / `admin_users`), eliminate client-side resurrection traps, standardize Website 2 `<ModuleGuard>` + `"inherit"` permission matrix, and share `users/{email}` + roles between VIT Admin and Staff Portal.
- **Phase 5 — Secure Server APIs & External Integration Gateways:** Implement all 37 route contracts behind strict Bearer/secret verification: admin-verified `/api/vivexa/admin/users` & `/api/upload`, student-verified `/api/portal/recordings`, secret-protected `POST /api/revalidate`, HMAC-SHA256 verified Cloudflare Stream webhook (`liveInput`), transactional `/api/student/grade-test` with `OPTIONS` support, server-verified fee/discount pricing on `/api/admin/admissions`, and Redis/Upstash rate limiting.
- **Phase 6 — Unified Admin Shell & Consistent Light-Theme Design System:** Build `UnifiedShell`, `UnifiedSidebar`, `WebsiteSwitcher`, `/` Overview, and `/global-settings` over ONE unified Tailwind v4 + Radix UI token system (eliminating mixed PascalCase/dark-mode leftover components).
- **Phase 7 — Implement Admin ERP & Agency CMS Modules:**
  - Build Website 2 CMS (`dashboard`, `employees` + SVG/PDF ID card + `linkedin`/`endDate`, `countries` + `pages` persistence + dynamic sitemap/middleware sync, `logos`, `projects`, `services`, `careers`, `applications`, **`contacts` CRM**, TipTap `blogs` + DOMPurify, `approvals` with wired `useApprovalAction` + transactional `"publish"`, `audit-logs`).
  - Build Website 1 VIT ERP (`admissions` multi-course + synchronized 2nd-course fees, `students`, `fees` + stacked `discountCalc` + unified approval->receipt pipeline, `courses` + `categories` + `materials`, `batches` + `attendance` batched recalculation + `holidays` + `leaves`, `live_classes` supporting unified Cloudflare + YouTube modes, `recordings`, `assignments` + grading, `tests` + `question_bank` without plaintext keys, transactional `certificates` + aligned `verify`, CRM `admission-enquiries` handling `app_*` leads, `banners`, `notices`, `analytics`, `settings`).
- **Phase 8 — Public Websites & Student/Staff LMS Portals:**
  - Build `Vivexa-Institude-of-Technology`: unified NAP constants, working dynamic `/courses/[slug]` + `?course=` prefill, portal 14-slice lazy listeners, fixed `[testId]` async exam player & `test.id` submission, unified YouTube/HLS `ClassroomPlayer`, early `completed` live status, and DB-backed Staff SEO settings.
  - Build `vivexatech`: DB-driven country routing middleware (`localizeHref` on every internal route), `where("status", "==", "published")` on blog queries, dynamic language `<html lang>` / schema, absolute single `<title>`, fixed Turnstile navigation lifecycle, and live `/api/newsletter` handler.
- **Phase 9 — Verification, Rules Unit Testing & Audit Hardening:** Author Vitest suites covering fee/discount math, eligibility gates, approval COI rules, and `@firebase/rules-unit-testing` specs for both Firebase projects; execute `npm run typecheck`, `lint`, `build`, and isolation scripts cleanly across all apps.
- **Phase 10 — Multi-Site Production Cutover & Observability:** Deploy `Vivexa-main` to `admin.vivexatech.in`, deploy both Firestore rules & composite index bundles via targeted Firebase CLI environments, trigger `vivexatech` authenticated `/api/revalidate` on Website 2 publish events, and repoint `NEXT_PUBLIC_ADMIN_API_URL` on `vit.vivexatech.in` away from deprecated `VIT_adminPanel`.

---

## 18. Final Project Blueprint

```text
================================================================================
                        VIVEXA DUAL-SYSTEM BLUEPRINT SUMMARY
================================================================================

  PUBLIC WEB LAYER                     DATABASE & AUTH ISOLATION
  ----------------                     -------------------------
  [vit.vivexatech.in]                  [Firebase Project 1: VIT]
   - Public Institute SEO & Local (11)   - Auth: Staff (ADM/TRN) & Students
   - Student Portal (/portal/*)          - DB: students + 12 subcollections,
   - Staff Portal (/portal/staff/*)        admissions, fees, receipts, courses,
   - Live HLS + YouTube + Exam Client      tests, certificates, inquiries, live
         |
         +---(Authenticated Admin)----> [Vivexa-main: Unified Admin Panel]
         |                               - Scope: "/secure-admin/*" ("vit" app)
         |                               - Scope: "/(dashboard)/*"  ("vivexa" app)
         |                               - Shared Media: Cloudinary Account
         v                               - Shared Shell: Overview "/" + Switcher
  [www.vivexatech.in]                  [Firebase Project 2: VIVEXA TECH]
   - Multi-Region (/, /uk, /us, /ca, /au)- Auth: Department Staff & Super Admins
   - RSC + ISR Dynamic CMS               - DB: employees, countries, projects,
   - Contact & Career Resume Forms         services, blogs, careers, logos,
                                           approvals, audits, contactInquiries
================================================================================
```

### Canonical Architectural Invariants
1. **Strict Firebase Project Boundary:** Zero collection or Auth credential sharing across Project 1 (`vit`) and Project 2 (`vivexa`); `projectId` collision checks throw hard startup errors.
2. **Single Shared Media Provider:** All assets write to the single Vivexa Cloudinary cloud separated logically by folder path (`vivexa/*` vs `vit` folders).
3. **Admin-Only Privileged Mutations:** Account creation, password resets, student/admin deletions, fee adjustments, test grading, resume uploads, and public form persistence belong inside authenticated/rate-limited server route handlers using Admin SDKs — never unguarded client mutations.
4. **Canonical Source of Truth Over Legacy Copies:** `Vivexa-main` supersedes `VIT_adminPanel` cleanly once legacy production `vitpanel.vivexatech.in` env variables and CORS endpoints point to the hardened unified host (`admin.vivexatech.in`).
