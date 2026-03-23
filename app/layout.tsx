import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RTK Agent Portal",
  description: "AI-assisted Right-to-Know intake, routing, and redaction workspace."
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
