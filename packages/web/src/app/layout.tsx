import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "Карнаж — браузерная MMORPG",
  description: "Клон Carnage (БК-style браузерная MMORPG)",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
