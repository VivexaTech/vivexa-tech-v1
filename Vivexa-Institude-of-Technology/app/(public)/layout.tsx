import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import NoticeMarquee from "@/app/components/NoticeMarquee";
import FloatingEnquiry from "@/components/FloatingEnquiry";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col relative">
      <Header />
      <NoticeMarquee />
      <div className="flex-1">{children}</div>
      <FloatingEnquiry />
      <Footer />
    </div>
  );
}
