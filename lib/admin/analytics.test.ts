import { describe, expect, it } from "vitest";

import {
  analyticsTabIsActive,
  asNumber,
  formatGbpFromCents,
  rewardTypeLabel,
  signedPoints,
  toAnalyticsChart,
} from "./analytics";

describe("analytics helpers", () => {
  it("marks only the claims tab on the analytics root", () => {
    expect(analyticsTabIsActive("/admin/analytics", "/admin/analytics", true)).toBe(
      true,
    );
    expect(
      analyticsTabIsActive("/admin/analytics/sales", "/admin/analytics", true),
    ).toBe(false);
    expect(
      analyticsTabIsActive(
        "/admin/analytics/sales",
        "/admin/analytics/sales",
        false,
      ),
    ).toBe(true);
  });

  it("coerces numeric RPC values", () => {
    expect(asNumber("1250")).toBe(1250);
    expect(asNumber(null)).toBe(0);
    expect(asNumber("")).toBe(0);
  });

  it("formats pence as pounds", () => {
    expect(formatGbpFromCents(250)).toBe("£2.50");
    expect(formatGbpFromCents(0)).toBe("£0.00");
  });

  it("labels reward types and signed points", () => {
    expect(rewardTypeLabel("earn")).toBe("Purchases");
    expect(rewardTypeLabel("mystery")).toBe("mystery");
    expect(signedPoints(40)).toBe("+40");
    expect(signedPoints(-10)).toBe("-10");
  });

  it("maps a daily series onto one metric", () => {
    expect(
      toAnalyticsChart(
        [
          {
            day: "2026-12-01",
            sales_cents: "450",
            claim_cost_cents: 0,
            claim_quantity: 0,
            referral_joins: 1,
            points_awarded: 20,
          },
        ],
        "sales_cents",
      ),
    ).toEqual([{ date: "2026-12-01", value: 450 }]);
  });
});
