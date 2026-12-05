import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/prose";
import { getRepoUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contribute",
  description: "How to run Convertly locally, add a tool, and send a pull request.",
  alternates: { canonical: "/contribute" },
};

export default function ContributePage() {
  const repo = getRepoUrl();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader
        title="Contribute"
        description="Convertly is MIT licensed and built in the open. Contributions of every size are welcome."
      />
      <Prose>
        {repo && (
          <p>
            Source code: <a href={repo} rel="noopener noreferrer">{repo}</a>
          </p>
        )}

        <h2>Run it locally</h2>
        <pre>
          <code>{`git clone <your-fork-url> convertly
cd convertly
npm install
npm run dev     # http://localhost:3000`}</code>
        </pre>
        <p>Requires Node.js 22 or newer.</p>

        <h2>Checks before a pull request</h2>
        <pre>
          <code>{`npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e`}</code>
        </pre>

        <h2>Add a tool</h2>
        <ol>
          <li>
            Describe it in <code>src/lib/tools/meta.ts</code>: name, accepted types, options, honest
            limitations.
          </li>
          <li>
            Implement the processing as a pure, typed function under <code>src/lib/</code> and register a
            runner in <code>src/lib/tools/runners.ts</code>. Import heavy libraries dynamically.
          </li>
          <li>Add unit tests for the function and an end-to-end test for the flow.</li>
          <li>The tool page, directory entry and sitemap are generated automatically.</li>
        </ol>

        <h2>Ground rules</h2>
        <ul>
          <li>
            <strong>Privacy first.</strong> User files must never be uploaded. Don’t add analytics,
            third-party scripts or remote fonts.
          </li>
          <li>
            <strong>Be honest.</strong> Never claim a conversion works if it can’t. List limitations.
          </li>
          <li>Keep it accessible: keyboard operable, labelled controls, sufficient contrast.</li>
          <li>Keep it free: no paywalls, accounts or ads in core tools.</li>
        </ul>

        <h2>Reporting problems</h2>
        <p>
          Open an issue with your browser, device and steps to reproduce (don’t attach private files). For
          security issues, follow <code>SECURITY.md</code> and report privately.
        </p>
        <p>
          See also: <Link href="/privacy">Privacy policy</Link> · <Link href="/faq">FAQ</Link>
        </p>
      </Prose>
    </div>
  );
}
