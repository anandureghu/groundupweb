"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ANALYTICS_TABS, analyticsTabIsActive } from "@/lib/admin/analytics";
import { cn } from "@/lib/utils";

export function AnalyticsSectionNav() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap gap-2">
      {ANALYTICS_TABS.map((tab) => {
        const active = analyticsTabIsActive(pathname, tab.href, tab.exact);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50",
              active && "border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
