export interface CourseModule {
  module: string;
  topics: string[];
}

export interface DetailedCourse {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  duration: string;
  level: string;
  featured: boolean;
  tagline: string;
  description: string;
  longDescription: string;
  prerequisites: string;
  learningOutcomes: string[];
  curriculum: CourseModule[];
  careerRoles: string[];
  certificationDetails: string;
  faqs: Array<{ q: string; a: string }>;
  metaTitle: string;
  metaDescription: string;
}

export const DETAILED_COURSES: DetailedCourse[] = [
  {
    id: "dca",
    slug: "dca",
    title: "DCA - Diploma in Computer Applications",
    shortTitle: "DCA Diploma",
    category: "Diploma Programs",
    duration: "6 Months",
    level: "Beginner to Intermediate",
    featured: true,
    tagline: "Master core computer applications, office productivity, and internet technologies.",
    description:
      "A complete 6-month foundational computer diploma covering Windows, MS Office suite (Word, Excel, PowerPoint), databases, internet utilities, and typing.",
    longDescription:
      "The Diploma in Computer Applications (DCA) at Vivexa Institute of Technology is specifically crafted for students, job seekers, and office aspirants in Gurugram. Designed to take you from computer novice to confident digital professional, this course combines thorough classroom theory with 100% hands-on laboratory practice on individual computer terminals.",
    prerequisites: "10th standard pass or equivalent. No prior computer experience needed.",
    learningOutcomes: [
      "Operate Windows OS and manage file systems proficiently",
      "Format official documents, reports, and resumes in MS Word",
      "Perform formulas, data sorting, charts, and spreadsheets in MS Excel",
      "Build captivating professional presentations in MS PowerPoint",
      "Understand database fundamentals with MS Access",
      "Master touch typing in English and Hindi",
      "Navigate internet banking, digital forms, and email communications securely",
    ],
    curriculum: [
      {
        module: "Module 1: Computer Fundamentals & Windows OS",
        topics: [
          "Hardware vs Software architecture",
          "Windows OS navigation and configuration",
          "File and directory management",
          "Typing mastery and speed building",
        ],
      },
      {
        module: "Module 2: Microsoft Office Suite",
        topics: [
          "MS Word: Advanced formatting, tables, mail merge, and templates",
          "MS Excel: Formulas (SUM, AVERAGE, IF), conditional formatting, basic charts",
          "MS PowerPoint: Animations, slide design, transitions, and public speaking prep",
        ],
      },
      {
        module: "Module 3: Database & Office Utilities",
        topics: [
          "MS Access: Tables, forms, queries, and reports",
          "Scanning, printing, PDF conversion, and cloud storage (Google Drive, OneDrive)",
          "Cyber hygiene, antivirus, and email protocol",
        ],
      },
      {
        module: "Module 4: Internet & E-Governance",
        topics: [
          "Digital government portals and form filing",
          "E-commerce, digital payments (UPI), and net banking safety",
          "Capstone office project and final assessment",
        ],
      },
    ],
    careerRoles: [
      "Computer Operator",
      "Data Entry Operator",
      "Office Assistant",
      "Front Desk Executive",
      "Back Office Executive",
    ],
    certificationDetails:
      "Official DCA Diploma Certificate from Vivexa Institute of Technology, verifiable online via vit.vivexatech.in/verify.",
    faqs: [
      {
        q: "What is the difference between DCA and ADCA?",
        a: "DCA is a 6-month diploma focused on core computer fundamentals and MS Office. ADCA is a 1-year advanced program that includes DCA plus Tally Prime with GST, graphic design, and web fundamentals.",
      },
      {
        q: "Can I get a job after completing DCA?",
        a: "Yes! DCA graduates are qualified for back-office executive, computer operator, and administrative assistant roles across Gurugram and Delhi NCR.",
      },
      {
        q: "Do I get a dedicated computer for practice during DCA?",
        a: "Yes, every student has their own computer during every lab class.",
      },
    ],
    metaTitle: "DCA Course in Gurugram | Diploma in Computer Applications | VIT",
    metaDescription:
      "Enroll in the best DCA Course in Gurugram at Vivexa Institute of Technology near Palam Vihar. 100% practical lab training, MS Office, typing, and verified certification.",
  },
  {
    id: "adca",
    slug: "adca",
    title: "ADCA - Advanced Diploma in Computer Applications",
    shortTitle: "ADCA Diploma",
    category: "Diploma Programs",
    duration: "12 Months (1 Year)",
    level: "Beginner to Advanced",
    featured: true,
    tagline: "Comprehensive 1-year IT diploma covering office suites, Tally Prime GST, graphic design & web fundamentals.",
    description:
      "Our most prestigious 1-year diploma program equipping you with complete office software skills, computerized accounting with GST, graphic design, and web fundamentals.",
    longDescription:
      "The Advanced Diploma in Computer Applications (ADCA) is Vivexa Institute of Technology's flagship multi-disciplinary diploma. Ideal for students after 10th or 12th, graduation, or job seekers seeking an all-in-one skill qualification that opens doors in administrative, accounting, IT support, and creative domains throughout Gurugram and Delhi NCR.",
    prerequisites: "10th or 12th standard pass. No previous technical experience required.",
    learningOutcomes: [
      "Comprehensive mastery of entire MS Office Suite (Word, Advanced Excel, PowerPoint, Access)",
      "Professional accounting, vouchers, ledger, and GST filing in Tally Prime",
      "Visual branding, image manipulation, and flyer creation in Photoshop & CorelDraw/Canva",
      "Basic HTML/CSS web authoring and digital publishing",
      "Hardware basics, OS installation, and troubleshooting",
      "Industry capstone portfolio and live project completion",
    ],
    curriculum: [
      {
        module: "Semester 1: Foundation & Office Automation",
        topics: [
          "Computer fundamentals, architecture, and Windows operating systems",
          "Advanced MS Word: Documentation, documentation formatting, and mail merge",
          "Advanced MS Excel: Complex formulas, VLOOKUP, pivot tables, data analytics",
          "MS PowerPoint & Access database management",
        ],
      },
      {
        module: "Semester 2: Computerized Accounting with Tally Prime",
        topics: [
          "Accounting concepts: Journal entries, ledger, trial balance, P&L",
          "Tally Prime installation, company creation, and chart of accounts",
          "GST setup: CGST, SGST, IGST, e-invoicing, and GSTR filing",
          "Inventory management, payroll, and banking reconciliation",
        ],
      },
      {
        module: "Semester 3: Graphic Design & Multimedia",
        topics: [
          "Adobe Photoshop: Photo retouching, color grading, social media banners",
          "CorelDraw / Vector tools: Logo creation, visiting cards, pamphlets",
          "AI image generation tools and creative workflows",
        ],
      },
      {
        module: "Semester 4: Web Concepts & Capstone Project",
        topics: [
          "HTML5 & CSS3 layout basics",
          "Domain, web hosting, and CMS fundamentals",
          "Comprehensive live project submission & viva assessment",
        ],
      },
    ],
    careerRoles: [
      "Senior Computer Operator",
      "Accounts Executive",
      "Office Administrator",
      "Junior Graphic Designer",
      "IT Lab Assistant",
    ],
    certificationDetails:
      "Official 1-Year ADCA Diploma Certificate from Vivexa Institute of Technology with online verification on our website.",
    faqs: [
      {
        q: "Is ADCA valid for private and corporate jobs?",
        a: "Yes, our ADCA diploma is widely recognized by private corporations, chartered accountant offices, and tech enterprises across Gurugram.",
      },
      {
        q: "Can I pay the ADCA course fee in installments?",
        a: "Yes, we offer interest-free monthly installment facilities for the 1-year ADCA course.",
      },
      {
        q: "What software is covered in ADCA?",
        a: "Windows, MS Word, Advanced Excel, PowerPoint, Access, Tally Prime with GST, Adobe Photoshop, vector graphics, and HTML/CSS web basics.",
      },
    ],
    metaTitle: "ADCA Course in Gurugram | 1-Year Advanced Computer Diploma | VIT",
    metaDescription:
      "Join the 1-Year ADCA Course in Gurugram at Vivexa Institute of Technology. Learn MS Office, Tally Prime GST, Photoshop, and Web basics near Palam Vihar & Bajghera.",
  },
  {
    id: "tally-prime-gst",
    slug: "tally-prime-gst",
    title: "Tally Prime with GST & Computerized Accounting",
    shortTitle: "Tally Prime GST",
    category: "Accounting & Finance",
    duration: "3 Months",
    level: "Beginner to Advanced",
    featured: true,
    tagline: "Learn real-world corporate accounting, taxation, inventory, and GST return filing.",
    description:
      "Job-ready accounting course covering Tally Prime, debit/credit concepts, inventory management, TDS, payroll, and practical GST return preparation.",
    longDescription:
      "Accountants and financial executives are among the most consistently hired professionals in Gurugram's booming business corridors. The Tally Prime with GST course at Vivexa Institute of Technology gives you thorough hands-on training using authentic business scenarios, real invoice data, and the latest GST compliance regulations.",
    prerequisites: "10th/12th or graduate (Commerce or non-commerce background welcome).",
    learningOutcomes: [
      "Understand accounting fundamentals: debit, credit, golden rules, and journal entries",
      "Configure companies, groups, and ledgers in Tally Prime",
      "Record Purchase, Sales, Payment, Receipt, and Contra vouchers",
      "Manage stock groups, units of measure, and godowns (inventory management)",
      "Compute CGST, SGST, IGST, and generate e-Way bills",
      "Prepare GSTR-1, GSTR-3B return summaries and reconcile bank statements",
      "Handle TDS deductions, TCS, and employee payroll processing",
    ],
    curriculum: [
      {
        module: "Module 1: Accounting Principles & Company Setup",
        topics: [
          "Double entry bookkeeping principles",
          "Creating and configuring companies in Tally Prime",
          "Ledger creation with opening balances and groups",
        ],
      },
      {
        module: "Module 2: Day-to-Day Voucher Entry & Banking",
        topics: [
          "Sales, purchase, payment, receipt, contra, and journal vouchers",
          "Bank reconciliation statement (BRS)",
          "Interest calculations and credit limits",
        ],
      },
      {
        module: "Module 3: Inventory & Warehouse Management",
        topics: [
          "Stock categories, items, and multiple godown management",
          "Purchase orders, delivery notes, and purchase returns",
          "Sales orders, dispatch notes, and sales returns",
        ],
      },
      {
        module: "Module 4: GST, Taxation & Financial Reporting",
        topics: [
          "GST rules, tax rates, HSN/SAC codes",
          "Invoicing with GST and e-way bill generation",
          "GSTR-1, GSTR-2A/2B reconciliation, GSTR-3B preparation",
          "TDS calculation, payroll vouchers, Balance Sheet and P&L analysis",
        ],
      },
    ],
    careerRoles: [
      "Tally Operator",
      "Accountant",
      "GST Billing Executive",
      "Accounts Assistant",
      "Inventory Manager",
    ],
    certificationDetails:
      "Certificate in Computerized Accounting & Tally Prime with GST from Vivexa Institute of Technology, verifiable online.",
    faqs: [
      {
        q: "Can non-commerce students learn Tally Prime?",
        a: "Yes! We teach bookkeeping from the absolute basics before introducing Tally software, making it easy for Arts and Science students to master accounting.",
      },
      {
        q: "Do you teach real GST filing in Tally?",
        a: "Yes, you learn how to calculate GST, generate GST-compliant tax invoices, and prepare GSTR-1 and GSTR-3B reports.",
      },
    ],
    metaTitle: "Tally Prime with GST Course in Gurugram | Accounting Institute | VIT",
    metaDescription:
      "Best Tally Prime with GST training in Gurugram near Palam Vihar. Practical accounting, voucher entry, inventory, TDS, and GST returns at Vivexa Institute of Technology.",
  },
  {
    id: "basic-computer-skills",
    slug: "basic-computer-skills",
    title: "Basic Computer Skills & Digital Literacy",
    shortTitle: "Basic Computer Course",
    category: "Office Productivity",
    duration: "2 to 3 Months",
    level: "Absolute Beginner",
    featured: false,
    tagline: "Overcome computer fear and gain complete confidence in daily digital tasks.",
    description:
      "The perfect course for beginners, seniors, and students starting from scratch to master typing, Windows, MS Office, email, and internet safety.",
    longDescription:
      "Whether you are a student, homemaker, job seeker, or senior citizen, our Basic Computer Course is designed with maximum patience, practical support, and zero confusing jargon. In this course, you will learn to operate computers independently, use essential office applications, type with speed, and safely browse the internet.",
    prerequisites: "None! No prior knowledge of computers or English fluency required.",
    learningOutcomes: [
      "Operate computers, laptops, printers, and scanners independently",
      "Master fast touch typing in English (30+ WPM target)",
      "Draft letters, applications, and documents in Microsoft Word",
      "Maintain monthly expense sheets and basic lists in Microsoft Excel",
      "Send professional emails with attachments and manage Google Drive",
      "Use online services: bill payments, ticket bookings, and digital banking",
    ],
    curriculum: [
      {
        module: "Module 1: Getting Started with Computers",
        topics: [
          "Understanding CPU, monitor, mouse, keyboard, and peripherals",
          "Operating Windows 11/10: desktop, taskbar, start menu, settings",
          "Proper touch typing technique and speed training",
        ],
      },
      {
        module: "Module 2: Practical Microsoft Office",
        topics: [
          "MS Word: Typing letters, biodata, formatting text, inserting images and tables",
          "MS Excel: Basic rows, columns, calculation formulas, and print setup",
          "MS Paint and snipping tool for basic graphic edits",
        ],
      },
      {
        module: "Module 3: Internet & Everyday Digital Life",
        topics: [
          "Web browsers (Chrome, Edge), bookmarks, and safe searching",
          "Creating and managing Gmail accounts professionally",
          "Google Drive, online forms, and document sharing",
          "Recognizing online scams, phishing, and keeping passwords secure",
        ],
      },
    ],
    careerRoles: [
      "Data Entry Clerk",
      "Front Office Assistant",
      "Documentation Assistant",
      "Retail Billing Clerk",
    ],
    certificationDetails:
      "Certificate of Computer Proficiency from Vivexa Institute of Technology with online verification code.",
    faqs: [
      {
        q: "I have never touched a computer. Can I still learn?",
        a: "Yes! Our instructors specialize in guiding absolute beginners step-by-step at your own pace.",
      },
      {
        q: "What is the minimum age to join?",
        a: "Anyone from age 10 to 70+ can join our basic computer classes.",
      },
    ],
    metaTitle: "Basic Computer Course in Gurugram | Beginner Computer Classes | VIT",
    metaDescription:
      "Learn basic computer skills in Gurugram near Palam Vihar at Vivexa Institute of Technology. Hands-on typing, Windows, MS Word, Excel, and internet training for all ages.",
  },
  {
    id: "advanced-excel",
    slug: "advanced-excel",
    title: "Advanced Excel & Business Analytics",
    shortTitle: "Advanced Excel",
    category: "Office Productivity",
    duration: "2 Months",
    level: "Intermediate to Advanced",
    featured: true,
    tagline: "Master formulas, dynamic arrays, pivot tables, macros, and executive dashboards.",
    description:
      "High-impact Excel training covering XLOOKUP, INDEX/MATCH, dynamic arrays, Power Query, pivot reporting, What-If analysis, and interactive dashboards.",
    longDescription:
      "Microsoft Excel remains the undisputed operating system of corporate business. At Vivexa Institute of Technology, our Advanced Excel program transforms standard spreadsheet users into high-efficiency data specialists capable of analyzing large datasets, automating recurring reports, and building executive dashboards.",
    prerequisites: "Basic familiarity with Microsoft Excel.",
    learningOutcomes: [
      "Implement advanced lookup functions: XLOOKUP, VLOOKUP, INDEX & MATCH",
      "Harness logical, statistical, date/time, and text manipulation formulas",
      "Build dynamic Pivot Tables, slicers, timelines, and Pivot Charts",
      "Cleanse, transform, and merge large datasets using Power Query",
      "Create automated interactive business performance dashboards",
      "Implement What-If Analysis (Goal Seek, Scenario Manager, Data Tables)",
      "Record and edit basic VBA Macros for repetitive task automation",
    ],
    curriculum: [
      {
        module: "Module 1: Advanced Formula Mastery",
        topics: [
          "Lookup & reference: XLOOKUP, VLOOKUP, HLOOKUP, INDEX-MATCH",
          "Logical: IF, IFS, AND, OR, SWITCH, IFERROR",
          "Text & Math: TEXTSPLIT, CONCAT, SUMIFS, COUNTIFS, AVERAGEIFS",
          "Dynamic Arrays: FILTER, UNIQUE, SORT, SEQUENCE",
        ],
      },
      {
        module: "Module 2: Data Analysis & Visualization",
        topics: [
          "Conditional formatting with custom formula rules",
          "Data validation, dependent drop-down lists",
          "Pivot tables, calculated fields, grouped items, slicers, and timelines",
          "Advanced charts: Waterfall, Sunburst, Sparklines, Combo charts",
        ],
      },
      {
        module: "Module 3: Power Query & Automation",
        topics: [
          "Introduction to Power Query: Extract, Transform, Load (ETL)",
          "Unpivoting data, splitting columns, merging multiple Excel workbooks",
          "What-If analysis: Goal Seek and Scenario Manager",
          "Recording and running basic Excel VBA macros",
        ],
      },
      {
        module: "Module 4: Executive Business Dashboard Capstone",
        topics: [
          "Dashboard design principles and KPI structuring",
          "Building an end-to-end Sales & Financial Dashboard",
          "Final assessment and portfolio presentation",
        ],
      },
    ],
    careerRoles: [
      "MIS Executive",
      "Business Operations Analyst",
      "Financial Analyst Assistant",
      "Data Coordinator",
      "Reporting Specialist",
    ],
    certificationDetails:
      "Advanced Excel Specialist Certificate from Vivexa Institute of Technology, verifiable online.",
    faqs: [
      {
        q: "Is this course helpful for working professionals?",
        a: "Yes! Hundreds of corporate employees and business owners in Gurugram take this course to save hours each week by automating their reports.",
      },
      {
        q: "Do you teach XLOOKUP and Power Query?",
        a: "Yes, our syllabus includes the modern Microsoft 365 functions including XLOOKUP, dynamic arrays, and Power Query.",
      },
    ],
    metaTitle: "Advanced Excel Course in Gurugram | MIS & Dashboard Training | VIT",
    metaDescription:
      "Master Advanced Excel in Gurugram near Palam Vihar at Vivexa Institute of Technology. Learn XLOOKUP, Pivot Tables, Power Query, Macros & Business Dashboards.",
  },
  {
    id: "web-development",
    slug: "web-development",
    title: "Full Stack Web Development (MERN Stack)",
    shortTitle: "Web Development",
    category: "Programming & Tech",
    duration: "6 Months",
    level: "Beginner to Advanced",
    featured: true,
    tagline: "Build responsive web applications from scratch with HTML, CSS, JavaScript, React & Node.js.",
    description:
      "Comprehensive coding bootcamp covering frontend, backend, databases, APIs, Git/GitHub, and deploying live production applications.",
    longDescription:
      "Web development is one of the highest-paying tech skills in Gurugram's IT hubs like Cyber City and Udyog Vihar. Vivexa Institute of Technology's Full Stack Web Development course teaches you modern web software engineering through real-world software architecture, hands-on coding drills, and live project deployment.",
    prerequisites: "Basic computer familiarity. Prior coding experience is NOT required.",
    learningOutcomes: [
      "Craft semantic, accessible, responsive websites with HTML5 & modern CSS3",
      "Master core and modern JavaScript (ES6+, DOM manipulation, async/await, APIs)",
      "Develop interactive Single Page Applications using React.js and modern state management",
      "Build scalable RESTful backend APIs with Node.js and Express",
      "Store and query relational and NoSQL databases (MongoDB / PostgreSQL)",
      "Manage source code collaboratively with Git and GitHub",
      "Deploy live full-stack applications on cloud platforms (Vercel, Render)",
    ],
    curriculum: [
      {
        module: "Module 1: Modern Web Foundations",
        topics: [
          "HTML5 semantic structure, forms, and web accessibility",
          "CSS3: Flexbox, Grid, animations, media queries, and Tailwind CSS",
          "Building 3 responsive landing pages from Figma mockups",
        ],
      },
      {
        module: "Module 2: JavaScript Mastery (Core to Advanced)",
        topics: [
          "Variables, datatypes, operators, and control structures",
          "Functions, scope, closures, array methods (map, filter, reduce)",
          "DOM manipulation, event handling, and form validation",
          "Asynchronous JavaScript: Promises, fetch API, async/await",
        ],
      },
      {
        module: "Module 3: Frontend Engineering with React.js",
        topics: [
          "Component-driven architecture and JSX",
          "React Hooks: useState, useEffect, useRef, useMemo, custom hooks",
          "Client-side routing with React Router",
          "Connecting React to third-party REST APIs",
        ],
      },
      {
        module: "Module 4: Backend & Database (Node.js & MongoDB)",
        topics: [
          "Node.js runtime environment and npm packages",
          "Express.js server setup, routing, and middleware",
          "MongoDB database design, collections, and Mongoose ORM",
          "User authentication with JWT (JSON Web Tokens) and bcrypt",
          "Full-stack Capstone Project deployment and GitHub portfolio",
        ],
      },
    ],
    careerRoles: [
      "Frontend Developer",
      "React Developer",
      "Full Stack Web Developer",
      "Junior Software Engineer",
      "Web Designer",
    ],
    certificationDetails:
      "Full Stack Web Development Professional Certificate from Vivexa Institute of Technology with online verification.",
    faqs: [
      {
        q: "Can I learn web development if I don't have a computer science degree?",
        a: "Yes! Many of our most successful web development students come from B.Com, B.A., or non-IT backgrounds. We start with fundamental logic and progress systematically.",
      },
      {
        q: "Do students build real web apps during training?",
        a: "Yes, students build multiple live projects including responsive business websites, e-commerce stores, and interactive dashboards.",
      },
    ],
    metaTitle: "Web Development Course in Gurugram | Full Stack Coding Institute | VIT",
    metaDescription:
      "Learn Full Stack Web Development in Gurugram at Vivexa Institute of Technology near Palam Vihar. Practical React, Node.js, JavaScript, and live projects.",
  },
  {
    id: "graphic-design",
    slug: "graphic-design",
    title: "Graphic Design & UI/UX Multimedia",
    shortTitle: "Graphic Design",
    category: "Design & Creative",
    duration: "4 Months",
    level: "Beginner to Intermediate",
    featured: true,
    tagline: "Unleash your creativity with Photoshop, Illustrator, Canva, and modern digital branding.",
    description:
      "Creative design course mastering visual branding, social media creatives, print media, photo retouching, logo design, and UI design basics.",
    longDescription:
      "From social media agencies to corporate marketing departments, every business in Gurugram needs skilled graphic designers. Vivexa Institute of Technology provides rigorous design training balancing fundamental artistic principles (typography, color theory, layout hierarchy) with industry-standard design software.",
    prerequisites: "Basic computer familiarity and a passion for creative visual arts.",
    learningOutcomes: [
      "Understand design theory: color harmony, typography pairing, composition rules",
      "Manipulate, retouch, and color grade photographs in Adobe Photoshop",
      "Design scalable vector logos, icons, and illustrations in Adobe Illustrator",
      "Rapidly produce engaging social media creatives and reels templates in Canva Pro",
      "Create print-ready materials: brochures, banners, business cards, packaging",
      "Design modern website and mobile app mockups in Figma",
      "Build a professional Behance / portfolio showcase",
    ],
    curriculum: [
      {
        module: "Module 1: Design Fundamentals & Adobe Photoshop",
        topics: [
          "Principles of visual hierarchy, contrast, balance, and color spaces",
          "Photoshop interface, layers, masks, and smart objects",
          "Photo restoration, background removal, retouching, and compositing",
          "Social media post and banner design with typography",
        ],
      },
      {
        module: "Module 2: Vector Art & Adobe Illustrator",
        topics: [
          "Pen tool mastery and shape geometry",
          "Logo design process: moodboards, sketching, vectorization",
          "Business stationery: visiting cards, letterheads, envelopes",
          "Vector illustrations and icon design",
        ],
      },
      {
        module: "Module 3: Commercial Print & Digital Media",
        topics: [
          "Flyer, trifold brochure, roll-up banner, and poster layouts",
          "CMYK vs RGB color standards, bleed, crop marks, and printing output",
          "Canva workflows and social media content creation",
        ],
      },
      {
        module: "Module 4: UI/UX & Digital Portfolio",
        topics: [
          "Introduction to Figma: frames, auto-layout, wireframing",
          "Website landing page UI design project",
          "Curating a polished creative portfolio on Behance",
        ],
      },
    ],
    careerRoles: [
      "Graphic Designer",
      "Social Media Creative Designer",
      "Visual Content Creator",
      "Photoshop Artist",
      "Junior UI Designer",
    ],
    certificationDetails:
      "Certificate in Graphic Design & Multimedia from Vivexa Institute of Technology, verifiable online.",
    faqs: [
      {
        q: "Do I need drawing skills to join graphic design?",
        a: "No, drawing is not required. Graphic design is about layout, visual hierarchy, typography, and mastering digital software tools.",
      },
      {
        q: "Will I have a portfolio by the end of the course?",
        a: "Yes, every student graduates with an online portfolio containing 15+ finished client-style designs.",
      },
    ],
    metaTitle: "Graphic Design Course in Gurugram | Photoshop & Illustrator | VIT",
    metaDescription:
      "Join the best Graphic Design Course in Gurugram near Palam Vihar at Vivexa Institute of Technology. Learn Photoshop, Illustrator, Canva, UI design, and branding.",
  },
  {
    id: "data-analytics",
    slug: "data-analytics",
    title: "Data Analytics with Python & SQL",
    shortTitle: "Data Analytics",
    category: "Programming & Tech",
    duration: "4 to 6 Months",
    level: "Beginner to Advanced",
    featured: true,
    tagline: "Turn raw business data into actionable insights using Python, SQL, Excel & Power BI.",
    description:
      "High-demand analytics course covering SQL relational databases, Python programming (Pandas, NumPy), data visualization, and business dashboards.",
    longDescription:
      "Gurugram's Fortune 500 corporations, fintech firms, and startups rely on data analysts to drive strategic decision making. At Vivexa Institute of Technology, our Data Analytics program provides hands-on exposure to the entire analytical pipeline: extracting data with SQL, cleaning and processing data with Python, and presenting findings through compelling visual dashboards.",
    prerequisites: "Basic computer familiarity and comfort with basic mathematics/logic.",
    learningOutcomes: [
      "Extract and query business data with SQL (SELECT, JOINs, GROUP BY, subqueries)",
      "Write clean Python scripts for data manipulation using Pandas and NumPy",
      "Cleanse messy, incomplete datasets and handle missing values",
      "Create data visualizations using Matplotlib, Seaborn, and modern charting tools",
      "Formulate statistical hypotheses and conduct exploratory data analysis (EDA)",
      "Build interactive business intelligence dashboards in Power BI / Excel",
      "Solve end-to-end industry analytics case studies",
    ],
    curriculum: [
      {
        module: "Module 1: Advanced Excel for Data Analysis",
        topics: [
          "Advanced lookup functions and logical modeling",
          "Pivot tables, data cleansing, and data validation",
          "Power Query for automated data consolidation",
        ],
      },
      {
        module: "Module 2: Relational Databases & SQL",
        topics: [
          "Relational database concepts and schema design",
          "Writing SQL queries: filtering, aggregations, and sorting",
          "Table JOINs (INNER, LEFT, RIGHT, FULL), subqueries, and window functions",
          "Case study: querying customer and sales data",
        ],
      },
      {
        module: "Module 3: Python for Data Science",
        topics: [
          "Python programming fundamentals: syntax, data structures, loops",
          "NumPy: numerical arrays and vector calculations",
          "Pandas: DataFrames, series, indexing, merging, reshaping",
          "Data cleansing: handling nulls, formatting dates, deduplication",
        ],
      },
      {
        module: "Module 4: Data Visualization & Capstone Case Study",
        topics: [
          "Exploratory Data Analysis (EDA) methodology",
          "Visual storytelling with Matplotlib and Seaborn",
          "Building interactive Power BI dashboards",
          "Real-world business capstone project presentation",
        ],
      },
    ],
    careerRoles: [
      "Data Analyst",
      "Junior Business Analyst",
      "Operations Analyst",
      "Reporting Analyst",
      "SQL Developer",
    ],
    certificationDetails:
      "Certificate in Data Analytics & Python from Vivexa Institute of Technology, verifiable online.",
    faqs: [
      {
        q: "Do I need a mathematics or engineering background for data analytics?",
        a: "No advanced math is needed. If you know basic school math and logic, we teach all the statistical concepts and coding from the basics.",
      },
      {
        q: "What tools will I learn in this course?",
        a: "SQL, Python (Pandas, NumPy, Matplotlib, Seaborn), Advanced Excel, and Power BI.",
      },
    ],
    metaTitle: "Data Analytics Course in Gurugram | Python & SQL Training | VIT",
    metaDescription:
      "Best Data Analytics Course in Gurugram near Palam Vihar at Vivexa Institute of Technology. Master Python, SQL, Advanced Excel, and Power BI with live datasets.",
  },
  {
    id: "artificial-intelligence",
    slug: "artificial-intelligence",
    title: "Artificial Intelligence & AI Tools for Professionals",
    shortTitle: "AI Tools Course",
    category: "Programming & Tech",
    duration: "2 Months",
    level: "All Levels",
    featured: true,
    tagline: "Supercharge your productivity using ChatGPT, Claude, Midjourney, and modern AI workflows.",
    description:
      "Practical AI training designed for students, professionals, and entrepreneurs to automate daily work, generate content, and build AI-assisted workflows.",
    longDescription:
      "Artificial Intelligence is rapidly reshaping the modern workplace. At Vivexa Institute of Technology, this course does not bog you down with abstract academic theory—it empowers you to immediately use state-of-the-art AI tools (LLMs, generative imagery, coding copilots, and automation platforms) to do tasks 10x faster.",
    prerequisites: "Basic computer familiarity and internet browsing skills.",
    learningOutcomes: [
      "Master prompt engineering techniques across ChatGPT, Claude, and Gemini",
      "Generate marketing copy, professional emails, and comprehensive reports in seconds",
      "Create photorealistic images, social banners, and mockups with generative AI",
      "Use AI for data analysis, spreadsheet formulas, and rapid code generation",
      "Automate repetitive daily workflows using no-code AI tools",
      "Understand ethical AI usage, data privacy, and intellectual property guidelines",
    ],
    curriculum: [
      {
        module: "Module 1: Foundations of Generative AI & Prompt Engineering",
        topics: [
          "How Large Language Models (LLMs) work: strengths and limitations",
          "Core prompt engineering frameworks (role-prompting, few-shot, step-by-step reasoning)",
          "Comparative exploration: ChatGPT, Claude, Google Gemini",
        ],
      },
      {
        module: "Module 2: AI for Office Productivity & Content",
        topics: [
          "Drafting professional communications, contracts, and proposals",
          "Summarizing long PDFs, transcripts, and market research documents",
          "Excel & Google Sheets formula generation with AI assistants",
        ],
      },
      {
        module: "Module 3: Generative Imagery & Creative AI",
        topics: [
          "Midjourney, DALL-E, and Canva Magic Studio prompting",
          "Creating marketing visuals, product mockups, and presentations",
          "AI voice synthesis and video generator overviews",
        ],
      },
      {
        module: "Module 4: AI Automation & Future-Ready Workflows",
        topics: [
          "Custom GPTs and personalized system prompts",
          "Integrating AI into daily business operations",
          "Final practical capstone project and productivity audit",
        ],
      },
    ],
    careerRoles: [
      "AI Productivity Specialist",
      "Digital Operations Executive",
      "Content & Marketing Specialist",
      "Prompt Specialist",
    ],
    certificationDetails:
      "Certificate in AI Tools & Productivity from Vivexa Institute of Technology, verifiable online.",
    faqs: [
      {
        q: "Do I need coding skills to join the AI Tools course?",
        a: "No! This course is completely no-code and focuses on practical prompt engineering and modern AI workplace tools.",
      },
      {
        q: "How does this course benefit working professionals?",
        a: "It allows professionals to automate email writing, research, document summarization, presentations, and spreadsheet formulas.",
      },
    ],
    metaTitle: "Artificial Intelligence Course in Gurugram | AI Tools Training | VIT",
    metaDescription:
      "Master modern AI tools in Gurugram near Palam Vihar at Vivexa Institute of Technology. Practical ChatGPT, Claude, prompt engineering, and automation training.",
  },
  {
    id: "digital-marketing",
    slug: "digital-marketing",
    title: "Digital Marketing & SEO Specialist Course",
    shortTitle: "Digital Marketing",
    category: "Marketing & Media",
    duration: "3 to 4 Months",
    level: "Beginner to Intermediate",
    featured: false,
    tagline: "Drive traffic, generate leads, and master SEO, Google Ads & Social Media Marketing.",
    description:
      "Hands-on digital marketing program covering Search Engine Optimization (SEO), Google Search Ads, Meta/Instagram Ads, content creation, and analytics.",
    longDescription:
      "Businesses in Gurugram and Delhi NCR are competing fiercely for customer attention online. Vivexa Institute of Technology's Digital Marketing course teaches you proven organic and paid marketing tactics that bring real customers to websites, storefronts, and digital services.",
    prerequisites: "Basic computer and internet literacy.",
    learningOutcomes: [
      "Master On-Page, Off-Page, and Technical Search Engine Optimization (SEO)",
      "Rank websites locally on Google Maps and organic local searches",
      "Set up, manage, and optimize Google Ads search and display campaigns",
      "Run targeted social media ad campaigns across Instagram, Facebook, and LinkedIn",
      "Understand Google Analytics 4 (GA4) and Google Search Console metrics",
      "Build high-converting landing pages and lead funnels",
    ],
    curriculum: [
      {
        module: "Module 1: Search Engine Optimization (SEO)",
        topics: [
          "How search engines crawl, index, and rank content",
          "Keyword research and search intent mapping",
          "On-page optimization: titles, meta descriptions, headings, schema markup",
          "Local SEO: Google Business Profile, local citations, and NAP consistency",
        ],
      },
      {
        module: "Module 2: Google Ads (Search Engine Marketing)",
        topics: [
          "Google Ads account structure and bidding strategies",
          "Writing compelling ad copy and ad extensions",
          "Negative keywords, quality score optimization, and conversion tracking",
        ],
      },
      {
        module: "Module 3: Social Media Marketing (SMM)",
        topics: [
          "Instagram & Meta Ads Manager: campaign objectives, targeting, pixel setup",
          "Creative ad design and video hook formulas",
          "LinkedIn organic brand building and B2B marketing fundamentals",
        ],
      },
      {
        module: "Module 4: Analytics, Email Marketing & Capstone",
        topics: [
          "Google Analytics 4: events, conversion paths, and user reports",
          "Google Search Console for performance monitoring and indexing",
          "Lead generation campaign capstone project",
        ],
      },
    ],
    careerRoles: [
      "Digital Marketing Executive",
      "SEO Executive",
      "PPC / Google Ads Specialist",
      "Social Media Manager",
      "Lead Generation Specialist",
    ],
    certificationDetails:
      "Certificate in Digital Marketing & SEO from Vivexa Institute of Technology, verifiable online.",
    faqs: [
      {
        q: "Do you teach practical SEO on live websites?",
        a: "Yes, students work on live website optimization, keyword research, and Google Search Console data during training.",
      },
      {
        q: "What job opportunities exist in digital marketing?",
        a: "Gurugram has hundreds of digital marketing agencies and e-commerce companies seeking SEO executives, social media managers, and ad specialists.",
      },
    ],
    metaTitle: "Digital Marketing Course in Gurugram | SEO & Ads Training | VIT",
    metaDescription:
      "Enroll in the best Digital Marketing Course in Gurugram near Palam Vihar at Vivexa Institute of Technology. Master SEO, Google Ads, Meta Ads, and Analytics.",
  },
];
