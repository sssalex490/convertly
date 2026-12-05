import type { Metadata } from "next";
import { PageHeader, Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Terms for using Convertly, a free and open-source file conversion tool.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader title="Terms of use" description="Plain-language terms for a free, open-source tool." />
      <Prose>
        <h2>Using Convertly</h2>
        <p>
          Convertly is free to use for personal and commercial purposes. You don’t need an account. By using
          the site you agree to these terms.
        </p>

        <h2>Your content</h2>
        <p>
          You keep all rights to your files. Convertly processes them locally and doesn’t receive, store or
          license them. You are responsible for having the right to convert the files you use, and for
          following the law when you do.
        </p>

        <h2>Acceptable use</h2>
        <p>
          Don’t use Convertly, or a copy of it, to infringe others’ rights, to process content you aren’t
          allowed to handle, or to attack or overload the hosting service.
        </p>

        <h2>No warranty</h2>
        <p>
          Convertly is provided “as is”, without warranty of any kind. Conversions can be lossy and results
          can differ between browsers and devices. Always keep a copy of your original files. To the fullest
          extent permitted by law, the authors are not liable for any loss or damage arising from use of the
          software or service.
        </p>

        <h2>Open-source license</h2>
        <p>
          The source code is released under the MIT License. Third-party libraries keep their own licenses,
          which are listed in the project’s dependency files.
        </p>

        <h2>Availability and changes</h2>
        <p>
          The hosted service may change or be unavailable at times. These terms may be updated; the current
          version is always the one published on this page.
        </p>
      </Prose>
    </div>
  );
}
