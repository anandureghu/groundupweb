import type { ReactNode } from "react";

import { AdminPageHeader } from "@/components/admin/admin-ui";

import { AnalyticsSectionNav } from "./section-nav";

export function AnalyticsFrame({
  description,
  error,
  children,
}: {
  description: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Analytics" description={description} />
      <AnalyticsSectionNav />
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export function StatGrid({
  cards,
}: {
  cards: { label: string; value: string; hint?: string }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm"
        >
          <p className="text-sm text-zinc-500">{card.label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
            {card.value}
          </p>
          {card.hint ? <p className="mt-1 text-xs text-zinc-500">{card.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}
