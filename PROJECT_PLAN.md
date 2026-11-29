# MEDORA AI — Project Plan

> Living document. Updated as phases complete. Last update: 2026-11-28.

MEDORA AI is a multilingual (uz / en / ru) AI health companion. It helps people understand and record symptoms, explore an interactive anatomy model, recognise warning signs, look up verified medicine information, find nearby care, prepare doctor reports, track wellness, and manage family health profiles.

**MEDORA is not a doctor.** It never diagnoses, prescribes, calculates doses, or promises outcomes. A deterministic safety engine runs before any AI output and cannot be overridden by it.

---

## 1. Architecture

| Layer | Location | Notes |
|---|---|---|
| Routes / pages | `src/app` | Next.js 16 App Router, Cache Components on. Marketing `/`, auth `(auth)`, app shell `(app)` |
| UI kit | `src/components/ui` | Tokens-driven, accessible primitives |
| Feature UI | `src/components/<area>` | anatomy, consultation, dashboard, health, medicines, maps, charts, layout, navigation |
| Feature logic | `src/features/<feature>` | hooks + state per feature, no rendering concerns |
| Medical safety | `src/lib/medical-safety` | Red-flag rules (adult + paediatric), risk levels, medication checks. Pure functions, 100% unit-tested |
| AI | `src/lib/ai` | `AIProvider` interface → `AnthropicProvider` (server only) / `DemoProvider`. Zod-validated outputs + unsafe-content filter |
| Data | `src/lib/database` | `HealthRepository` interface → `LocalDemoRepository` (browser storage, demo) / `SupabaseRepository` (RLS) |
| Config | `src/config` | Countries (emergency numbers + sources), env (zod), body regions, navigation |
| i18n | `src/lib/localization` + `src/messages/*.json` | Lightweight client i18n, locale persisted per user |

### Request flow — consultation
```
user text ─► safety.evaluate()  ──RED──► Emergency screen (no AI call)
                 │
                 └─GREEN/YELLOW─► /api/ai/* (server) ─► provider ─► zod validate ─► unsafe filter ─► UI
                                                         └ failure ─► safe fallback message
```

## 2. Pages

| Nav item | Route |
|---|---|
| Landing | `/` |
| Auth | `/login`, `/signup`, `/reset-password`, `/verify-email`, `/onboarding` |
| Overview | `/dashboard` |
| AI Health Assistant | `/assistant` |
| Symptom Explorer | `/symptoms` |
| My Health | `/health` → `/health/journal`, `/health/symptoms`, `/health/medications`, `/health/reports` |
| Medicine Explorer | `/medicines` |
| Nearby Healthcare | `/healthcare` |
| Wellness | `/wellness` (+ `/learn` education centre) |
| Family Profiles | `/family` |
| Settings | `/settings` (profile, language, country, privacy centre) |
| Emergency | `/emergency` |
| Privacy | `/privacy` |

## 3. Dependencies

next 16, react 19, tailwindcss 4, framer-motion, lucide-react, three + @react-three/fiber + drei, recharts, react-hook-form + zod 4, @supabase/ssr + supabase-js, leaflet + react-leaflet, @react-pdf/renderer, @anthropic-ai/sdk. Tests: vitest, testing-library, playwright.

## 4. Database (Supabase / Postgres)

See `supabase/migrations/20261128000000_init.sql`. Ownership model:

```
auth.users 1─1 profiles (account owner)
auth.users 1─* family_profiles (owner_id)          ← every health row hangs off a family_profile
family_profiles 1─* allergies / health_conditions / medications / medication_reminders / medication_logs
                    symptom_assessments (1─* assessment_symptoms, assessment_answers)
                    health_journal_entries / temperature_records / pain_records / wellness_entries
                    consultation_sessions (1─* consultation_messages) / doctor_reports / emergency_contacts
auth.users 1─* consent_records, user_preferences
```
RLS: a row is visible/writable only when `family_profiles.owner_id = auth.uid()` for its `profile_id`. Service-role key never shipped to the client.

## 5. Security

Server-only secrets (`ANTHROPIC_API_KEY`), zod validation on every API input, per-IP rate limiting on AI routes, no health data in URLs/analytics/logs, React escaping only (no `dangerouslySetInnerHTML` with AI content), security headers in `next.config.ts`, RLS for all tables.

## 6. Medical safety

- Red flags evaluated on free text (uz/en/ru keywords) **and** structured answers (severity, onset, region, symptom set, age).
- Paediatric rules (infant fever, lethargy, dehydration, breathing) when the active profile is a child.
- Risk: GREEN (self-care info) / YELLOW (see a professional) / RED (emergency). Uncertainty escalates to YELLOW.
- AI output filtered for dosing, prescription meds, antibiotics and certainty claims. Filtered responses are replaced, not shown.
- Emergency numbers come from `src/config/countries.ts`, each with source + verification date. Never guessed.

## 7. Phases & checklist

- [x] 0 Audit & plan
- [ ] 1 Design system
- [ ] 2 Landing page
- [ ] 3 App shell
- [ ] 4 Dashboard
- [ ] 5 Anatomy explorer (3D + accessible list)
- [ ] 6 Symptom assessment
- [ ] 7 Emergency safety engine (tests first)
- [ ] 8 AI assistant
- [ ] 9 Health records
- [ ] 10 Medicine explorer + reminders
- [ ] 11 Family profiles
- [ ] 12 Reports + PDF
- [ ] 13 Maps
- [ ] 14 Wellness + education
- [ ] 15 Supabase auth + DB (architecture; needs credentials)
- [ ] 16 i18n uz/en/ru
- [ ] 17 Quality pass

## 8. Risks & limitations

| Risk | Mitigation |
|---|---|
| No licensed anatomical 3D asset | Original procedural model built from primitives; swap point documented in `src/components/anatomy` |
| Medicine data outside the US unverified | Only openFDA (US) is queried live; other countries show "Information not verified for this country" |
| Web Speech API has limited Uzbek support | Feature-detected; falls back to text |
| Emergency translations | uz/ru emergency strings must be reviewed by native-speaking clinicians before launch |
| Background reminders | Browser notifications only fire while the site is open; UI says so |
| Overpass API rate limits | Debounced queries, list fallback, clear error states |

## 9. Testing strategy

Vitest unit tests for safety engine (emergency scenarios in all languages, paediatric, mild = GREEN), medication checks, AI output validation (malformed JSON, unsafe content, provider failure), repository profile separation, form schemas. Playwright: landing → symptom explorer → emergency override; journal CRUD; profile switching.
