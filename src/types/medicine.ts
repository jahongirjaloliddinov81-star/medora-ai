export interface MedicineLabel {
  id: string;
  brandNames: string[];
  genericNames: string[];
  activeIngredients: string[];
  manufacturer?: string;
  productType?: string;
  routes: string[];
  pharmClass: string[];
  forms?: string;
  indications?: string;
  warnings?: string;
  doNotUse?: string;
  contraindications?: string;
  adverseReactions?: string;
  pregnancy?: string;
  pediatricUse?: string;
  storage?: string;
  /** Verbatim "Dosage and administration" text from the official label — never generated. */
  dosageOfficial?: string;
  labelEffectiveDate?: string;
  sourceUrl: string;
}

export interface MedicineSearchResponse {
  ok: boolean;
  verified: boolean;
  country: string;
  source?: { id: string; label: string; url: string };
  results: MedicineLabel[];
  retrievedAt?: string;
  error?: string;
}

export interface Facility {
  id: string;
  name?: string;
  category: string;
  lat: number;
  lon: number;
  emergency: boolean;
  phone?: string;
  website?: string;
  openingHours?: string;
  address?: string;
  osmUrl: string;
}
