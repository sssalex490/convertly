import Link from "next/link";
import { ArrowRight, CloudOff, Code2, EyeOff, Gift, WifiOff } from "lucide-react";
import { FaqList } from "@/components/faq-list";
import { ToolCard } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import { FAQ } from "@/lib/faq";
import { jsonLd } from "@/lib/json-ld";
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { TOOLS } from "@/lib/tools/meta";

const PILLARS = [
  {
    icon: CloudOff,
    title: "Files stay on your device",
    text: "Everything runs in your browser. Nothing is uploaded, so there is nothing to leak.",
  },
  {
    icon: Gift,
    title: "Free, really",
    text: "No account, subscription, paywall, watermark or ads. Every tool, every time.",
  },
  {
    icon: EyeOff,
    title: "No tracking",
    text: "No analytics or cookies by default. We can’t see what you convert.",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    text: "Install it like an app. Tools you’ve used keep working without a connection.",
  },
  {
    icon: Code2,
    title: "Open source",
    text: "MIT licensed and auditable. Read the code, run it yourself, or send a pull request.",
  },
];

export default function HomePage() {
  const featured = TOOLS.filter((t) =>
    ["image-converter", "image-compressor", "image-resizer", "pdf-merge", "pdf-split", "pdf-to-image", "image-to-pdf"].includes(t.slug),
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: SITE_NAME,
            url: getSiteUrl(),
            description: SITE_DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          }),
        }}
      />

      <section className="mx-auto max-w-6xl px-4 pb-10 pt-14 text-center sm:px-6 sm:pt-24">
        <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1.5 text-xs font-medium text-primary">
          <span className="size-1.5 rounded-full bg-primary" /> Open source · No account · No uploads
        </p>
        <h1 className="mx-auto max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
          Convert and compress files.{" "}
          <span className="text-muted-foreground">Privately.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-base text-muted-foreground sm:text-lg">
          Images and PDFs, converted right in your browser. Your files never leave your device — and it’s free,
          forever.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/tools">
              Browse tools <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/tools/image-converter">Convert an image</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="popular" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-5 flex items-end justify-between">
          <h2 id="popular" className="text-2xl font-semibold tracking-tight">
            Popular tools
          </h2>
          <Link href="/tools" className="text-sm font-medium text-primary hover:underline">
            See all
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <section aria-labelledby="why" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 id="why" className="mb-6 text-2xl font-semibold tracking-tight">
          Built around your privacy
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl border bg-card p-5">
              <Icon aria-hidden className="mb-3 size-5 text-primary" />
              <h3 className="font-medium tracking-tight">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h2 id="how" className="mb-6 text-2xl font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {["Add your files by dropping, picking or pasting them.", "Choose a few options and press the button.", "Download one file, or everything as a ZIP."].map(
            (step, i) => (
              <li key={step} className="flex gap-4 rounded-2xl border bg-card p-5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <p className="text-sm leading-6">{step}</p>
              </li>
            ),
          )}
        </ol>
      </section>

      <section aria-labelledby="faq" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h2 id="faq" className="mb-6 text-2xl font-semibold tracking-tight">
          Questions
        </h2>
        <FaqList items={FAQ.slice(0, 4)} />
        <p className="mt-4 text-center text-sm">
          <Link href="/faq" className="font-medium text-primary hover:underline">
            Read the full FAQ
          </Link>
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="rounded-3xl bg-card p-8 text-center ring-1 ring-border sm:p-12">
          <h2 className="text-2xl font-semibold tracking-tight">Made in the open</h2>
          <p className="mx-auto mt-2 max-w-lg text-muted-foreground">
            Convertly is MIT licensed. Add a tool, fix a bug or improve the docs.
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link href="/contribute">How to contribute</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
