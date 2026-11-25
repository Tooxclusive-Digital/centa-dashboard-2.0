import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/shared/ui/toaster";
import { Suspense } from "react";
import { Metadata, Viewport } from "next";
import "leaflet/dist/leaflet.css";
import { NextAuthProvider } from "@/lib/provider/nextAuthProvider";
import ReactQueryProvider from "@/lib/provider/ReactQueryProvider";
import { WorkspaceProvider } from "@/shared/context/workspace";

// UI/body text. Variable font, so every weight 300–900 is available.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

// Display headings (`font-display`).
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Centa: From Input to Impact—Flawless HR Flow.",
  description: "Powering Payroll, Empowering People.",
};

// Lets the employee portal's tab bar sit clear of the phone's home indicator.
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${figtree.variable} ${bricolage.variable}`}>
      <body className="antialiased">
        <NextAuthProvider>
          <WorkspaceProvider>
            <ReactQueryProvider>
              <Suspense
                fallback={
                  <div className="flex justify-center items-center h-screen">
                    Loading...
                  </div>
                }
              >
                {children}
              </Suspense>
            </ReactQueryProvider>
          </WorkspaceProvider>
        </NextAuthProvider>
        {/* Outside the page, so toasts stay usable while a dialog is open. */}
        <div data-overlay-keep="">
          <Toaster />
        </div>
      </body>
    </html>
  );
}
