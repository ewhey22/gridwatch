import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GB Energy Dashboard",
  description: "Live GB grid carbon intensity, generation mix, and Octopus Agile pricing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
