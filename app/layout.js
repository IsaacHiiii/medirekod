import localFont from "next/font/local";
import "./globals.css";

const hyperlegible = localFont({
  src: [
    { path: "./fonts/atkinson-next-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/atkinson-next-700.ttf", weight: "700", style: "normal" },
    { path: "./fonts/atkinson-next-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-text",
  display: "swap",
});

const hyperMono = localFont({
  src: [
    { path: "./fonts/atkinson-mono-400.ttf", weight: "400", style: "normal" },
    { path: "./fonts/atkinson-mono-700.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: "MediRekod",
  description:
    "Your medical reports in one place, readable on one phone. This app doesn't give medical advice.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${hyperlegible.variable} ${hyperMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
