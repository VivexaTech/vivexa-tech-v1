export interface LocationInfo {
  slug: string;
  name: string;
  subTitle: string;
  distanceFromCampus: string;
  approxTravelTime: string;
  pincode: string;
  nearbyLandmarks: string[];
  sectorsCovered: string[];
  connectivityNotes: string;
  bestTransportMode: string;
  whyStudentsChooseUs: string[];
  popularCourses: string[];
  localTestimonial: {
    name: string;
    locality: string;
    course: string;
    feedback: string;
  };
  localFaqs: Array<{ q: string; a: string }>;
  metaTitle: string;
  metaDescription: string;
}

export const GURUGRAM_LOCATIONS: LocationInfo[] = [
  {
    slug: "palam-vihar",
    name: "Palam Vihar, Gurugram",
    subTitle: "Top-Rated Computer & IT Training Center Near Palam Vihar",
    distanceFromCampus: "1.8 km to 2.8 km",
    approxTravelTime: "5 to 8 minutes",
    pincode: "122017",
    nearbyLandmarks: [
      "Palam Vyapar Kendra (PVK)",
      "Ansal Plaza Palam Vihar",
      "Columbia Asia / Manipal Hospital",
      "Chiranjiv Bharati School",
      "Pocket C & Pocket F Markets",
    ],
    sectorsCovered: [
      "Palam Vihar Blocks A to J",
      "Pocket C",
      "Pocket F",
      "Palam Vihar Extension",
      "New Palam Vihar Phase 1 & 2",
    ],
    connectivityNotes:
      "Direct smooth access via Bajghera Road and Krishna Chowk. Frequent shared autos, e-rickshaws, and 2-wheeler commute take under 7 minutes to reach our DD Complex campus at Bajghera Chowk.",
    bestTransportMode: "Direct E-rickshaw / Auto from Vyapar Kendra or personal 2-wheeler via Main Bajghera Road.",
    whyStudentsChooseUs: [
      "Closest dedicated practical computer lab to Palam Vihar residents",
      "Dedicated 1:1 computer workstation for every student (no sharing)",
      "Flexible morning, afternoon, and evening batches designed around school and college timetables",
      "Experienced instructors with live software project guidance",
      "Online verifiable certificate recognized across Gurugram & Delhi NCR businesses",
    ],
    popularCourses: [
      "ADCA - 1-Year Advanced Computer Diploma",
      "DCA - Diploma in Computer Applications",
      "Tally Prime with GST & Accounting",
      "Full Stack Web Development",
      "Advanced Excel & Business Dashboards",
    ],
    localTestimonial: {
      name: "Rohit Verma",
      locality: "Palam Vihar Pocket C",
      course: "ADCA (1-Year Diploma)",
      feedback:
        "Being in Palam Vihar, finding an authentic computer lab where everyone gets their own PC was my main priority. Vivexa is just 6 minutes away and the hands-on lab training helped me clear my corporate interview.",
    },
    localFaqs: [
      {
        q: "How far is Vivexa Institute of Technology from Palam Vihar?",
        a: "Our campus is approximately 2 km from Palam Vihar (around 5 to 8 minutes by e-rickshaw or two-wheeler via Bajghera Road).",
      },
      {
        q: "Are there evening batches available for college students coming from Palam Vihar?",
        a: "Yes, we run afternoon and evening batches between 3:00 PM and 6:00 PM, as well as Saturday-Sunday weekend batches.",
      },
      {
        q: "Which courses are most popular among Palam Vihar students?",
        a: "Students from Palam Vihar frequently enroll in ADCA, DCA, Tally Prime with GST, and Full Stack Web Development.",
      },
    ],
    metaTitle: "Best Computer Institute Near Palam Vihar Gurugram | DCA, Tally, Coding | VIT",
    metaDescription:
      "Looking for a computer institute in or near Palam Vihar, Gurugram? Vivexa Institute of Technology offers practical DCA, ADCA, Tally Prime GST, Web Dev & Excel training.",
  },
  {
    slug: "bajghera-chowk",
    name: "Bajghera & Bajghera Chowk, Gurugram",
    subTitle: "Premier Computer Training Center Located Right at Bajghera Chowk",
    distanceFromCampus: "Under 500 meters",
    approxTravelTime: "2 to 4 minutes (walking / e-rickshaw)",
    pincode: "122017",
    nearbyLandmarks: [
      "Bajghera Chowk Flyover",
      "Bajghera Railway Crossing / Underpass",
      "Dwarka Expressway Bajghera Junction",
      "Ashok Vihar Phase 3 Ext. Main Road",
    ],
    sectorsCovered: [
      "Bajghera Village",
      "Bajghera Chowk",
      "New Palam Vihar Phase 1, 2, 3",
      "Sector 110 & 110A border",
      "Ashok Vihar Phase 3 Extension",
    ],
    connectivityNotes:
      "Our center at DD Complex is right at Bajghera Chowk, Palam Vihar Phase 1. Immediate access from Dwarka Expressway exit and the Bajghera underpass.",
    bestTransportMode: "Walking, cycling, or 1-minute e-rickshaw ride from Bajghera Chowk.",
    whyStudentsChooseUs: [
      "Most accessible computer lab for Bajghera and New Palam Vihar families",
      "Air-conditioned labs with high-speed fiber internet and power backup",
      "Affordable fee structure with interest-free monthly installment choices",
      "Special focus on non-English background students with bilingual Hindi/English guidance",
      "Job-oriented training in Tally GST, typing, and office software",
    ],
    popularCourses: [
      "Basic Computer Skills & Digital Literacy",
      "DCA - Diploma in Computer Applications",
      "Tally Prime with GST",
      "ADCA Diploma",
      "Graphic Design & Photoshop",
    ],
    localTestimonial: {
      name: "Sonia Yadav",
      locality: "Bajghera Chowk",
      course: "Tally Prime with GST",
      feedback:
        "The institute is right next to Bajghera Chowk. The teachers explained accounting and GST concepts from zero with real company invoices. I now manage accounting for a retail firm in Gurugram.",
    },
    localFaqs: [
      {
        q: "Where is VIT located relative to Bajghera Chowk?",
        a: "We are situated at Plot No. E1-7, 1st Floor, DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurgaon, Haryana 122017.",
      },
      {
        q: "Can school students from Bajghera join basic computer classes?",
        a: "Yes! Students from 6th standard onwards join our basic computer, touch typing, and coding classes.",
      },
    ],
    metaTitle: "Computer Institute Near Bajghera Chowk Gurugram | VIT",
    metaDescription:
      "Top computer center near Bajghera Chowk, Gurugram. Learn DCA, ADCA, Tally Prime GST, Typing, and Web Development at Vivexa Institute of Technology.",
  },
  {
    slug: "sector-23-gurugram",
    name: "Sector 23 & 23A, Gurugram",
    subTitle: "Advanced IT & Computer Education Hub for Sector 23 Residents",
    distanceFromCampus: "2.5 km to 3.5 km",
    approxTravelTime: "8 to 10 minutes",
    pincode: "122017",
    nearbyLandmarks: [
      "Sector 23 Central Market",
      "Swiss Cottage School",
      "Tau Devi Lal Botanical Park",
      "Sector 23A Community Center",
      "Palam Vihar - Sector 23 Connecting Road",
    ],
    sectorsCovered: [
      "Sector 23",
      "Sector 23A",
      "Carterpuri Village (Sector 23A border)",
      "Sector 22 border",
    ],
    connectivityNotes:
      "Straight driving route connecting Sector 23 market through Palam Vihar or via Old Delhi Road / Bajghera link. Shared autos run continuously.",
    bestTransportMode: "Direct auto or two-wheeler via Sector 23 - Palam Vihar Road (approx. 8 minutes).",
    whyStudentsChooseUs: [
      "High-end computing workstations with updated software suites",
      "Comprehensive syllabus covering modern data tools, coding, and finance",
      "Individual project portfolios built during training",
      "Flexible batch slots that do not clash with university or school routines",
    ],
    popularCourses: [
      "Full Stack Web Development (MERN)",
      "Data Analytics with Python & SQL",
      "Advanced Excel & Dashboards",
      "ADCA 1-Year Diploma",
      "Digital Marketing & SEO",
    ],
    localTestimonial: {
      name: "Karan Singhal",
      locality: "Sector 23, Gurugram",
      course: "Data Analytics & Python",
      feedback:
        "I live in Sector 23 and commuted daily to VIT. The practical projects in Python and SQL gave me real confidence, and the faculty was always available to answer doubts outside lecture hours.",
    },
    localFaqs: [
      {
        q: "How to reach Vivexa Institute of Technology from Sector 23 Gurugram?",
        a: "Take the Sector 23 main road toward Palam Vihar / Bajghera Chowk. Our campus at DD Complex, Bajghera Chowk is only 8 to 10 minutes away.",
      },
      {
        q: "Do you have weekend classes for Sector 23 working executives?",
        a: "Yes, our Saturday-Sunday batches in Advanced Excel, Python, and Web Development are ideal for working professionals.",
      },
    ],
    metaTitle: "Computer Institute in Sector 23 Gurugram | IT Training & DCA | VIT",
    metaDescription:
      "Join premier computer classes near Sector 23 & 23A Gurugram at Vivexa Institute of Technology. DCA, ADCA, Tally GST, Python, Web Development, and Excel.",
  },
  {
    slug: "dwarka-expressway",
    name: "Dwarka Expressway (Sectors 101, 102, 105, 110), Gurugram",
    subTitle: "Leading Technology Training Center on the Dwarka Expressway Corridor",
    distanceFromCampus: "1.5 km to 4.0 km",
    approxTravelTime: "6 to 12 minutes",
    pincode: "122006 / 122017",
    nearbyLandmarks: [
      "Dwarka Expressway Bajghera Interchange",
      "Sector 110 & 110A Residential Societies",
      "Sector 102 & 105 High-Rise Condominiums",
      "Delhi - Gurugram Border via Dwarka Expressway",
      "New Palam Vihar Junction",
    ],
    sectorsCovered: [
      "Sector 101",
      "Sector 102",
      "Sector 105",
      "Sector 110",
      "Sector 110A",
      "New Palam Vihar",
      "Dwarka Sector 21/22 Border commuters",
    ],
    connectivityNotes:
      "Seamless signal-free access via Dwarka Expressway to Bajghera exit. Rapid transit connects residents of high-rise societies in Sectors 102, 105, and 110 to our campus in under 10 minutes.",
    bestTransportMode: "Personal 2/4-wheeler via Dwarka Expressway Bajghera exit, or direct e-rickshaw from New Palam Vihar.",
    whyStudentsChooseUs: [
      "Convenient tech institute for newly occupied residential societies along Dwarka Expressway",
      "Curriculum aligned with Gurgaon tech enterprise standards",
      "Safe, secure, CCTV-monitored facility with convenient parking",
      "Comprehensive certifications with instant online employer verification",
    ],
    popularCourses: [
      "Full Stack Web Development",
      "Artificial Intelligence & AI Tools",
      "Data Analytics with Python",
      "Graphic Design & UI/UX",
      "ADCA & Tally Prime GST",
    ],
    localTestimonial: {
      name: "Megha Juneja",
      locality: "Dwarka Expressway Sector 102",
      course: "Full Stack Web Development",
      feedback:
        "Living on Dwarka Expressway, I needed a modern tech institute nearby without having to travel across the city. Vivexa provided top-class coding instruction, React mentorship, and live Git deployment guidance.",
    },
    localFaqs: [
      {
        q: "Is there easy parking for students driving from Dwarka Expressway?",
        a: "Yes, ample parking space is available near DD Complex at Bajghera Chowk for both two-wheelers and four-wheelers.",
      },
      {
        q: "Can students from Delhi Dwarka Sector 21 attend classes here?",
        a: "Yes, via the Dwarka Expressway Bajghera junction, our campus is only 12 to 15 minutes drive from Dwarka Sector 21 metro station.",
      },
    ],
    metaTitle: "Computer Institute on Dwarka Expressway Gurugram | IT Training | VIT",
    metaDescription:
      "Premier computer institute for Dwarka Expressway (Sectors 101, 102, 105, 110) Gurugram. Learn Coding, AI Tools, Web Development, DCA, and Tally Prime at VIT.",
  },
  {
    slug: "sector-22-gurugram",
    name: "Sector 22 & 22B, Gurugram",
    subTitle: "Professional IT & Computer Skills Institute Near Sector 22 Gurugram",
    distanceFromCampus: "3.0 km to 4.0 km",
    approxTravelTime: "10 to 12 minutes",
    pincode: "122015",
    nearbyLandmarks: [
      "Sector 22 Market & Huda Market",
      "Rotary Public School",
      "Old Delhi Gurgaon Road",
      "Udyog Vihar Phase 1 & 2 Border",
      "Maruti Udyog Plant",
    ],
    sectorsCovered: [
      "Sector 22A",
      "Sector 22B",
      "Mullahera Village",
      "Dundahera Border",
      "Old Delhi Road Corridor",
    ],
    connectivityNotes:
      "Smooth connectivity along Old Delhi Gurgaon Road and through Sector 23 / Palam Vihar. Frequent direct auto services connect Sector 22 market directly toward Bajghera Road.",
    bestTransportMode: "Direct auto or bus along Old Delhi Road, or personal 2-wheeler (approx. 10 minutes).",
    whyStudentsChooseUs: [
      "Hands-on practical training that prepares students for jobs in neighboring Udyog Vihar companies",
      "Affordable fees compared to expensive Cyber City commercial training vendors",
      "Personalized mentorship with limited students per batch",
      "Focus on real office software, Tally GST billing, and web technologies",
    ],
    popularCourses: [
      "Tally Prime with GST & E-Invoicing",
      "Advanced Excel & MIS Reporting",
      "DCA & ADCA Diplomas",
      "Web Development",
      "Basic Computer & Typing",
    ],
    localTestimonial: {
      name: "Amit Chauhan",
      locality: "Sector 22B, Gurugram",
      course: "Advanced Excel & MIS",
      feedback:
        "The Advanced Excel course taught me XLOOKUP, Pivot tables, and Power Query in a way that directly improved my office productivity in Udyog Vihar. Highly recommended for working executives.",
    },
    localFaqs: [
      {
        q: "How far is VIT from Sector 22 Gurugram?",
        a: "We are about 3.5 km away, a convenient 10-minute commute via Sector 23 or Old Delhi Road.",
      },
      {
        q: "Do you offer practical accounts training suitable for Udyog Vihar manufacturing firms?",
        a: "Yes, our Tally Prime GST course covers inventory tracking, purchase/sales vouchers, and GST tax filings used by manufacturing and trading companies in Gurugram.",
      },
    ],
    metaTitle: "Computer Institute Near Sector 22 Gurugram | Tally, Excel, DCA | VIT",
    metaDescription:
      "Best computer training institute near Sector 22 & 22B Gurugram at Vivexa Institute of Technology. Master Tally Prime GST, Advanced Excel, DCA, and Web Development.",
  },
  {
    slug: "sector-21-gurugram",
    name: "Sector 21, Gurugram",
    subTitle: "Quality Computer & Software Education for Sector 21 Residents",
    distanceFromCampus: "3.2 km to 4.2 km",
    approxTravelTime: "10 to 14 minutes",
    pincode: "122016",
    nearbyLandmarks: [
      "Sector 21 Huda Market",
      "Dundahera - Sector 21 Flyover",
      "Old Delhi Gurgaon Road",
      "Cyber City & DLF CyberHub Proximity",
    ],
    sectorsCovered: [
      "Sector 21",
      "Sector 21A",
      "Dundahera",
      "Udyog Vihar Phase 3 & 4",
    ],
    connectivityNotes:
      "Accessible via Old Delhi Road, Sector 22, and Palam Vihar connecting roads. Regular shared transit and cabs operate along this arterial corridor.",
    bestTransportMode: "Direct auto from Sector 21 market or 2-wheeler via Sector 23 / Palam Vihar route.",
    whyStudentsChooseUs: [
      "Curriculum designed for career advancement in IT, digital agencies, and corporates",
      "Individual guidance on coding, project deployment, and resume preparation",
      "Online certificate verification recognized by recruiters",
      "Comfortable learning environment with 100% individual workstation access",
    ],
    popularCourses: [
      "Full Stack Web Development",
      "Data Analytics & Python",
      "Digital Marketing & SEO",
      "Graphic Design",
      "Advanced Excel",
    ],
    localTestimonial: {
      name: "Pooja Mishra",
      locality: "Sector 21, Gurugram",
      course: "Graphic Design & UI/UX",
      feedback:
        "The design modules in Photoshop and Illustrator were thoroughly practical. The faculty helped me build a client portfolio on Behance that helped me secure my first design role.",
    },
    localFaqs: [
      {
        q: "Can college students from Sector 21 attend weekend batches?",
        a: "Yes, we provide weekend classes on Saturdays and Sundays tailored for students and working professionals.",
      },
    ],
    metaTitle: "Computer Institute Near Sector 21 Gurugram | IT & Coding Classes | VIT",
    metaDescription:
      "Premier computer education near Sector 21 Gurugram. Learn Web Development, Data Analytics, Graphic Design, DCA, and Tally GST at Vivexa Institute of Technology.",
  },
  {
    slug: "sheetla-mata-mandir-ashok-vihar",
    name: "Sheetla Mata Mandir & Ashok Vihar, Gurugram",
    subTitle: "Your Local Neighborhood Computer Institute in Ashok Vihar Phase 3 Ext.",
    distanceFromCampus: "On-site / Under 1 km",
    approxTravelTime: "1 to 5 minutes",
    pincode: "122006",
    nearbyLandmarks: [
      "Shri Mata Sheetla Devi Temple",
      "Ashok Vihar Phase 3 Extension Main Road",
      "DD Complex, Bajghera Chowk",
      "Sheetla Mata Road Market",
      "Krishna Chowk",
    ],
    sectorsCovered: [
      "Ashok Vihar Phase 1, Phase 2, Phase 3 & Phase 3 Extension",
      "Sheetla Colony",
      "Bhim Nagar",
      "Surat Nagar",
      "Krishna Chowk Area",
    ],
    connectivityNotes:
      "Our institute is situated at DD Complex, Bajghera Chowk, Palam Vihar Phase 1. Quick 5 to 7 minute direct commute from Sheetla Mata Mandir and Ashok Vihar via Main Road.",
    bestTransportMode: "Direct 5-minute e-rickshaw or auto from Sheetla Mata Mandir Road to Bajghera Chowk.",
    whyStudentsChooseUs: [
      "Close proximity with effortless public transit from Sheetla Mata Road",
      "Friendly, supportive faculty dedicated to student growth",
      "Modern computers, fiber internet, and air-conditioned classroom",
      "Free demo classes and affordable installment plans",
    ],
    popularCourses: [
      "Basic Computer Skills",
      "DCA & ADCA Diplomas",
      "Tally Prime with GST",
      "Typing in English & Hindi",
      "Web Development",
    ],
    localTestimonial: {
      name: "Deepak Saini",
      locality: "Ashok Vihar",
      course: "DCA (Diploma in Computer Applications)",
      feedback:
        "The institute is just minutes away at Bajghera Chowk. The teachers are polite, knowledgeable, and ensure every student gets individual computer practice.",
    },
    localFaqs: [
      {
        q: "Where is VIT located near Sheetla Mata Mandir & Ashok Vihar?",
        a: "We are located at Plot No. E1-7, 1st Floor, DD Complex, Bajghera Chowk, Palam Vihar Phase 1, Gurgaon, Haryana 122017.",
      },
      {
        q: "What are your opening hours for local walk-in inquiries?",
        a: "We are open Monday to Saturday from 9:00 AM to 6:00 PM for walk-ins, lab tours, and counseling.",
      },
    ],
    metaTitle: "Computer Institute in Ashok Vihar & Near Sheetla Mata Mandir Gurugram | VIT",
    metaDescription:
      "Top computer training center in Ashok Vihar Phase 3 Ext. near Sheetla Mata Mandir, Gurugram. Hands-on DCA, ADCA, Tally Prime GST, Typing, and Web Development.",
  },
  {
    slug: "sector-14-gurugram",
    name: "Sector 14, 13 & 12 (Old Delhi Road), Gurugram",
    subTitle: "Reputed Computer Institute for Sector 14, 13, 12 & Old Delhi Road",
    distanceFromCampus: "3.5 km to 4.5 km",
    approxTravelTime: "10 to 15 minutes",
    pincode: "122001",
    nearbyLandmarks: [
      "Sector 14 Main Commercial Market",
      "Government Girls College Sector 14",
      "Old Delhi Road Chowk",
      "Sector 12 / Sector 13 Bus Stand",
      "Atul Kataria Chowk",
    ],
    sectorsCovered: [
      "Sector 14",
      "Sector 13",
      "Sector 12",
      "Sector 12A",
      "Old Delhi Road Corridor",
    ],
    connectivityNotes:
      "Direct auto and bus route along Old Delhi Road connecting Atul Kataria Chowk, Sheetla Mata Road, and Bajghera Road. Continuous public transit availability.",
    bestTransportMode: "Direct auto from Sector 14 market or Atul Kataria Chowk to Ashok Vihar / Sheetla Mata Mandir road.",
    whyStudentsChooseUs: [
      "Popular destination for Government College Sector 14 students seeking computer diplomas",
      "Practical curriculum focused on real employability rather than outdated rote theory",
      "Dedicated computer terminal for every learner",
      "Verifiable certificates beneficial for college credit and job applications",
    ],
    popularCourses: [
      "Tally Prime with GST",
      "ADCA & DCA Diplomas",
      "Advanced Excel & Business Analytics",
      "Digital Marketing",
      "Web Development",
    ],
    localTestimonial: {
      name: "Kavita Yadav",
      locality: "Near Sector 14 College",
      course: "Tally Prime with GST & Advanced Excel",
      feedback:
        "As a B.Com student in Sector 14, I needed practical accounting knowledge. Vivexa helped me master both Tally Prime and Excel with real GST filing. The faculty is very patient.",
    },
    localFaqs: [
      {
        q: "Is VIT easily accessible from Government College Sector 14?",
        a: "Yes! Direct autos run from Sector 14 along Old Delhi Road / Sheetla Mata Road, taking about 12 minutes to reach our campus.",
      },
    ],
    metaTitle: "Computer Institute Near Sector 14 Gurugram | Old Delhi Road | VIT",
    metaDescription:
      "Best computer classes near Sector 14, 13, 12 Gurugram. DCA, ADCA, Tally Prime with GST, Advanced Excel, and Web Development at Vivexa Institute of Technology.",
  },
  {
    slug: "dundahera-mullahera",
    name: "Dundahera & Mullahera, Gurugram",
    subTitle: "Practical Computer & IT Training Near Dundahera, Mullahera & Udyog Vihar",
    distanceFromCampus: "3.8 km to 4.8 km",
    approxTravelTime: "12 to 15 minutes",
    pincode: "122016",
    nearbyLandmarks: [
      "Dundahera Flyover & Main Market",
      "Mullahera Village & Main Chowk",
      "Udyog Vihar Phase 4 & 5",
      "DLF Phase 3 / Cyber City Border",
      "Old Delhi Gurgaon Highway",
    ],
    sectorsCovered: [
      "Dundahera",
      "Mullahera",
      "Udyog Vihar Phase 1-5",
      "Surrounding industrial & corporate hubs",
    ],
    connectivityNotes:
      "Convenient link via Old Delhi Road through Sector 22/23 or Bajghera link road. Shared three-wheelers connect Dundahera to Ashok Vihar extension continuously.",
    bestTransportMode: "Shared auto from Dundahera / Mullahera via Old Delhi Road or personal two-wheeler.",
    whyStudentsChooseUs: [
      "Close proximity to Udyog Vihar industrial and corporate jobs",
      "Courses tailored to real commercial office requirements: GST, Billing, Excel, Web Dev",
      "Budget-friendly fee structure with transparent policies",
      "Free resume assistance and interview preparation",
    ],
    popularCourses: [
      "Tally Prime with GST",
      "Advanced Excel",
      "DCA (Diploma in Computer Applications)",
      "Full Stack Web Development",
      "Basic Computer Literacy",
    ],
    localTestimonial: {
      name: "Sunil Kumar",
      locality: "Dundahera, Gurugram",
      course: "Tally Prime with GST",
      feedback:
        "I work in Udyog Vihar and joined the evening batch for Tally GST. The practical voucher training gave me immediate promotion at work.",
    },
    localFaqs: [
      {
        q: "Do you offer evening batches for workers in Udyog Vihar / Dundahera?",
        a: "Yes, our evening batch (5:00 PM to 6:30 PM) is designed specifically for employees from Udyog Vihar and Dundahera.",
      },
    ],
    metaTitle: "Computer Institute in Dundahera & Mullahera Gurugram | VIT",
    metaDescription:
      "Join practical computer classes near Dundahera & Mullahera, Gurugram at Vivexa Institute of Technology. Tally Prime GST, Advanced Excel, DCA, and Web Development.",
  },
  {
    slug: "choma-krishna-chowk",
    name: "Choma, Krishna Chowk & Om Vihar, Gurugram",
    subTitle: "Premier Computer Training for Choma Village, Krishna Chowk & Om Vihar",
    distanceFromCampus: "1.0 km to 1.8 km",
    approxTravelTime: "4 to 6 minutes",
    pincode: "122017",
    nearbyLandmarks: [
      "Krishna Chowk Market",
      "Choma Village & Main Road",
      "Om Vihar Colony",
      "Carterpuri (Catarpuri) Border",
      "Palam Vihar Block C Boundary",
    ],
    sectorsCovered: [
      "Choma Village",
      "Krishna Chowk",
      "Om Vihar",
      "Carterpuri (Catarpuri)",
      "Palam Vihar Blocks C & D vicinity",
    ],
    connectivityNotes:
      "Under 5 minutes away via Krishna Chowk Road directly leading to Ashok Vihar Phase 3 Extension and Bajghera Road. E-rickshaws available at all hours.",
    bestTransportMode: "Direct 5-minute e-rickshaw or cycling from Krishna Chowk.",
    whyStudentsChooseUs: [
      "Right around the corner from Krishna Chowk and Choma",
      "Individual computer allocation with 100% lab time",
      "Patient, approachable teachers fluent in Hindi and English",
      "Recognized certificates for government and private employment",
    ],
    popularCourses: [
      "Basic Computer Course",
      "DCA & ADCA",
      "Tally Prime with GST",
      "English & Hindi Typing",
      "Web Development",
    ],
    localTestimonial: {
      name: "Monika Sharma",
      locality: "Krishna Chowk, Gurugram",
      course: "Basic Computer Skills & Typing",
      feedback:
        "The center is just 5 minutes from Krishna Chowk. The teachers guided me step-by-step from keyboard basics to Word and Excel. I now handle billing with total confidence.",
    },
    localFaqs: [
      {
        q: "How to reach Vivexa Institute from Krishna Chowk?",
        a: "Take the direct main road from Krishna Chowk toward Bajghera Chowk. DD Complex is just 1 km away.",
      },
    ],
    metaTitle: "Computer Institute Near Krishna Chowk, Choma & Om Vihar Gurugram | VIT",
    metaDescription:
      "Best computer training near Krishna Chowk, Choma, Carterpuri, and Om Vihar, Gurugram at Vivexa Institute of Technology. DCA, ADCA, Tally Prime, and Typing.",
  },
  {
    slug: "sector-2-3-4-5-gurugram",
    name: "Sectors 2, 3, 4 & 5, Gurugram",
    subTitle: "Dedicated IT & Computer Training Center Serving Old Gurugram Sectors 2, 3, 4, 5",
    distanceFromCampus: "2.8 km to 4.5 km",
    approxTravelTime: "8 to 12 minutes",
    pincode: "122001",
    nearbyLandmarks: [
      "Sector 4 Commercial Market",
      "Sector 5 HUDA Ground & Market",
      "Sector 3 & Railway Station Area",
      "Laxman Vihar & Sheetla Mata Mandir Route",
      "Sector 2 Old Railway Road",
    ],
    sectorsCovered: [
      "Sector 2",
      "Sector 3",
      "Sector 4",
      "Sector 5",
      "Laxman Vihar",
      "Surat Nagar",
    ],
    connectivityNotes:
      "Quick access via Old Railway Road or Sheetla Mata Road straight into Ashok Vihar Phase 3 Extension. Direct shared autos run from Sector 4/5 markets continuously.",
    bestTransportMode: "Direct shared auto or 2-wheeler via Sheetla Mata Mandir Road (approx. 8-10 minutes).",
    whyStudentsChooseUs: [
      "Close proximity with effortless auto connectivity from Sectors 4 and 5",
      "Comprehensive job-oriented training: Accounting, Data, Coding, Office IT",
      "Individual student workstations and practical lab practice",
      "Verifiable credentials and resume building workshops",
    ],
    popularCourses: [
      "Tally Prime with GST",
      "ADCA & DCA Diplomas",
      "Advanced Excel",
      "Full Stack Web Development",
      "Data Analytics",
    ],
    localTestimonial: {
      name: "Vikas Raghav",
      locality: "Sector 4, Gurugram",
      course: "ADCA (Advanced Diploma)",
      feedback:
        "Coming from Sector 4, Vivexa was easily reachable via Sheetla Mata Road. The 1-year ADCA covered MS Office, Tally GST, Photoshop, and web basics thoroughly.",
    },
    localFaqs: [
      {
        q: "How far is VIT from Sector 4 and Sector 5 Gurugram?",
        a: "We are approximately 3 km away, about 8 to 10 minutes drive via Sheetla Mata Road.",
      },
      {
        q: "Are there batches suitable for students studying near Old Gurugram Railway Road?",
        a: "Yes, we run morning batches starting at 9:00 AM and afternoon batches from 2:00 PM onwards.",
      },
    ],
    metaTitle: "Computer Institute Near Sector 2, 3, 4, 5 Gurugram | VIT",
    metaDescription:
      "Top computer training institute for Sectors 2, 3, 4, and 5 Gurugram. Learn DCA, ADCA, Tally Prime GST, Advanced Excel, and Web Development at VIT.",
  },
];
