import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scam SMS Shield",
  description:
    "Checks Bangla, English and Banglish SMS for fake bKash, Nagad, Rocket, bank, prize and OTP scams, and explains why.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
