import type { CountryCode, Locale, UnitSystem } from "@/types/health";

export interface EmergencyNumber {
  number: string;
  service: "ambulance" | "unified" | "police" | "fire";
}

export interface SourceRef {
  title: string;
  organization: string;
  url: string;
}

export interface CountryConfig {
  code: CountryCode;
  name: Record<Locale, string>;
  /** Primary number shown on the emergency screen. */
  primaryEmergency: EmergencyNumber;
  otherNumbers: EmergencyNumber[];
  emergencySources: SourceRef[];
  /** Date the emergency numbers were last checked against the sources above. */
  emergencyVerifiedAt: string;
  languages: Locale[];
  units: UnitSystem;
  map: { center: [number, number]; zoom: number };
  healthcareLinks: SourceRef[];
  /** Verified medicine data source wired into Medicine Explorer, if any. */
  medicineSource?: { id: "openfda"; label: string; url: string };
}

/**
 * Central country configuration. Emergency numbers are NEVER guessed: each entry
 * lists the sources it was checked against and the date it was verified.
 * Re-verify before every production release.
 */
export const COUNTRIES: Record<CountryCode, CountryConfig> = {
  UZ: {
    code: "UZ",
    name: { en: "Uzbekistan", uz: "Oʻzbekiston", ru: "Узбекистан" },
    primaryEmergency: { number: "103", service: "ambulance" },
    otherNumbers: [
      { number: "112", service: "unified" },
      { number: "102", service: "police" },
      { number: "101", service: "fire" },
    ],
    emergencySources: [
      {
        title: "Uzbekistan – Getting help (foreign travel advice)",
        organization: "GOV.UK",
        url: "https://www.gov.uk/foreign-travel-advice/uzbekistan/getting-help",
      },
      {
        title: "Uzbekistan's unified 112 emergency system now fully operational nationwide",
        organization: "Kun.uz (citing the Ministry of Digital Technologies)",
        url: "https://kun.uz/en/news/2025/03/25/uzbekistans-unified-112-emergency-system-now-fully-operational-nationwide",
      },
    ],
    emergencyVerifiedAt: "2026-11-28",
    languages: ["uz", "ru", "en"],
    units: "metric",
    map: { center: [41.3111, 69.2797], zoom: 12 },
    healthcareLinks: [
      { title: "Ministry of Health of the Republic of Uzbekistan", organization: "ssv.uz", url: "https://ssv.uz" },
    ],
  },
  TR: {
    code: "TR",
    name: { en: "Türkiye", uz: "Turkiya", ru: "Турция" },
    primaryEmergency: { number: "112", service: "unified" },
    otherNumbers: [],
    emergencySources: [
      {
        title: "112 Emergency Call Centre guide",
        organization: "Republic of Türkiye Ministry of Interior (112.gov.tr)",
        url: "https://112.gov.tr",
      },
      {
        title: "Emergency health services in Türkiye",
        organization: "Republic of Türkiye Ministry of Foreign Affairs",
        url: "https://www.mfa.gov.tr/ilk-yardim-ve-acil-saclik-hizmetleri.en.mfa",
      },
    ],
    emergencyVerifiedAt: "2026-11-28",
    languages: ["en"],
    units: "metric",
    map: { center: [41.0082, 28.9784], zoom: 12 },
    healthcareLinks: [{ title: "Ministry of Health", organization: "saglik.gov.tr", url: "https://www.saglik.gov.tr" }],
  },
  KR: {
    code: "KR",
    name: { en: "South Korea", uz: "Janubiy Koreya", ru: "Южная Корея" },
    primaryEmergency: { number: "119", service: "ambulance" },
    otherNumbers: [{ number: "112", service: "police" }],
    emergencySources: [
      {
        title: "Emergency 112·119",
        organization: "Ministry of the Interior and Safety",
        url: "https://mois.go.kr/eng/sub/a03/bestPractices3/screen.do",
      },
    ],
    emergencyVerifiedAt: "2026-11-28",
    languages: ["en"],
    units: "metric",
    map: { center: [37.5665, 126.978], zoom: 12 },
    healthcareLinks: [{ title: "Ministry of Health and Welfare", organization: "mohw.go.kr", url: "https://www.mohw.go.kr/eng/" }],
  },
  US: {
    code: "US",
    name: { en: "United States", uz: "AQSh", ru: "США" },
    primaryEmergency: { number: "911", service: "unified" },
    otherNumbers: [],
    emergencySources: [
      { title: "911 – Frequently asked questions", organization: "911.gov (NHTSA)", url: "https://www.911.gov/calling-911/frequently-asked-questions/" },
    ],
    emergencyVerifiedAt: "2026-11-28",
    languages: ["en"],
    units: "imperial",
    map: { center: [40.7128, -74.006], zoom: 12 },
    healthcareLinks: [{ title: "MedlinePlus", organization: "U.S. National Library of Medicine", url: "https://medlineplus.gov" }],
    medicineSource: { id: "openfda", label: "openFDA drug labels (U.S. FDA)", url: "https://open.fda.gov/apis/drug/label/" },
  },
  GB: {
    code: "GB",
    name: { en: "United Kingdom", uz: "Buyuk Britaniya", ru: "Великобритания" },
    primaryEmergency: { number: "999", service: "unified" },
    otherNumbers: [{ number: "112", service: "unified" }],
    emergencySources: [
      { title: "When to call 999", organization: "NHS", url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/" },
    ],
    emergencyVerifiedAt: "2026-11-28",
    languages: ["en"],
    units: "metric",
    map: { center: [51.5074, -0.1278], zoom: 12 },
    healthcareLinks: [{ title: "NHS 111 online", organization: "NHS", url: "https://111.nhs.uk" }],
  },
};

export const COUNTRY_LIST: CountryConfig[] = Object.values(COUNTRIES);

export function getCountry(code: CountryCode | undefined): CountryConfig {
  return COUNTRIES[code ?? "UZ"] ?? COUNTRIES.UZ;
}
