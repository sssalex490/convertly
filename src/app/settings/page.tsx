import type { Metadata } from "next";
import { PageHeader } from "@/components/prose";
import { SettingsPanel } from "@/components/settings-panel";

export const metadata: Metadata = {
  title: "Settings",
  description: "Choose your theme, default quality, and manage data stored by Convertly on this device.",
  alternates: { canonical: "/settings" },
};

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <PageHeader title="Settings" description="Stored only in this browser. Never sent anywhere." />
      <SettingsPanel />
    </div>
  );
}
