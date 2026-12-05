import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { getRepoUrl, SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  const repo = getRepoUrl();
  return (
    <footer className="mt-20 border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <LogoMark className="size-6" />
            {SITE_NAME}
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">
            Free, open-source file tools that run in your browser. No account, no ads, no tracking.
          </p>
        </div>
        <nav aria-label="Product" className="flex flex-col gap-2 text-sm">
          <p className="font-medium">Product</p>
          <Link className="text-muted-foreground hover:text-foreground" href="/tools">All tools</Link>
          <Link className="text-muted-foreground hover:text-foreground" href="/settings">Settings</Link>
          <Link className="text-muted-foreground hover:text-foreground" href="/faq">FAQ</Link>
        </nav>
        <nav aria-label="Project" className="flex flex-col gap-2 text-sm">
          <p className="font-medium">Project</p>
          <Link className="text-muted-foreground hover:text-foreground" href="/contribute">Contribute</Link>
          <Link className="text-muted-foreground hover:text-foreground" href="/privacy">Privacy</Link>
          <Link className="text-muted-foreground hover:text-foreground" href="/terms">Terms</Link>
          {repo && (
            <a className="text-muted-foreground hover:text-foreground" href={repo} rel="noopener noreferrer">
              Source code
            </a>
          )}
        </nav>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        MIT licensed · Your files never leave your device
      </div>
    </footer>
  );
}
