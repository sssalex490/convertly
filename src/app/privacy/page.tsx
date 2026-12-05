import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Convertly processes files on your device. No uploads, no accounts, no analytics.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader title="Privacy policy" description="The short version: your files never leave your device." />
      <Prose>
        <h2>Your files</h2>
        <p>
          Convertly converts and compresses files using JavaScript and WebAssembly that run in your browser.
          Files you add are read into your device’s memory, processed, and offered back to you as downloads.
          They are <strong>not uploaded to any server</strong>, and Convertly has no server-side file processing.
        </p>
        <p>
          The site’s Content Security Policy restricts the page to connecting only to its own origin, which
          technically prevents scripts on the page from sending your files elsewhere. You can verify this
          yourself: open your browser’s developer tools, watch the Network tab while converting a file, and
          see that no file data is transmitted.
        </p>

        <h2>What is stored on your device</h2>
        <ul>
          <li>
            <strong>Preferences</strong> (theme and default quality) in your browser’s local storage.
          </li>
          <li>
            <strong>App cache</strong>: a service worker caches the app’s own pages, scripts and icons so it
            works offline. It never caches your files or any conversion output.
          </li>
        </ul>
        <p>
          You can remove all of this at any time from the <Link href="/settings">Settings</Link> page, or by
          clearing site data in your browser.
        </p>

        <h2>What we collect</h2>
        <p>
          Nothing by default. Convertly has no accounts, no cookies, no advertising, and no analytics or
          tracking scripts. If you self-host a copy and add analytics yourself, that is your responsibility
          and should be disclosed to your users.
        </p>

        <h2>Hosting</h2>
        <p>
          The website is served by a hosting provider (for example Vercel). Like any web host, it may
          process standard technical data such as your IP address and request metadata in server logs to
          deliver and secure the site. That data is governed by the host’s own privacy policy, and it
          never includes your files.
        </p>

        <h2>Third parties</h2>
        <p>
          Convertly loads no third-party scripts, fonts, or trackers. It uses the system font stack and
          open-source libraries that are bundled into the site.
        </p>

        <h2>Children</h2>
        <p>Convertly doesn’t collect personal information from anyone, including children.</p>

        <h2>Changes and contact</h2>
        <p>
          Changes to this policy are tracked in the project’s version history. For privacy or security
          questions, see the project’s <Link href="/contribute">contribution guide</Link> and SECURITY file.
        </p>
      </Prose>
    </div>
  );
}
