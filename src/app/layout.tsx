import type { Metadata } from "next";
import { Anton, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

// Everything but the headlines: a grotesk with character
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

// Headlines: heavy, condensed, uppercase
const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Liner Notes",
  description: "A radio host for your Spotify, voiced by ElevenLabs",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${anton.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-frame font-medium text-white">{children}</body>
    </html>
  );
}
