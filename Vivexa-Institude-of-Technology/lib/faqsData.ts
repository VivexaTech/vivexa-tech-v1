export interface FaqItem {
  id: number;
  category: string;
  question: string;
  answer: string;
}

export const INSTITUTE_FAQS: FaqItem[] = [
  // 1. General Institute Questions
  {
    id: 1,
    category: "General Institute Questions",
    question: "What is Vivexa Institute of Technology?",
    answer:
      "Vivexa Institute of Technology (VIT) is a premier computer education and practical IT training institute located in Gurugram, Haryana. We specialize in career-oriented training in computer fundamentals, diploma courses (DCA/ADCA), accounting software (Tally Prime + GST), modern web development, graphic design, data analytics, and emerging artificial intelligence tools.",
  },
  {
    id: 2,
    category: "General Institute Questions",
    question: "Where is your institute located?",
    answer:
      "Our institute is conveniently located at Plot No. E1-7, 1st Floor, DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurgaon, Haryana 122017. We are situated right at Bajghera Chowk with easy connectivity to Palam Vihar, Dwarka Expressway, and surrounding sectors.",
  },
  {
    id: 3,
    category: "General Institute Questions",
    question: "What are your institute's opening hours?",
    answer:
      "Vivexa Institute of Technology is open Monday through Saturday from 9:00 AM to 6:00 PM. We offer flexible morning, afternoon, and evening classroom batches to suit school students, college learners, and working professionals.",
  },
  {
    id: 4,
    category: "General Institute Questions",
    question: "Is Vivexa a government or private institute?",
    answer:
      "Vivexa Institute of Technology is a private professional skill-development institute registered in Haryana. Our training curricula follow recognized industry benchmarks and our certificates are verifiable online for private and corporate employment.",
  },
  {
    id: 5,
    category: "General Institute Questions",
    question: "What makes Vivexa different from other computer institutes?",
    answer:
      "Unlike conventional institutes that emphasize theoretical lectures, Vivexa focuses on 100% practical lab training with a dedicated computer for every student, curriculum aligned with industry requirements, live project experience, mentorship from industry veterans, online certificate verification, and dedicated career guidance.",
  },
  {
    id: 6,
    category: "General Institute Questions",
    question: "Do you provide classroom training?",
    answer:
      "Yes, we provide immersive, fully equipped classroom training at our Gurugram center. Every classroom is air-conditioned and connected to high-speed fiber internet with individual workstations for hands-on practice.",
  },
  {
    id: 7,
    category: "General Institute Questions",
    question: "Do you offer online classes?",
    answer:
      "Yes, we provide hybrid and online class options through our student portal featuring live interactive classes, lecture recordings, doubt-clearing sessions, and digital course materials for students unable to attend in-person daily.",
  },
  {
    id: 8,
    category: "General Institute Questions",
    question: "Can I visit the institute before taking admission?",
    answer:
      "Absolutely! We encourage prospective students and parents to visit our campus during working hours (Mon–Sat, 9 AM – 6 PM) to tour our computer labs, interact with faculty, review the syllabus, and experience our learning environment.",
  },
  {
    id: 9,
    category: "General Institute Questions",
    question: "Do you provide a free demo class?",
    answer:
      "Yes, we offer a complimentary demo session so you can evaluate the teaching style, lab facilities, and course content before finalizing your admission.",
  },
  {
    id: 10,
    category: "General Institute Questions",
    question: "How can I contact your admission team?",
    answer:
      "You can contact our admission team by phone or WhatsApp at +91 95821 94338, email us at info@vivexatech.in or contact@vivexatech.in, or submit the enquiry form on our website's Admissions page.",
  },

  // 2. Courses & Training
  {
    id: 11,
    category: "Courses & Training",
    question: "What courses do you offer?",
    answer:
      "We offer comprehensive courses including Basic Computer Skills, DCA (Diploma in Computer Applications), ADCA (Advanced Diploma in Computer Applications), Tally Prime with GST, Advanced Excel & Business Analytics, Full Stack Web Development, Graphic Design & UI/UX, Python & Data Analytics, and AI Tools for Professionals.",
  },
  {
    id: 12,
    category: "Courses & Training",
    question: "Which course is best for beginners?",
    answer:
      "For beginners with little or no computer background, we recommend our Basic Computer Course or DCA (Diploma in Computer Applications). These courses cover Windows OS, typing, MS Office (Word, Excel, PowerPoint), email etiquette, and fundamental internet utilities.",
  },
  {
    id: 13,
    category: "Courses & Training",
    question: "Which course is best for getting a job?",
    answer:
      "Courses like Tally Prime with GST (for accounting and finance jobs), ADCA (for office executive, back-office, and data entry roles), Full Stack Web Development (for software and IT careers), and Data Analytics with Python/Excel (for corporate analyst positions) have strong employment demand across Gurugram and Delhi NCR.",
  },
  {
    id: 14,
    category: "Courses & Training",
    question: "Do you offer Basic Computer courses?",
    answer:
      "Yes, we provide a complete Basic Computer course covering computer hardware basics, Windows navigation, touch typing, MS Word, Excel, PowerPoint, internet browsing, and digital security.",
  },
  {
    id: 15,
    category: "Courses & Training",
    question: "What is the difference between DCA and ADCA?",
    answer:
      "DCA (Diploma in Computer Applications) is typically a 6-month course covering computer fundamentals, office suites, and basic database concepts. ADCA (Advanced Diploma in Computer Applications) is an intensive 1-year diploma that covers everything in DCA plus advanced financial accounting (Tally Prime), graphic design basics, web fundamentals, and practical software applications.",
  },
  {
    id: 16,
    category: "Courses & Training",
    question: "Do you offer Advanced Excel training?",
    answer:
      "Yes! Our Advanced Excel program covers VLOOKUP/XLOOKUP, INDEX/MATCH, Pivot Tables & Pivot Charts, nested logic functions, data validation, conditional formatting, What-If analysis, macros, and business dashboard creation.",
  },
  {
    id: 17,
    category: "Courses & Training",
    question: "Do you teach Tally Prime with GST?",
    answer:
      "Yes, we teach the latest Tally Prime version with real-world GST compliance, voucher creation, ledger management, inventory tracking, payroll processing, bank reconciliation, e-way bills, and GSTR-1 / GSTR-3B return filing.",
  },
  {
    id: 18,
    category: "Courses & Training",
    question: "Do you offer Digital Marketing courses?",
    answer:
      "Yes, our Digital Marketing curriculum covers Search Engine Optimization (SEO), Google Ads, Social Media Marketing (Meta/Instagram/LinkedIn), content marketing, email marketing, and Google Analytics.",
  },
  {
    id: 19,
    category: "Courses & Training",
    question: "Do you provide Data Analyst training?",
    answer:
      "Yes, we offer Data Analytics training focusing on Advanced Excel, SQL database querying, Python for data manipulation (Pandas, NumPy), data visualization (Matplotlib, Seaborn), and business intelligence dashboards.",
  },
  {
    id: 20,
    category: "Courses & Training",
    question: "Do you offer Artificial Intelligence courses?",
    answer:
      "Yes, we offer practical courses on AI Tools for Professionals (ChatGPT, Claude, Midjourney, Canva AI, automation workflows) as well as Python programming foundations for machine learning and artificial intelligence.",
  },
  {
    id: 21,
    category: "Courses & Training",
    question: "Can I learn programming without prior coding knowledge?",
    answer:
      "Yes, absolutely. Our programming modules start from absolute ground zero—teaching core problem solving, algorithmic thinking, and syntax step-by-step with patient, mentor-led guidance.",
  },
  {
    id: 22,
    category: "Courses & Training",
    question: "Do you teach web development?",
    answer:
      "Yes, we provide full stack web development training covering HTML5, CSS3, modern JavaScript (ES6+), React.js, Node.js, Express, databases (MongoDB / SQL), Git/GitHub, and deploying live applications.",
  },
  {
    id: 23,
    category: "Courses & Training",
    question: "Do you provide practical training on computers?",
    answer:
      "Yes, every single session involves hands-on computer work. Each student is allocated an individual computer in our lab to immediately practice what is being taught.",
  },
  {
    id: 24,
    category: "Courses & Training",
    question: "Do you work on live projects during training?",
    answer:
      "Yes, students build practical live projects—such as responsive websites, business balance sheets in Tally Prime, interactive Excel dashboards, and branding design collaterals—to include in their personal portfolio.",
  },

  // 3. Fees & Admission
  {
    id: 25,
    category: "Fees & Admission",
    question: "What is the fee for each course?",
    answer:
      "Our fees are affordable and competitive, tailored to each course's duration and technical depth. Please contact our admission counselor at +91 95821 94338 or visit our center for the current fee structure and seasonal concessions.",
  },
  {
    id: 26,
    category: "Fees & Admission",
    question: "Can I pay course fees in installments?",
    answer:
      "Yes, we provide flexible, interest-free monthly installment options for long-term programs like ADCA, Web Development, and Data Analytics.",
  },
  {
    id: 27,
    category: "Fees & Admission",
    question: "Is there any registration fee?",
    answer:
      "A nominal registration fee is collected at the time of admission to reserve your seat and computer lab workstation, which is adjusted toward your total course fees.",
  },
  {
    id: 28,
    category: "Fees & Admission",
    question: "Are there any discounts available?",
    answer:
      "We offer merit discounts, early-bird concessions for new batches, and sibling/referral discounts. Check with our admissions desk for active offers.",
  },
  {
    id: 29,
    category: "Fees & Admission",
    question: "What is the admission process?",
    answer:
      "The admission process is straightforward: 1) Fill out our online admission form or visit our campus; 2) Attend a free counseling session to choose the right course; 3) Submit required identity documents; 4) Choose your preferred batch timing and confirm enrollment.",
  },
  {
    id: 30,
    category: "Fees & Admission",
    question: "What documents are required for admission?",
    answer:
      "You need: a copy of your Aadhaar card or government photo ID, passport-size photographs, and a copy of your highest educational qualification mark sheet (10th/12th/Graduation).",
  },
  {
    id: 31,
    category: "Fees & Admission",
    question: "Can I join without having computer knowledge?",
    answer:
      "Yes! Most of our students start with zero previous computer experience. Our instructors teach starting from how to hold a mouse and power on a PC up to professional industry applications.",
  },
  {
    id: 32,
    category: "Fees & Admission",
    question: "Can I change my course after admission?",
    answer:
      "Yes, students may request a course change within the first week of classes after discussing with their faculty mentor and the counseling office.",
  },
  {
    id: 33,
    category: "Fees & Admission",
    question: "When is the next batch starting?",
    answer:
      "New batches commence every week on Mondays and the 1st and 15th of each month for regular weekday programs, as well as every Saturday for weekend batches.",
  },
  {
    id: 34,
    category: "Fees & Admission",
    question: "Are weekend batches available?",
    answer:
      "Yes, we run dedicated weekend batches (Saturday & Sunday) designed specifically for working professionals and university students.",
  },

  // 4. Certificates & Career
  {
    id: 35,
    category: "Certificates & Career",
    question: "Will I receive a certificate after completing my course?",
    answer:
      "Yes. Upon successful completion of your coursework, practical assignments, and final assessment, you will be awarded an official certificate from Vivexa Institute of Technology.",
  },
  {
    id: 36,
    category: "Certificates & Career",
    question: "Is the certificate verifiable online?",
    answer:
      "Yes! Every certificate issued has a unique Certificate Verification ID that can be verified 24/7 on our official website at vit.vivexatech.in/verify by prospective employers and educational institutions.",
  },
  {
    id: 37,
    category: "Certificates & Career",
    question: "Will I receive a physical certificate?",
    answer:
      "Yes, students receive an authentic, hard-copy printed certificate with official seal and hologram in addition to their digital verifiable credential.",
  },
  {
    id: 38,
    category: "Certificates & Career",
    question: "Is your certificate useful for job applications?",
    answer:
      "Yes. Our certificates are recognized by private companies, SMBs, accounting firms, and IT agencies throughout Gurugram, Delhi NCR, and across India as proof of practical computer and technical proficiency.",
  },
  {
    id: 39,
    category: "Certificates & Career",
    question: "Do you provide internship opportunities?",
    answer:
      "Yes, high-performing students who complete their courses successfully have opportunities to qualify for internships through Vivexa Tech and partner companies to gain real work experience.",
  },
  {
    id: 40,
    category: "Certificates & Career",
    question: "Can students work on real projects?",
    answer:
      "Yes! Project-based learning is a foundational pillar of our curriculum. Students work on actual industry case studies, client-style deliverables, and capstone projects.",
  },
  {
    id: 41,
    category: "Certificates & Career",
    question: "Do you provide placement assistance?",
    answer:
      "Yes, we provide placement assistance including resume building, LinkedIn profile optimization, interview preparation workshops, and sharing student profiles with our recruiting network.",
  },
  {
    id: 42,
    category: "Certificates & Career",
    question: "Do you help students prepare their resumes?",
    answer:
      "Yes, our career guidance team assists every graduating student in crafting an ATS-friendly resume highlighting their specific practical tools, technical skills, and completed projects.",
  },
  {
    id: 43,
    category: "Certificates & Career",
    question: "Can I get practical work experience through Vivexa Tech?",
    answer:
      "Eligible graduates who show strong technical skill and punctuality can be selected for practical training and live client assignments through Vivexa Tech's technology services division.",
  },
  {
    id: 44,
    category: "Certificates & Career",
    question: "Will I get a work experience certificate after an internship?",
    answer:
      "Yes, students who complete an internship with Vivexa Tech receive an official Internship Experience Certificate detailing their role, technologies used, and completed deliverables.",
  },

  // 5. Student-Specific Questions
  {
    id: 45,
    category: "Student-Specific Questions",
    question: "Can school students join your courses?",
    answer:
      "Yes! School students from class 6th to 12th regularly join our Basic Computer, Coding Basics, and Graphic Design programs to build digital fluency and gain an early edge.",
  },
  {
    id: 46,
    category: "Student-Specific Questions",
    question: "Can college students join?",
    answer:
      "Yes, undergraduate and postgraduate students (B.Com, B.A., B.Sc, B.Tech, BCA, BBA) frequently join for specialized job skills like Advanced Excel, Tally Prime GST, Web Development, and Python.",
  },
  {
    id: 47,
    category: "Student-Specific Questions",
    question: "Can working professionals enrol?",
    answer:
      "Yes, working professionals looking to upskill, transition into IT/data roles, or master business automation can enroll in our early morning, late evening, or weekend batches.",
  },
  {
    id: 48,
    category: "Student-Specific Questions",
    question: "What is the minimum age for admission?",
    answer:
      "We accept students from age 12 and above. There is no upper age limit—we welcome learners of all ages looking to master technology.",
  },
  {
    id: 49,
    category: "Student-Specific Questions",
    question: "Can I attend classes after college hours?",
    answer:
      "Yes, we have dedicated afternoon and evening batches (between 3:00 PM and 6:00 PM) scheduled specifically so college students can attend after their daily lectures.",
  },
  {
    id: 50,
    category: "Student-Specific Questions",
    question: "Will I get a separate computer for practice?",
    answer:
      "Yes, 100%. We follow a strict 1:1 computer-to-student ratio. Every student gets their own workstation during class and lab practice hours.",
  },
  {
    id: 51,
    category: "Student-Specific Questions",
    question: "Can I access recorded lectures?",
    answer:
      "Yes, students enrolled in supported courses have access to the Vivexa Learn Student Portal where recorded lectures and concept tutorials can be reviewed anytime.",
  },
  {
    id: 52,
    category: "Student-Specific Questions",
    question: "Will I get study materials?",
    answer:
      "Yes, we provide curated study guides, shortcut cheatsheets, practice datasets, and digital notes for all course modules.",
  },
  {
    id: 53,
    category: "Student-Specific Questions",
    question: "Can I ask doubts outside classroom hours?",
    answer:
      "Yes, our faculty members are available during lab practice hours and via our student support portal to answer questions and resolve technical hurdles.",
  },
  {
    id: 54,
    category: "Student-Specific Questions",
    question: "What happens if I miss a class?",
    answer:
      "If you miss a class due to illness or personal reasons, you can request a backup session with your instructor and review the corresponding lesson in our student portal so you never fall behind.",
  },

  // 6. Location & Accessibility
  {
    id: 55,
    category: "Location & Accessibility",
    question: "Is your institute near Palam Vihar?",
    answer:
      "Yes, we are located right next to Palam Vihar, Gurugram. It takes only 5 to 7 minutes to reach our institute from Palam Vihar Blocks A, B, C, F, and Vyapar Kendra via Bajghera Road.",
  },
  {
    id: 56,
    category: "Location & Accessibility",
    question: "How far is VIT from Bajghera Chowk?",
    answer:
      "We are situated just 500 meters from Bajghera Chowk (less than 2 minutes by foot or e-rickshaw), making our institute extremely accessible for students from Bajghera, New Palam Vihar, and Dwarka Expressway.",
  },
  {
    id: 57,
    category: "Location & Accessibility",
    question: "Is parking available?",
    answer:
      "Yes, convenient two-wheeler and four-wheeler parking is available near DD Complex at Bajghera Chowk for students and visiting parents.",
  },
  {
    id: 58,
    category: "Location & Accessibility",
    question: "How can I reach your institute?",
    answer:
      "You can easily reach us via Bajghera Chowk or Sheetla Mata Mandir Road. Direct shared autos and e-rickshaws run frequently between Gurugram Railway Station, Old Delhi Road, Palam Vihar, Krishna Chowk, and our campus.",
  },
  {
    id: 59,
    category: "Location & Accessibility",
    question: "Is the institute easily accessible by public transport?",
    answer:
      "Yes, our institute is well connected by Haryana Roadways local buses, shared autos, and e-rickshaws operating continuously along Main Ashok Vihar Road, Bajghera Chowk, and Sector 23 / Old Delhi Road.",
  },
];

export const FAQ_CATEGORIES = [
  "All Questions",
  "General Institute Questions",
  "Courses & Training",
  "Fees & Admission",
  "Certificates & Career",
  "Student-Specific Questions",
  "Location & Accessibility",
];
