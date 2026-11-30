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
  toAnalyticsChart,
  type AnalyticsDailyRow,
} from "@/lib/admin/analytics";
import { requireAdmin } from "@/lib/admin/auth";
import { rowsOf } from "@/lib/admin/notifications";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { AnalyticsFrame, StatGrid } from "../analytics-frame";
import { AnalyticsDailyChart } from "../daily-chart";

export const metadata: Metadata = {
  title: "Analytics · Referrals",
};

type ReferralSummary = {
  referral_count: number | string;
  referrer_count: number | string;
  points_awarded: number | string;
  milestone_count: number | string;
};

type ReferrerRow = {
  profile_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  referral_count: number | string;
  points_earned: number | string;
};

type JoinRow = {
  referee_id: string;
  referee_first_name: string | null;
  referee_last_name: string | null;
  referee_email: string | null;
  referrer_id: string;
  referrer_first_name: string | null;
  referrer_last_name: string | null;
  referrer_email: string | null;
  joined_at: string;
  points_awarded: number | string;
};

export default async function ReferralAnalyticsPage() {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const [summaryResult, referrerResult, joinResult, dailyResult] = await Promise.all([
    supabase.rpc("admin_analytics_referral_summary"),
    supabase.rpc("admin_analytics_top_referrers", { p_limit: 20 }),
    supabase.rpc("admin_analytics_referral_joins", { p_limit: 50 }),
    supabase.rpc("admin_analytics_daily", { p_days: 30 }),
  ]);

  const error =
    summaryResult.error ??
    referrerResult.error ??
    joinResult.error ??
    dailyResult.error;
  const summary = rowsOf<ReferralSummary>(summaryResult.data)[0];
  const referrers = rowsOf<ReferrerRow>(referrerResult.data);
  const joins = rowsOf<JoinRow>(joinResult.data);
  const daily = toAnalyticsChart(
    rowsOf<AnalyticsDailyRow>(dailyResult.data),
    "referral_joins",
  );

  return (
    <AnalyticsFrame
      description="Who invited whom, and the points the referral program has given out."
      error={error?.message}
    >
      <StatGrid
        cards={[
          {
            label: "Successful referrals",
            value: formatCount(asNumber(summary?.referral_count)),
            hint: "Members who joined with someone's code",
          },
          {
            label: "People referring",
            value: formatCount(asNumber(summary?.referrer_count)),
          },
          {
            label: "Points awarded",
            value: formatCount(asNumber(summary?.points_awarded)),
            hint: "Joiner bonuses and milestone bonuses",
          },
          {
            label: "Milestones hit",
            value: formatCount(asNumber(summary?.milestone_count)),
          },
        ]}
      />

      <AdminSection title="New referrals, last 30 days">
        <AnalyticsDailyChart data={daily} valueLabel="Referrals" />
      </AdminSection>

      <AdminSection title="Top referrers">
        {referrers.length === 0 ? (
          <p className="text-sm text-zinc-500">No referrals yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Member</AdminTh>
                <AdminTh>Referrals</AdminTh>
                <AdminTh>Points earned</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {referrers.map((row) => (
                <tr key={row.profile_id} className="border-b border-zinc-100 last:border-b-0">
                  <AdminTd>
                    <Link
                      href={`/admin/customers/${row.profile_id}`}
                      className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {memberName(row.first_name, row.last_name)}
                    </Link>
                    <p className="text-xs text-zinc-500">{row.email}</p>
                  </AdminTd>
                  <AdminTd>{formatCount(asNumber(row.referral_count))}</AdminTd>
                  <AdminTd>{formatCount(asNumber(row.points_earned))}</AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminSection>

      <AdminSection title="Recent joins" description="The last 50 members who used a referral code">
        {joins.length === 0 ? (
          <p className="text-sm text-zinc-500">No referrals yet.</p>
        ) : (
          <AdminTable className="border-0 shadow-none">
            <AdminTableHead>
              <tr>
                <AdminTh>Joined</AdminTh>
                <AdminTh>Invited by</AdminTh>
                <AdminTh>Joiner points</AdminTh>
                <AdminTh>When</AdminTh>
              </tr>
            </AdminTableHead>
            <tbody>
              {joins.map((row) => (
                <tr key={row.referee_id} className="border-b border-zinc-100 last:border-b-0">
                  <AdminTd>
                    <Link
                      href={`/admin/customers/${row.referee_id}`}
                      className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {memberName(row.referee_first_name, row.referee_last_name)}
                    </Link>
                    <p className="text-xs text-zinc-500">{row.referee_email}</p>
                  </AdminTd>
                  <AdminTd>
                    <Link
                      href={`/admin/customers/${row.referrer_id}`}
                      className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {memberName(row.referrer_first_name, row.referrer_last_name)}
                    </Link>
                    <p className="text-xs text-zinc-500">{row.referrer_email}</p>
                  </AdminTd>
                  <AdminTd>{formatCount(asNumber(row.points_awarded))}</AdminTd>
                  <AdminTd>{new Date(row.joined_at).toLocaleDateString("en-GB")}</AdminTd>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </AdminSection>
    </AnalyticsFrame>
  );
}
