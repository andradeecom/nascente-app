# i18n & forms

Detailed agent notes split out of `nascente-app/CLAUDE.md`. Read when working in this area. Paths are relative to `nascente-app/`. Cross-references like "see the X section" point to sibling files in this folder (`.docs/agents/`). A bare `.docs/<file>` usually means the repo-root product docs (`../.docs/`). The exceptions are `ota-updates.md` and `release-runbook.md`, which live in `nascente-app/.docs/`.

## Forms & validation

React Hook Form + Zod, wired through `@hookform/resolvers`. Schemas live in `src/schemas/` as factory functions (`createLoginSchema()`, not a static export) because validation messages call `translate(...)` and need to read the current i18n locale at schema-creation time, not at module-load time.

## i18n

`src/i18n/` wraps `i18n-js`. `src/i18n/index.ts` barrels `i18n.ts` (instance config) and `translate.ts` (helper). Initial locale is set in `src/app/_layout.tsx` from `expo-localization`'s `getLocales()`, with fallback enabled; the user's choice is persisted in `useLocaleStore` (`src/stores/locale.ts`), which writes `i18n.locale` on change/rehydrate. Translation keys live per-locale in `src/i18n/translations/{en,es,pt}.ts`; add new keys to all three.

**Auth _emails_ are translated separately** — their copy lives in `supabase/functions/send-email/copy.ts` (edge runtime), not here. Adding a locale to the app therefore means adding it in **both** places, and the two aren't wired together by design (different build targets; see the send-email bullet under Auth flow).

**Two ways to translate — pick by whether the text must update on a live language switch:**

- **`useTranslate()` hook** (returns a `translate` function) in any component whose text must re-render when the user changes language. It subscribes to `useLocaleStore` and returns a **locale-keyed closure**. The closure's per-locale identity is deliberate: with the stable module-level `translate`, React Compiler memoizes `translate('constant-key')` call sites as pure (it can't see that the helper reads i18n's mutable locale) and the strings only refresh after a full reload. Do not "simplify" the hook back to returning the bare `translate`.
- **Raw `translate(...)`** (imported from `@/i18n`) only where a live switch can't happen at that point: module scope, Zod schema factories (recreated per render, so they pick up the current locale anyway), and the logged-out auth screens (unreachable from the in-app language switcher).

**Require-cycle rule:** import the i18n instance from `@/i18n/i18n` (the file), not the `@/i18n` barrel, in any module the barrel transitively imports — notably `src/stores/locale.ts`. The barrel re-exports `use-translate.ts`, which imports the locale store, so importing the barrel back from the store creates a `i18n → use-translate → locale → i18n` cycle. (Same reason `locale.ts` imports `@/types/bible` directly rather than the `@/types` barrel.)

**`setLocale` is the single "language changed" seam** — it does more than set `i18n.locale`, and new language-dependent behavior belongs here rather than in a screen effect:

1. persists the locale (Zustand + AsyncStorage),
2. mirrors it to Supabase `user_metadata.locale` for auth emails (see Auth flow → send-email hook),
3. **re-points the reader's Bible translation to match the new language** (`syncReaderTranslation`).

Step 3 is **conditional on purpose**: it only swaps when the current translation's `lang` differs from the new UI locale, so a deliberate same-language pick (Almeida over BibliaLivre, or a Pro-tier translation) survives a language change. It writes `useReaderStore.setState({ translationId })` **directly instead of calling `setTranslation`**, because that action also resets to Genesis 1 — correct when the user picks a translation in the reader, wrong for a UI-language switch, which shouldn't cost them their reading position (all bundled translations share the 66-book/chapter numbering, so the position stays valid). `defaultTranslationForLocale` only returns free/bundled translations, so this can never move a non-Pro user onto a gated one. **The Home "verse of the day" needs no separate handling** — it resolves its text and localized reference label through `useVerse(translationId, …)`/`useBookName(translationId, …)`, so it follows this swap automatically; its `useMemo(…, [])` pins only _which_ verse was picked, which should stay stable across a language change.
