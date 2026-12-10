# i18n & forms

Agent notes for `nascente-app/`.

## Forms

React Hook Form + Zod through `@hookform/resolvers`. Schemas live in `src/schemas/` (`login`, `register`, `forgot-password`, `reset-password`, `profile`) as **factory functions** (`createLoginSchema()`). Validation messages call `translate()`, so the locale has to be read when the schema is created, not at module load.

## i18n

- `src/i18n/` wraps `i18n-js`: `i18n.ts` (instance and `TxKeyPath`), `translate.ts` and `use-translate.ts`, with a barrel `index.ts`.
- `src/app/_layout.tsx` sets the initial locale from `getLocales()` with fallback enabled. The user's choice is persisted in `useLocaleStore` (`src/stores/locale.ts`, default `'pt'`), which sets `i18n.locale` on change and on rehydrate.
- Strings live in `src/i18n/translations/{en,es,pt}.ts`. **Add every key to all three.**
- **Auth emails are translated separately** in `supabase/functions/send-email/copy.ts`. A new language must be added in both places.

### Which translate to use

- **`useTranslate()`** in any component whose text must update on a language switch. It returns a closure keyed by the active locale. The per-locale identity is deliberate: with the bare `translate`, React Compiler memoizes `translate('const-key')` calls and the text goes stale until a reload. Don't simplify it.
- **Raw `translate()`** from `@/i18n` only where a live switch can't happen: module scope, Zod schema factories (recreated per render) and logged-out auth screens.

### Require cycle

In any module the `@/i18n` barrel transitively imports (notably `src/stores/locale.ts`), import `@/i18n/i18n` rather than the barrel. The barrel exports `use-translate`, which imports the locale store. For the same reason `locale.ts` imports `@/types/bible` directly.

### `setLocale` is the one "language changed" hook

New language-dependent behavior belongs here, not in a screen effect. It:

1. Sets the locale (persisted).
2. Sets `i18n.locale`.
3. Mirrors the locale to Supabase `user_metadata.locale`, as a best effort, for auth emails.
4. Calls `syncReaderTranslation`, which sets `useReaderStore.translationId` to `defaultTranslationForLocale(locale)` **only if** the current translation's `lang` differs.
   - A same-language pick (e.g. Almeida) survives a language change.
   - It writes `setState({ translationId })` directly rather than calling `setTranslation`, which would reset the reading position to Genesis 1. All bundled translations share the 66-book/chapter numbering.
   - The default is always a free translation, so a non-Pro user is never moved onto a gated one.
   - The Home verse of the day follows the swap on its own, because it resolves text through `useVerse(translationId, …)`.
