import Link from "next/link";
import { MapPin, Phone, Mail, GraduationCap, BookOpen, ExternalLink } from "lucide-react";
import { FaLinkedinIn, FaInstagram, FaXTwitter, FaGoogle } from "react-icons/fa6";
import { SITE } from "@/lib/siteConfig";

const QUICK_LINKS = [
  { name: "About Us", href: "/about" },
  { name: "All Courses", href: "/courses" },
  { name: "Admissions", href: "/admissions" },
  { name: "Locations Directory", href: "/locations" },
  { name: "Institute FAQs", href: "/faq" },
  { name: "Verify Certificate", href: "/verify" },
  { name: "Contact Us", href: "/contact" },
  { name: "Student Portal", href: "/portal/login" },
];

const POPULAR_COURSES = [
  { name: "DCA - Diploma in Computer Apps", href: "/courses/dca" },
  { name: "ADCA - 1-Year Advanced Diploma", href: "/courses/adca" },
  { name: "Tally Prime with GST & Accounting", href: "/courses/tally-prime-gst" },
  { name: "Full Stack Web Development", href: "/courses/web-development" },
  { name: "Advanced Excel & Dashboards", href: "/courses/advanced-excel" },
  { name: "Data Analytics with Python", href: "/courses/data-analytics" },
  { name: "Graphic Design & Multimedia", href: "/courses/graphic-design" },
  { name: "AI Tools for Professionals", href: "/courses/artificial-intelligence" },
];

const SOCIAL_LINKS = [
  {
    icon: FaGoogle,
    label: "Google Business Profile",
    url: SITE.googleBusinessProfile,
  },
  {
    icon: FaLinkedinIn,
    label: "LinkedIn",
    url: SITE.social.linkedin,
  },
  {
    icon: FaInstagram,
    label: "Instagram",
    url: SITE.social.instagram,
  },
  {
    icon: FaXTwitter,
    label: "Twitter",
    url: SITE.social.twitter,
  },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative bg-slate-900 text-slate-300 pt-20 pb-10 px-6 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
      <div className="absolute -top-24 right-0 w-80 h-80 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none" />

      <div className="container mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-16 relative z-10">
        {/* Column 1: Institute Brand & Student Portal */}
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" className="flex items-center gap-3 mb-6 group w-fit">
            <div className="text-2xl font-black tracking-tight text-white">
              Vivexa
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                {" "}
                Institute of Technology
              </span>
            </div>
          </Link>
          <p className="text-slate-400 max-w-md mb-6 leading-relaxed text-sm">
            Empowering students and professionals worldwide with practical computer education, software engineering, financial accounting, and modern AI skills.
          </p>

          <Link
            href="/portal/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 bg-white/5 text-white text-sm font-bold hover:bg-white/10 hover:border-cyan-400/40 transition-all mb-6"
          >
            <GraduationCap size={16} className="text-cyan-400" />
            Student Portal
          </Link>

          <div className="flex gap-3">
            {SOCIAL_LINKS.map((social, index) => {
              const Icon = social.icon;
              return (
                <a
                  key={index}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="w-10 h-10 rounded-full border border-white/15 bg-white/5 flex items-center justify-center text-slate-300 hover:bg-blue-600 hover:text-white hover:border-blue-600 hover:scale-110 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300"
                >
                  <Icon size={17} />
                </a>
              );
            })}
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <h4 className="font-bold mb-6 text-lg text-white">Quick Links</h4>
          <ul className="space-y-2.5 text-sm">
            {QUICK_LINKS.map((link) => (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className="inline-block text-slate-400 hover:text-cyan-300 hover:translate-x-1 transition-all duration-200 font-medium"
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Popular Courses */}
        <div>
          <h4 className="font-bold mb-6 text-lg text-white flex items-center gap-2">
            <BookOpen size={18} className="text-cyan-400" />
            Popular Courses
          </h4>
          <ul className="space-y-2.5 text-sm">
            {POPULAR_COURSES.map((course) => (
              <li key={course.name}>
                <Link
                  href={course.href}
                  className="inline-block text-slate-400 hover:text-cyan-300 hover:translate-x-1 transition-all duration-200 font-medium truncate max-w-full"
                >
                  {course.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Contact & Exact Campus NAP */}
        <div>
          <h4 className="font-bold mb-6 text-lg text-white">Campus & Contact</h4>
          <ul className="space-y-3.5 text-slate-400 font-medium text-sm">
            <li className="flex items-start gap-3 group">
              <MapPin
                size={20}
                className="text-cyan-400 shrink-0 mt-0.5 group-hover:scale-110 transition-transform"
              />
              <span>
                Plot No. E1-7, 1st Floor, DD Complex,
                <br /> Bajghera Chowk, Palam Vihar Phase 1,
                <br /> Gurgaon, Haryana 122017
              </span>
            </li>
            <li className="flex items-center gap-3 group">
              <Phone
                size={20}
                className="text-cyan-400 shrink-0 group-hover:scale-110 transition-transform"
              />
              <a
                href={`tel:${SITE.phoneTel}`}
                className="hover:text-cyan-300 transition-colors"
              >
                {SITE.phone}
              </a>
            </li>
            <li className="flex items-center gap-3 group">
              <Mail
                size={20}
                className="text-cyan-400 shrink-0 group-hover:scale-110 transition-transform"
              />
              <a
                href={`mailto:${SITE.email}`}
                className="hover:text-cyan-300 transition-colors"
              >
                {SITE.email}
              </a>
            </li>
            <li className="pt-1">
              <a
                href={SITE.googleBusinessProfile}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-cyan-400 font-bold hover:underline"
              >
                <ExternalLink size={13} />
                View on Google Business Profile
              </a>
            </li>
            <li className="text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Hours:</span> Mon - Sat: 9:00 AM - 6:00 PM
            </li>
          </ul>
        </div>
      </div>

      <div className="container mx-auto flex flex-col md:flex-row justify-between items-center gap-4 border-t border-white/10 pt-8 text-slate-500 text-sm relative z-10">
        <p className="text-center md:text-left">
          © {currentYear} {SITE.name}. All rights reserved.{" "}
          <br className="md:hidden" />
          Powered by{" "}
          <a
            href="https://www.vivexatech.in"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-cyan-400 hover:underline transition-colors"
          >
            Vivexa Tech
          </a>
        </p>
        <div className="flex gap-6 font-medium">
          <Link
            href="/privacy"
            className="hover:text-cyan-300 transition-colors"
          >
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-cyan-300 transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
