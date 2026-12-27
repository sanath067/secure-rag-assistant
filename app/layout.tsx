import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font" });

const title = "Secure RAG Assistant";
const description = "Ask questions about college documents. You only get answers from files your role can read.";

export const metadata: Metadata = {
  metadataBase: new URL("https://secure-rag-assistant-zeta.vercel.app"),
  title,
  description,
  // Shown when the link is shared. The picture is app/opengraph-image.png.
  openGraph: { title, description, url: "/", siteName: title, type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
