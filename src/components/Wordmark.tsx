import { LogoMark } from "@/components/Logo";
import { siteConfig } from "@/lib/config";

export function Wordmark({ className = "", mono = false }: { className?: string; mono?: boolean }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <LogoMark className="size-8" mono={mono} />
      <span className="text-[1.4rem] leading-none font-black tracking-[-0.035em]">{siteConfig.name}</span>
    </span>
  );
}
