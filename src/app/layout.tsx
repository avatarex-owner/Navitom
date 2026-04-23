import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { APP_NAME } from "@/lib/constants";

const kharkivTone = localFont({
  src: "./fonts/KharkivTone-Regular.ttf",
  variable: "--font-kharkiv-tone",
  display: "swap"
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Кабинет врача и админ-панель для лаборатории хирургических шаблонов"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className={kharkivTone.variable}>{children}</body>
    </html>
  );
}
