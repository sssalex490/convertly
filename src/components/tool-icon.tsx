import {
  FileImage,
  FileText,
  Images,
  Merge,
  Minimize2,
  RefreshCw,
  Scaling,
  Split,
  Type,
  type LucideIcon,
} from "lucide-react";
import type { IconName } from "@/lib/tools/types";

const ICONS: Record<IconName, LucideIcon> = {
  refresh: RefreshCw,
  minimize: Minimize2,
  scaling: Scaling,
  merge: Merge,
  split: Split,
  "file-image": FileImage,
  images: Images,
  "file-text": FileText,
  type: Type,
};

export function ToolIcon({ name, className }: { name: IconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon aria-hidden className={className} />;
}
