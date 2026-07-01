import { QuoteBreakdown, ServiceCatalogItem } from "@ozer/shared-types";

const PLATFORM_FEE_RATE = 0.1; // 10%
const GST_RATE = 0.18; // 18%, India standard GST for services

/**
 * FR-02 / FR-33: compute a single itemized quote for a (possibly
 * multi-task) booking session. The quote is final once shown — FR-02
 * requires no changes at payment capture, so this function is the single
 * source of truth for pricing (Jira: OZER-50).
 */
export function calculateQuote(
  catalogItems: ServiceCatalogItem[],
  durationMinutes: number
): QuoteBreakdown {
  if (catalogItems.length === 0) {
    throw new Error("Cannot calculate a quote with zero tasks.");
  }

  const avgRatePerHourPaise =
    catalogItems.reduce((sum, item) => sum + item.baseRatePerHourPaise, 0) /
    catalogItems.length;

  const baseAmountPaise = Math.round(avgRatePerHourPaise * (durationMinutes / 60));
  const feesPaise = Math.round(baseAmountPaise * PLATFORM_FEE_RATE);
  const taxPaise = Math.round((baseAmountPaise + feesPaise) * GST_RATE);
  const totalPaise = baseAmountPaise + feesPaise + taxPaise;

  return { baseAmountPaise, feesPaise, taxPaise, totalPaise };
}
