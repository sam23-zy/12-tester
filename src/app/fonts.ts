import localFont from "next/font/local";

/** Schibsted Grotesk: headlines and interface. A grotesk drawn for a news publisher. */
export const grotesk = localFont({
  src: "../../node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2",
  variable: "--font-grotesk",
  weight: "400 900",
  display: "swap",
});

/** Source Serif 4: article text and summaries, with optical sizes for small and large text. */
export const serif = localFont({
  src: [
    { path: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2", style: "normal" },
    { path: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-italic.woff2", style: "italic" },
  ],
  variable: "--font-serif",
  weight: "200 900",
  display: "swap",
});
