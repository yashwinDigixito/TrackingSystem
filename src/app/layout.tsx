import type { Metadata } from "next";
import ThemeRegistry from "./ThemeRegistry";
import Navigation from "@/components/Navigation";

export const metadata: Metadata = {
  title: "Lead Management System",
  description: "Automated Lead Management & Email Tracking System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeRegistry>
          <Navigation>
            {children}
          </Navigation>
        </ThemeRegistry>
      </body>
    </html>
  );
}
