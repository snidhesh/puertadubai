/**
 * Expression of interest (EOI), opened from the hero: the projects a
 * visitor can register interest in, and the budget bands the form offers.
 *
 * Pure data, so the form (client), the schema and the Lead Desk hand-off
 * (server) all read the same lists. Project names are proper nouns and are
 * shown as written here in every language. Budget labels on the page come
 * from `Eoi.budgets` in messages; the English labels below are what the
 * Lead Desk receives, whatever language the visitor used.
 *
 * The list order is the order on screen.
 */

export const EOI_PROJECT_IDS = [
  'modon',
  'eagle-hills',
  'meeras',
  'aldar',
  'omniyat',
  'delano-residences'
] as const;

export type EoiProjectId = (typeof EOI_PROJECT_IDS)[number];

export const EOI_PROJECT_NAMES: Record<EoiProjectId, string> = {
  modon: 'Modon',
  'eagle-hills': 'Eagle Hills',
  meeras: 'Meeras',
  aldar: 'Aldar',
  omniyat: 'Omniyat',
  'delano-residences': 'Delano Residences'
};

export const EOI_BUDGET_BANDS = ['under-2m', '2m-5m', '5m-10m', '10m-20m', '20m-plus'] as const;

export type EoiBudgetBand = (typeof EOI_BUDGET_BANDS)[number];

export const EOI_BUDGET_LABELS: Record<EoiBudgetBand, string> = {
  'under-2m': 'Under AED 2M',
  '2m-5m': 'AED 2M – 5M',
  '5m-10m': 'AED 5M – 10M',
  '10m-20m': 'AED 10M – 20M',
  '20m-plus': 'Above AED 20M'
};
