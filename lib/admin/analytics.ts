export const ANALYTICS_TABS = [
  { href: "/admin/analytics", label: "Claims", exact: true },
  { href: "/admin/analytics/referrals", label: "Referrals", exact: false },
  { href: "/admin/analytics/rewards", label: "Rewards", exact: false },
  { href: "/admin/analytics/sales", label: "Sales", exact: false },
] as const;

export type AnalyticsDailyRow = {
  day: string;
  sales_cents: number | string;
  claim_cost_cents: number | string;
  claim_quantity: number | string;
  referral_joins: number | string;
  points_awarded: number | string;
};

export type AnalyticsChartPoint = {
  date: string;
  value: number;
};

const REWARD_TYPE_LABELS: Record<string, string> = {
  earn: "Purchases",
  redeem: "Claims",
  bonus: "Bonuses",
  referral: "Referrals",
  adjustment: "Adjustments",
};

export function analyticsTabIsActive(
  pathname: string,
  href: string,
  exact: boolean,
): boolean {
  return exact ? pathname === href : pathname.startsWith(href);
}

export function asNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function formatGbpFromCents(cents: number): string {
  return (cents / 100).toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
  });
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-GB");
}

export function memberName(
  first: string | null | undefined,
  last: string | null | undefined,
): string {
  return `${first ?? ""} ${last ?? ""}`.trim() || "Member";
}

export function rewardTypeLabel(type: string): string {
  return REWARD_TYPE_LABELS[type] ?? type;
}

export function signedPoints(points: number): string {
  if (points > 0) {
    return `+${formatCount(points)}`;
  }
  return formatCount(points);
}

export function toAnalyticsChart(
  rows: AnalyticsDailyRow[],
  metric: keyof Omit<AnalyticsDailyRow, "day">,
): AnalyticsChartPoint[] {
  return rows.map((row) => ({
    date: String(row.day).slice(0, 10),
    value: asNumber(row[metric]),
  }));
}
