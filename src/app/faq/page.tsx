import type { Metadata } from "next";
import { FaqList } from "@/components/faq-list";
import { PageHeader } from "@/components/prose";
import { FAQ } from "@/lib/faq";
import { jsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about Convertly: privacy, offline use, supported formats, limits and open source.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />
      <PageHeader title="Frequently asked questions" />
      <FaqList items={FAQ} />
    </div>
  );
}
