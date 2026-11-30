import type { Metadata } from "next";
import Link from "next/link";

import {
  AdminSection,
  AdminTable,
  AdminTableHead,
  AdminTd,
  AdminTh,
} from "@/components/admin/admin-ui";
import {
  asNumber,
  formatCount,
  formatGbpFromCents,
  memberName,
  toAnalyticsChart,
  type AnalyticsDailyRow,
} from "@/lib/admin/analytics";
import { requireAdmin } from "@/lib/admin/auth";
import { rowsOf } from "@/lib/admin/notifications";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { AnalyticsFrame, StatGrid } from "./analytics-frame";
import { AnalyticsDailyChart } from "./daily-chart";

export const metadata: Metadata = {
  title: "Analytics · Claims",
};

type ClaimSummary = {
  line_count: number | string;
  item_quantity: number | string;
  member_count: number | string;
  points_spent: number | string;
  cost_cents: number | string;
};

type ProductRow = {
  product_name: string;
  item_quantity: number | string;
  line_count: number | string;
  points_spent: number | string;
  cost_cents: number | string;
};

type ClaimLine = {
  id: string;
  order_number: string;
  profile_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  product_name: string;
  variant_name: string | null;
  quantity: number;
  points_spent: number | string;
  cost_cents: number | string;
  completed_at: string;
};

export default async function ClaimsAnalyticsPage() {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const [summaryResult, productResult, lineResult, dailyResult] = await Promise.all([
    supabase.rpc("admin_analytics_claim_summary"),
    supabase.rpc("admin_analytics_claims_by_product", { p_limit: 20 }),
    supabase.rpc("admin_analytics_claim_lines", { p_limit: 50 }),
    supabase.rpc("admin_analytics_daily", { p_days: 30 }),
  ]);

  const error =
    summaryResult.error ??
    productResult.error ??
    lineResult.error ??
    dailyResult.error;
  const summary = rowsOf<ClaimSummary>(summaryResult.data)[0];
  const products = rowsOf<ProductRow>(productResult.data);
  const lines = rowsOf<ClaimLine>(lineResult.data);
  const daily = toAnalyticsChart(
    rowsOf<AnalyticsDailyRow>(dailyResult.data),
    "claim_cost_cents",
  );

  return (
    <AnalyticsFrame
      description="Items members claimed with points, and what those items cost on the menu."
      error={error?.message}
    >
      <StatGrid
        cards={[
          {
            label: "Items claimed",
            value: formatCount(asNumber(summary?.item_quantity)),
            hint: `${formatCount(asNumber(summary?.line_count))} completed claims`,
          },
          {
            label: "Members",
            value: formatCount(asNumber(summary?.member_count)),
            hint: "People with at least one completed claim",
          },
          {
            label: "Points spent",
            value: formatCount(asNumber(summary?.points_spent)),
          },
          {
            label: "Menu cost",
            value: formatGbpFromCents(asNumber(summary?.cost_cents)),
            hint: "Current menu price, because claims are stored at £0",
          },
        ]}
      />

      <AdminSection
        title="Claim cost, last 30 days"
        description="Menu value of completed claims, by London date."
      >
        <AnalyticsDailyChart
          data={daily}
          valueLabel="Menu cost"
          formatValue={formatGbpFromCents}
        />
      </AdminSection>

      <AdminSection title="By product" description="Highest menu cost first">
        {products.length === 0 ? (
          <p className="text-sm text-zinc-500">No completed claims yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Product</AdminTh>
                <AdminTh>Quantity</AdminTh>
                <AdminTh>Claims</AdminTh>
                <AdminTh>Points</AdminTh>
                <AdminTh>Menu cost</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {products.map((row) => (
                <tr key={row.product_name} className="border-b border-zinc-100 last:border-b-0">
                  <AdminTd>{row.product_name}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.item_quantity))}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.line_count))}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.points_spent))}</AdminTd>
                  <AdminTd>{formatGbpFromCents(asNumber(row.cost_cents))}</AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminSection>

      <AdminSection title="Recent claims" description="The last 50 completed claim lines">
        {lines.length === 0 ? (
          <p className="text-sm text-zinc-500">No completed claims yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Member</AdminTh>
                <AdminTh>Item</AdminTh>
                <AdminTh>Qty</AdminTh>
                <AdminTh>Points</AdminTh>
                <AdminTh>Menu cost</AdminTh>
                <AdminTh>When</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {lines.map((row) => (
                <tr key={row.id} className="border-b border-zinc-100 last:border-b-0">
                  <AdminTd>
                    <Link
                      href={`/admin/customers/${row.profile_id}`}
                      className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {memberName(row.first_name, row.last_name)}
                    </Link>
                    <p className="text-xs text-zinc-500">{row.email}</p>
                  </AdminTd>
                  <AdminTd>
                    {row.product_name}
                    {row.variant_name ? (
                      <p className="text-xs text-zinc-500">{row.variant_name}</p>
                    ) : null}
                    <p className="text-xs text-zinc-500">{row.order_number}</p>
                  </AdminTd>
                  <AdminTd>{row.quantity}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.points_spent))}</AdminTd>
                  <AdminTd>{formatGbpFromCents(asNumber(row.cost_cents))}</AdminTd>
                  <AdminTd>{new Date(row.completed_at).toLocaleString("en-GB")}</AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminSection>
    </AnalyticsFrame>
  );
}
