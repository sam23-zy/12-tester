export const CATEGORIES = [
  { slug: "rilis", label: "Rilis Baru", description: "Game baru, tanggal rilis dan pengumuman." },
  { slug: "update", label: "Update & Patch", description: "Patch, update, event dan season baru." },
  { slug: "esports", label: "Esports", description: "Turnamen, tim dan hasil pertandingan." },
  { slug: "mobile", label: "Mobile", description: "Berita game Android dan iOS." },
  { slug: "pc", label: "PC", description: "Berita game PC dan Steam." },
  { slug: "konsol", label: "Konsol", description: "PlayStation, Xbox dan Nintendo." },
  { slug: "industri", label: "Industri", description: "Studio, bisnis dan perusahaan game." },
  { slug: "review", label: "Review & Preview", description: "Kesan, preview dan ulasan game." },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];
export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [
  CategorySlug,
  ...CategorySlug[],
];

export function getCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function categoryLabel(slug: string) {
  return getCategory(slug)?.label ?? slug;
}
