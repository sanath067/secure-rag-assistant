import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Secure RAG Assistant",
  description: "Answers questions from documents, limited to what your role may read.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
