import type { Metadata } from "next";
import StarterExperience from "@/components/StarterExperience";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mr. Bill",
  description: "The world of Mr. Bill, for hardcore Abletoneers.",
  icons: { icon: [{ url: "/assets/app-icon.webp", type: "image/webp" }] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body><StarterExperience>{children}</StarterExperience></body>
    </html>
  );
}