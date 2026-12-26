import type { Metadata } from "next";
import "./globals.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { AIAssistantProvider, AIAssistantBubble } from "./components/AIAssistant";
import { AccountProvider } from "./components/Account/AccountProvider";
import WebMcpTools from './components/WebMcpTools';
import JsonLd from "./components/JsonLd";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://theeichmanntrial.org";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The Eichmann Trial | Voices of Testimony",
    template: "%s | The Eichmann Trial",
  },
  description: "In 1961, the Holocaust was placed at the center of a courtroom. Not through documents. Through voices. Explore the testimonies that transformed how we remember.",
  keywords: ["Eichmann Trial", "Holocaust", "Testimony", "Witnesses", "Jerusalem 1961", "Holocaust Remembrance", "Adolf Eichmann", "Holocaust Education", "Trial Archives"],
  authors: [{ name: "The Eichmann Trial Archive" }],
  creator: "Alon Carmel",
  openGraph: {
    title: "The Eichmann Trial | Voices of Testimony",
    description: "The trial that transformed how the Holocaust is remembered. Explore the voices of 110 witnesses.",
    type: "website",
    locale: "en_US",
    siteName: "The Eichmann Trial",
    images: [
      {
        url: `${siteUrl}/images/socialcover.jpg`,
        width: 1200,
        height: 630,
        alt: "The Eichmann Trial - In 1961, the Holocaust was placed at the center of a courtroom",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Eichmann Trial | Voices of Testimony",
    description: "The trial that transformed how the Holocaust is remembered.",
    images: [`${siteUrl}/images/socialcover.jpg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};


const siteLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "The Eichmann Trial",
      description: "The digital archive of the 1961 trial of Adolf Eichmann in Jerusalem: every session in English and Hebrew, 110 witness testimonies, and what they named.",
      inLanguage: ["en", "he"],
      publisher: { "@id": `${siteUrl}/#org` },
      keywords: "Eichmann trial, Holocaust testimony, court transcript, witnesses, Jerusalem 1961",
      sameAs: ["https://en.wikipedia.org/wiki/Eichmann_trial", "https://he.wikipedia.org/wiki/משפט_אייכמן"],
      potentialAction: { "@type": "SearchAction", target: `${siteUrl}/search?q={query}`, "query-input": "required name=query" },
    },
    {
      "@type": "Dataset",
      "@id": `${siteUrl}/#record`,
      name: "The trial of Adolf Eichmann: the complete court record",
      alternateName: "משפט אייכמן",
      description: "All 121 sessions of the trial of Adolf Eichmann before the District Court of Jerusalem (1961), in English and in the Hebrew protocol; the testimony of 110 witnesses aligned line by line; and the people, places, organisations, documents and events named in testimony, each tied to the line it comes from.",
      url: siteUrl,
      isAccessibleForFree: true,
      license: `${siteUrl}/developers#sources`,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      inLanguage: ["en", "he"],
      temporalCoverage: "1961-04-11/1961-12-15",
      spatialCoverage: { "@type": "Place", name: "Jerusalem" },
      about: [{ "@type": "Event", name: "Trial of Adolf Eichmann", startDate: "1961-04-11", endDate: "1961-12-15", location: { "@type": "Place", name: "Beit Ha'am, Jerusalem" }, sameAs: ["https://en.wikipedia.org/wiki/Eichmann_trial", "https://he.wikipedia.org/wiki/משפט_אייכמן"] }, { "@type": "Thing", name: "The Holocaust", sameAs: "https://en.wikipedia.org/wiki/The_Holocaust" }],
      isBasedOn: ["The Nizkor Project transcript of the trial", "Israel State Archives, published Hebrew protocol of the trial"],
      creator: { "@id": `${siteUrl}/#creator` },
      publisher: { "@id": `${siteUrl}/#org` },
      distribution: [
        { "@type": "DataDownload", encodingFormat: "text/plain", contentUrl: `${siteUrl}/llms.txt` },
        { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${siteUrl}/openapi.json` },
      ],
    },
    {
      "@type": "Person",
      "@id": `${siteUrl}/#creator`,
      name: "Alon Carmel",
      url: `${siteUrl}/about`,
      description: "Builder of this archive; grandson of Israel Carmel, a witness at the Eichmann trial.",
      worksFor: { "@id": `${siteUrl}/#org` },
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#org`,
      name: "Holocaust IO",
      description: "A volunteer-driven technology organisation preserving Holocaust history.",
      url: "https://holocaustio.org",
      logo: `${siteUrl}/holocaust-io-logo.png`,
      sameAs: ["https://holocaustio.org", "https://github.com/holocaustio"],
      contactPoint: { "@type": "ContactPoint", contactType: "corrections and questions", url: `${siteUrl}/contact`, availableLanguage: ["English", "Hebrew"] },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt" />
        <JsonLd data={siteLd} />
      </head>
      <body className="antialiased bg-stone-950 text-stone-100">
        <AccountProvider>
          <AIAssistantProvider>
            <Header />
            {children}
            <Footer />
            <AIAssistantBubble />
            <WebMcpTools />
          </AIAssistantProvider>
        </AccountProvider>
      </body>
    </html>
  );
}
