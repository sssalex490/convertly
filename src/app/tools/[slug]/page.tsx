import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { FaqList } from "@/components/faq-list";
import { ToolCard } from "@/components/tool-card";
import { ToolIcon } from "@/components/tool-icon";
import { ToolWorkspace } from "@/components/tool-workspace";
import { jsonLd } from "@/lib/json-ld";
import { getSiteUrl, SITE_NAME } from "@/lib/site";
import { getTool, TOOLS, TOOL_SLUGS } from "@/lib/tools/meta";

export function generateStaticParams() {
  return TOOL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  const title = `${tool.name} — free & private`;
  return {
    title,
    description: tool.description,
    keywords: tool.keywords,
    alternates: { canonical: `/tools/${tool.slug}` },
    openGraph: { title: `${tool.name} · ${SITE_NAME}`, description: tool.description, url: `/tools/${tool.slug}` },
  };
}

export default async function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  const related = TOOLS.filter((t) => t.slug !== tool.slug && t.category === tool.category).slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd([
            {
              "@context": "https://schema.org",
              "@type": "WebApplication",
              name: tool.name,
              url: `${getSiteUrl()}/tools/${tool.slug}`,
              description: tool.description,
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: tool.faq.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]),
        }}
      />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/tools" className="hover:text-foreground">
              Tools
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-foreground">
            {tool.name}
          </li>
        </ol>
      </nav>

      <header className="mb-6 flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
          <ToolIcon name={tool.icon} className="size-6" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{tool.name}</h1>
          <p className="mt-1.5 text-muted-foreground sm:text-lg">{tool.tagline}</p>
        </div>
      </header>

      <ToolWorkspace meta={tool} />

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <section aria-labelledby="how">
          <h2 id="how" className="mb-3 text-lg font-semibold tracking-tight">
            How to use it
          </h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-[15px] leading-7">
            {tool.howTo.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="limits">
          <h2 id="limits" className="mb-3 flex items-center gap-2 text-lg font-semibold tracking-tight">
            <TriangleAlert aria-hidden className="size-4 text-muted-foreground" /> Good to know
          </h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-7">
            {tool.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="faq" className="mt-12 max-w-3xl">
        <h2 id="faq" className="mb-4 text-lg font-semibold tracking-tight">
          FAQ
        </h2>
        <FaqList items={tool.faq} />
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-12">
          <h2 id="related" className="mb-4 text-lg font-semibold tracking-tight">
            Related tools
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((t) => (
              <ToolCard key={t.slug} tool={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
