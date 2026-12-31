import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/shop/CartDrawer";
import Preloader from "@/components/layout/Preloader";
import SmoothScroll from "@/components/layout/SmoothScroll";
import ChunkErrorRecovery from "@/components/layout/ChunkErrorRecovery";

export const metadata: Metadata = {
  title: "AROUND",
  description: "Engineered playing cards for cardistry.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <ChunkErrorRecovery />
        <SmoothScroll>
          <Preloader>
            <Navbar />
            <main id="main-content">{children}</main>
            <Footer />
            <CartDrawer />
          </Preloader>
        </SmoothScroll>
      </body>
    </html>
  );
}
