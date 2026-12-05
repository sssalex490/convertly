export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ: FaqItem[] = [
  {
    q: "Is Convertly really free?",
    a: "Yes. Every tool is free with no account, no subscription, no paywall, no watermarks and no ads. The project is open source under the MIT license.",
  },
  {
    q: "Are my files uploaded to a server?",
    a: "No. Files are converted and compressed by code running in your browser, on your device. The site’s security policy even blocks the page from connecting to other servers, so a file has nowhere to be sent. You can check this yourself in your browser’s network tab.",
  },
  {
    q: "Does it work offline?",
    a: "Yes, once you’ve visited the site. Convertly is a Progressive Web App: the app shell and the code of the tools you have used are cached by a service worker. Your own files are never cached. Tools you haven’t used yet need one online visit first.",
  },
  {
    q: "Can I install it as an app?",
    a: "Yes. Use “Install app” or “Add to Home Screen” in your browser menu. On iPhone and iPad use Share → Add to Home Screen.",
  },
  {
    q: "Which conversions are supported?",
    a: "Images: PNG, JPG, WebP and AVIF conversion, compression and resizing. PDF: merge, split, PDF to image and image to PDF. Documents: text to PDF and PDF to text. See the Tools page for details and limitations.",
  },
  {
    q: "Can it convert Word, Excel or PowerPoint files?",
    a: "No. Reliable conversion of Office formats isn’t possible with browser-only tools, and Convertly doesn’t claim otherwise. HEIC, RAW, SVG, OCR and video/audio conversion are also not supported.",
  },
  {
    q: "Is there a file size limit?",
    a: "Limits depend on your device’s memory. Convertly allows up to 100 MB per image, 200 MB per PDF and 50 files per batch. Phones may struggle with very large files.",
  },
  {
    q: "Do you collect analytics or cookies?",
    a: "No analytics, no ad trackers and no cookies. Your theme and default-quality preferences are saved in your browser’s local storage only. The hosting provider may keep standard server logs; see the Privacy page.",
  },
  {
    q: "Why does my converted image look different or lose metadata?",
    a: "Images are re-encoded, which removes metadata such as EXIF and GPS location. That protects your privacy. Lossy formats (JPG, WebP, AVIF) change pixels slightly; raise the quality for results closer to the original.",
  },
  {
    q: "How can I help?",
    a: "Report bugs, suggest tools, improve translations or send a pull request. The Contribute page explains how to run the project and what we look for.",
  },
];
