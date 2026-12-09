import { LogoMark } from "@/components/Logo";
import { siteConfig } from "@/lib/config";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="font-wide text-xl font-black tracking-tight">{siteConfig.name}</span>
    </span>
  );
}
