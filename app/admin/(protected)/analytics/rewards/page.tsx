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
  memberName,
  rewardTypeLabel,
  signedPoints,
  toAnalyticsChart,
  type AnalyticsDailyRow,
} from "@/lib/admin/analytics";
import { requireAdmin } from "@/lib/admin/auth";
import { rowsOf } from "@/lib/admin/notifications";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { AnalyticsFrame, StatGrid } from "../analytics-frame";
import { AnalyticsDailyChart } from "../daily-chart";

export const metadata: Metadata = {
  title: "Analytics · Rewards",
};

type RewardSummary = {
  outstanding_points: number | string;
  points_awarded: number | string;
  points_spent: number | string;
  earn_points: number | string;
  bonus_points: number | string;
  referral_points: number | string;
  adjustment_points: number | string;
  redeem_points: number | string;
};

type ActivityRow = {
  id: string;
  profile_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  type: string;
  points: number;
  description: string;
  created_at: string;
};

export default async function RewardsAnalyticsPage() {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const [summaryResult, activityResult, dailyResult] = await Promise.all([
    supabase.rpc("admin_analytics_reward_summary"),
    supabase.rpc("admin_analytics_reward_activity", { p_limit: 50 }),
    supabase.rpc("admin_analytics_daily", { p_days: 30 }),
  ]);

  const error = summaryResult.error ?? activityResult.error ?? dailyResult.error;
  const summary = rowsOf<RewardSummary>(summaryResult.data)[0];
  const activity = rowsOf<ActivityRow>(activityResult.data);
  const daily = toAnalyticsChart(
    rowsOf<AnalyticsDailyRow>(dailyResult.data),
    "points_awarded",
  );

  const sources = [
    { label: "Purchases", points: asNumber(summary?.earn_points) },
    { label: "Bonuses", points: asNumber(summary?.bonus_points) },
    { label: "Referrals", points: asNumber(summary?.referral_points) },
    { label: "Adjustments", points: asNumber(summary?.adjustment_points) },
    { label: "Spent on claims", points: -asNumber(summary?.redeem_points) },
  ];

  return (
    <AnalyticsFrame
      description="Where points came from, what is still outstanding, and what has been spent."
      error={error?.message}
    >
      <StatGrid
        cards={[
          {
            label: "Outstanding",
            value: formatCount(asNumber(summary?.outstanding_points)),
            hint: "Current balances of completed members",
          },
          {
            label: "Awarded",
            value: formatCount(asNumber(summary?.points_awarded)),
            hint: "Every positive points entry",
          },
          {
            label: "Spent",
            value: formatCount(asNumber(summary?.points_spent)),
            hint: "Points used on claims",
          },
          {
            label: "Net adjustments",
            value: signedPoints(asNumber(summary?.adjustment_points)),
            hint: "Manual adds and removals",
          },
        ]}
      />

      <AdminSection title="Points awarded, last 30 days">
        <AnalyticsDailyChart data={daily} valueLabel="Points" />
      </AdminSection>

      <AdminSection title="Where points moved">
        <AdminTable className="border-0 shadow-none">
          <AdminTableHead>
            <tr>
              <AdminTh>Source</AdminTh>
              <AdminTh>Points</AdminTh>
            </tr>
          </AdminTableHead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.label} className="border-b border-zinc-100 last:border-b-0">
                <AdminTd>{source.label}</AdminTd>
                <AdminTd>{signedPoints(source.points)}</AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminSection>

      <AdminSection title="Recent activity" description="The last 50 points entries">
        {activity.length === 0 ? (
          <p className="text-sm text-zinc-500">No points activity yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Member</AdminTh>
                <AdminTh>Type</AdminTh>
                <AdminTh>Points</AdminTh>
                <AdminTh>Detail</AdminTh>
                <AdminTh>When</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {activity.map((row) => (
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
                  <AdminTd>{rewardTypeLabel(row.type)}</AdminTd>
                  <AdminTd>{signedPoints(row.points)}</AdminTd>
                  <AdminTd>{row.description}</AdminTd>
                  <AdminTd>{new Date(row.created_at).toLocaleString("en-GB")}</AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminSection>
    </AnalyticsFrame>
  );
}
