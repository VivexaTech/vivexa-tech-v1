import type { Metadata } from "next";
import { Manrope, Outfit } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider as VivexaAuthProvider } from "@/contexts/auth-context";
import { AuthProvider as VitAuthProvider } from "@/context/vit/AuthContext";
import { ToastProvider as VitToastProvider } from "@/context/vit/ToastContext";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Vivexa Unified Admin",
    template: "%s · Vivexa Admin",
  },
  description:
    "Unified Administration Dashboard for Vivexa Institute of Technology & Vivexa Tech",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${manrope.variable} ${outfit.variable} font-sans antialiased`}
      >
        <VivexaAuthProvider>
          <VitAuthProvider>
            <VitToastProvider>
              {children}
              <Toaster
                position="top-right"
                richColors
                closeButton
                toastOptions={{
                  className: "rounded-xl border border-border shadow-lift",
                }}
              />
            </VitToastProvider>
          </VitAuthProvider>
        </VivexaAuthProvider>
      </body>
    </html>
  );
}
