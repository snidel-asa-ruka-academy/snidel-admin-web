import type { Metadata } from "next";
import { Noto_Serif } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const notoSerif = Noto_Serif({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SNIDEL × ASA & RUKA — Cổng Quản Trị Nhân Sự",
  description: "Hệ thống quản trị đơn hàng, sản phẩm và nhân sự nội bộ SNIDEL × ASA & RUKA Store",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={notoSerif.variable}>
      <body className="min-h-screen bg-ivory text-charcoal antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
