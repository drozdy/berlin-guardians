// src/types/products
export interface productsRecord {
  slug: string;
  name: string;
  priceCents: number;
  heroImageSrc: string;
  featured?: boolean;
  fullDescription?: string;
  heroImageSrcset?: string;
  heroImageAlt?: string;
  shortDescription?: string;
  specsDurationFrom?: number;
  specsDurationTo?: number;
  specsPlayer?: string;
  status?: string;
  url?: string;
}
