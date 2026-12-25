import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Workmate — Business Automation",
  description: "Practical business automations with a human-approved project proposal and agreement."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
