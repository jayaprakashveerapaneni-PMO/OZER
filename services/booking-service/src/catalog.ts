import { BookingTaskRequest, ServiceCatalogItem } from "@ozer/shared-types";

/**
 * FR-35: service catalog. In production this is admin-managed and stored in
 * the database (Jira: OZER-13); this seed exists for local dev/testing.
 * Matches the category set on Snabbit's marketing site (Feature Parity
 * Matrix, page 1b) plus Home Cook (FR-34).
 */
export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  { catalogItemId: "house-help", name: "House Help", baseRatePerHourPaise: 15000, active: true, exclusionTags: [] },
  { catalogItemId: "dishwashing", name: "Dishwashing", baseRatePerHourPaise: 12000, active: true, exclusionTags: [] },
  { catalogItemId: "kitchen-cleaning", name: "Kitchen Cleaning", baseRatePerHourPaise: 16000, active: true, exclusionTags: [] },
  { catalogItemId: "fan-cleaning", name: "Fan Cleaning", baseRatePerHourPaise: 14000, active: true, exclusionTags: [] },
  { catalogItemId: "window-cleaning", name: "Window Cleaning", baseRatePerHourPaise: 14000, active: true, exclusionTags: [] },
  { catalogItemId: "laundry-help", name: "Laundry Help", baseRatePerHourPaise: 13000, active: true, exclusionTags: [] },
  { catalogItemId: "bathroom-cleaning", name: "Bathroom Cleaning", baseRatePerHourPaise: 15000, active: true, exclusionTags: [] },
  {
    catalogItemId: "home-cook",
    name: "Home Cook",
    baseRatePerHourPaise: 18000,
    active: true,
    // FR-34: excluded in v1 — enforced at booking time, not discovered after payment.
    exclusionTags: ["non-veg", "specialized-equipment"],
  },
];

export function findCatalogItem(catalogItemId: string): ServiceCatalogItem | undefined {
  return SERVICE_CATALOG.find((c) => c.catalogItemId === catalogItemId && c.active);
}

export interface CatalogValidationResult {
  valid: boolean;
  catalogItems: ServiceCatalogItem[];
  violation?: string;
}

/**
 * FR-34: validate requested tasks against the catalog, including exclusion
 * rules (e.g. Home Cook non-veg / specialized-equipment). Returns a clear
 * violation reason so the booking is rejected at booking time, not after
 * payment (Jira: OZER-12).
 */
export function validateTasksAgainstCatalog(
  tasks: BookingTaskRequest[]
): CatalogValidationResult {
  if (tasks.length === 0) {
    return { valid: false, catalogItems: [], violation: "At least one task is required." };
  }

  const catalogItems: ServiceCatalogItem[] = [];

  for (const task of tasks) {
    const item = findCatalogItem(task.catalogItemId);
    if (!item) {
      return {
        valid: false,
        catalogItems: [],
        violation: `Unknown or inactive catalog item: ${task.catalogItemId}`,
      };
    }

    const requestedOptions = task.options ?? [];
    const excluded = requestedOptions.find((opt) => item.exclusionTags.includes(opt));
    if (excluded) {
      return {
        valid: false,
        catalogItems: [],
        violation: `"${excluded}" is excluded from ${item.name} in v1 and cannot be booked.`,
      };
    }

    catalogItems.push(item);
  }

  return { valid: true, catalogItems };
}
