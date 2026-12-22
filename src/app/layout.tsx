import type { Metadata } from "next";
import { Mukta, Rozha_One } from "next/font/google";
import "./globals.css";

const rozhaOne = Rozha_One({
  variable: "--font-rozha-one",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const mukta = Mukta({
  variable: "--font-mukta",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: {
    default: "Vbala — Handcrafted Cow Dung Products from India",
    template: "%s | Vbala",
  },
  description:
    "Vbala crafts traditional Indian cow dung diyas, havan cups, dhoop, planters, natural manure, and handmade decor.",
  applicationName: "Vbala",
  openGraph: {
    title: "Vbala — Handcrafted Cow Dung Products from India",
    description:
      "Traditional Indian cow dung diyas, havan cups, dhoop, planters, natural manure, and handmade decor.",
    siteName: "Vbala",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${rozhaOne.variable} ${mukta.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-cream text-ink font-sans">
        {children}
      </body>
    </html>
  );
}
