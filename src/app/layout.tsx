import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
});

export const metadata: Metadata = {
  title: 'Myntra Fit Studio | Smart Outfit Builder & Size-Confidence Storefront',
  description:
    'Mix-and-match outfits, get AI-inspired size confidence recommendations, and close the fashion fit feedback loop.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen bg-[#fafafa] font-sans text-[#282c3f] antialiased">
        {children}
      </body>
    </html>
  );
}