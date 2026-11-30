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

import { AnalyticsFrame, StatGrid } from "../analytics-frame";
import { AnalyticsDailyChart } from "../daily-chart";

export const metadata: Metadata = {
  title: "Analytics · Sales",
};

type SalesSummary = {
  order_count: number | string;
  revenue_cents: number | string;
  average_cents: number | string;
  discount_cents: number | string;
  item_quantity: number | string;
};

type ProductRow = {
  product_name: string;
  item_quantity: number | string;
  revenue_cents: number | string;
};

type SaleRow = {
  id: string;
  order_number: string;
  profile_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  store_name: string;
  total_cents: number | string;
  discount_cents: number | string;
  points_earned: number | string;
  completed_at: string;
};

export default async function SalesAnalyticsPage() {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const [summaryResult, productResult, orderResult, dailyResult] = await Promise.all([
    supabase.rpc("admin_analytics_sales_summary"),
    supabase.rpc("admin_analytics_sales_by_product", { p_limit: 20 }),
    supabase.rpc("admin_analytics_sales_orders", { p_limit: 50 }),
    supabase.rpc("admin_analytics_daily", { p_days: 30 }),
  ]);

  const error =
    summaryResult.error ??
    productResult.error ??
    orderResult.error ??
    dailyResult.error;
  const summary = rowsOf<SalesSummary>(summaryResult.data)[0];
  const products = rowsOf<ProductRow>(productResult.data);
  const orders = rowsOf<SaleRow>(orderResult.data);
  const daily = toAnalyticsChart(
    rowsOf<AnalyticsDailyRow>(dailyResult.data),
    "sales_cents",
  );

  return (
    <AnalyticsFrame
      description="Paid completed orders. Point claims are on the Claims tab, not in this total."
      error={error?.message}
    >
      <StatGrid
        cards={[
          {
            label: "Revenue",
            value: formatGbpFromCents(asNumber(summary?.revenue_cents)),
            hint: "Completed orders with a payment",
          },
          {
            label: "Orders",
            value: formatCount(asNumber(summary?.order_count)),
          },
          {
            label: "Average order",
            value: formatGbpFromCents(asNumber(summary?.average_cents)),
          },
          {
            label: "Discounts",
            value: formatGbpFromCents(asNumber(summary?.discount_cents)),
            hint: `${formatCount(asNumber(summary?.item_quantity))} paid items`,
          },
        ]}
      />

      <AdminSection title="Revenue, last 30 days" description="By London date">
        <AnalyticsDailyChart
          data={daily}
          valueLabel="Revenue"
          formatValue={formatGbpFromCents}
        />
      </AdminSection>

      <AdminSection title="By product" description="Paid items only">
        {products.length === 0 ? (
          <p className="text-sm text-zinc-500">No completed sales yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Product</AdminTh>
                <AdminTh>Quantity</AdminTh>
                <AdminTh>Revenue</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {products.map((row) => (
                <tr key={row.product_name} className="border-b border-zinc-100 last:border-b-0">
                  <AdminTd>{row.product_name}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.item_quantity))}</AdminTd>
                  <AdminTd>{formatGbpFromCents(asNumber(row.revenue_cents))}</AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminSection>

      <AdminSection title="Recent sales" description="The last 50 paid completed orders">
        {orders.length === 0 ? (
          <p className="text-sm text-zinc-500">No completed sales yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Order</AdminTh>
                <AdminTh>Member</AdminTh>
                <AdminTh>Store</AdminTh>
                <AdminTh>Total</AdminTh>
                <AdminTh>Discount</AdminTh>
                <AdminTh>Points</AdminTh>
                <AdminTh>When</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {orders.map((row) => (
                <tr key={row.id} className="border-b border-zinc-100 last:border-b-0">
                  <AdminTd>{row.order_number}</AdminTd>
                  <AdminTd>
                    <Link
                      href={`/admin/customers/${row.profile_id}`}
                      className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {memberName(row.first_name, row.last_name)}
                    </Link>
                    <p className="text-xs text-zinc-500">{row.email}</p>
                  </AdminTd>
                  <AdminTd>{row.store_name}</AdminTd>
                  <AdminTd>{formatGbpFromCents(asNumber(row.total_cents))}</AdminTd>
                  <AdminTd>{formatGbpFromCents(asNumber(row.discount_cents))}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.points_earned))}</AdminTd>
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
