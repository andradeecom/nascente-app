# Auth (Supabase)

Agent notes for `nascente-app/`. Read before changing sign-in, sign-up, profile, account deletion or auth emails.

## Layers

- Screens (`src/app/(auth)/*`, `src/app/onboarding/account/*`) → `src/hooks/use-auth.ts` (React Query mutations plus Zustand writes) → `src/lib/supabase.ts`. There is no separate auth service: the Supabase SDK is the service layer.
- **`src/lib/supabase.ts`** creates the single client:
  - Session storage is `AsyncStorage` with `storageKey: AUTH_STORAGE_KEY` (`'nascente-auth'`), pinned so logout can purge by prefix.
  - Options: `autoRefreshToken`, `persistSession`, `detectSessionInUrl: false`, `flowType: 'pkce'`.
  - It calls `install()` from `react-native-quick-crypto` first. Hermes has no `crypto.subtle`, and without it PKCE falls back to `plain`.
  - quick-crypto's config plugin needs `expo-build-properties` installed. Without it you get a confusing `INVALID_PLUGIN_IMPORT` error.
- **`useAuthStore`** (`src/stores/auth.ts`) holds `user: AppUser`, `isAuthenticated` and `isHydrated`.
  - `hydrate()` (from `useHydrate`, called by the root navigator) runs `getSession()` once and then subscribes to `onAuthStateChange`.
  - The store also binds the RevenueCat and PostHog identity (`syncRevenueCatIdentity`, `syncPostHogIdentity`). Each has a synchronous last-user-id guard so a token refresh doesn't re-identify.
  - Mutations still call `setAuth` in `onSuccess` so the UI updates right away.
- **`AppUser`** (`src/types/auth.ts`, mapped by `toAppUser()`) flattens `user_metadata` into `id`, `email`, `firstName`, `lastName` and `profileImageUrl`.
- **Auth doesn't gate routing.** Guests reach `(tabs)`, and the `(auth)` screens (`login`, `register`, `forgot-password`, `reset-password`, `confirm-email`, each with a nested Stack) are pushed on top. The group name doesn't appear in URLs (`router.push('/login')`).

## ⚠️ Auth screens exist in two copies: change both

- The root copy is `src/app/(auth)/{login,register,forgot-password}/`. The onboarding copy is `src/app/onboarding/account/{login,register,forgot-password}/`.
- Both use the same cards (`LoginCard`, `RegisterCard`, `ForgotPasswordCard`) but have **separate screen hooks**. Any handler change must go into all four login/register hooks.
- They differ only in where they go on success:
  - **Root:** `goToApp()` calls `router.dismissTo('/(tabs)/settings')` when it can dismiss, otherwise `router.replace('/(tabs)/settings')`. It uses `dismissTo` rather than `dismissAll`, because `dismissAll` only pops the nested `(auth)` stack.
  - **Onboarding:** goes to `/onboarding/welcome`.
- **Detecting a user cancel:**
  - Google: the message `'Google sign-in was cancelled'`, which must match the `throw` in `useGoogleLogin`.
  - Apple: `error.code === 'ERR_REQUEST_CANCELED'`. Follow the Apple pattern for new providers.
- To check parity, grep `handleGoogle|handleApple|useAppleLogin|useGoogleLogin` across `src/app`.

## Providers

- **Email:** `useLogin`/`useRegister` call `signInWithPassword`/`signUp`, map the result with `toAppUser`, then `setAuth` and `queryClient.setQueryData(authKeys.me, user)`.
  - **Email confirmation is on.** `signUp` returns `{ user, needsConfirmation: data.session === null }`. On success, the register screens swap `RegisterCard` to a "check your email" state instead of signing in.
- **Google:** the native dialog comes from `@react-native-google-signin/google-signin` (configured at module load from `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`), then `signInWithIdToken({ provider: 'google' })`.
  - `webClientId` is the token audience on both platforms. Android matches by package and SHA-1, so `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` is intentionally unused.
  - The iOS setup needs `iosUrlScheme` in the `app.json` plugin config.
  - Supabase's Google provider needs "Skip nonce checks" enabled.
- **Apple** (iOS only; the `SocialButton` is gated on `Platform.OS === 'ios'` inside the cards): `expo-apple-authentication` `signInAsync` (FULL_NAME + EMAIL) → `signInWithIdToken({ provider: 'apple' })`.
  - Apple sends `fullName` **only on the first sign-in**, so `useAppleLogin` writes it to `user_metadata` with `updateUser`.
  - Supabase Apple provider settings:
    - Client IDs = `com.andradee.nascenteapp,com.andradee.nascenteapp.signin` (bare bundle ID, no `TeamID.` prefix).
    - "Allow users without an email" = OFF.
  - **The OAuth secret key is an ES256 JWT, not the `.p8` file.** Generate it with `../.docs/apple-secret.mjs`.
  - Apple caps the secret at 6 months; the current one expires **2027-01-15**. Never commit the `.p8` or the token.
- **`useMockLogin`** (`__DEV__` only) writes a hardcoded `AppUser` straight to the store and cache. Use the same pattern for any other dev shortcut.

## Deep links (PKCE)

- Under the implicit flow, Supabase puts tokens and errors in the URL **fragment**, and expo-router drops fragments. PKCE links instead carry `?code=…` or `?error=…&error_code=…&error_description=…`.
- `resolveAuthLink(params)` (`src/lib/auth-link.ts`) exchanges the code with `exchangeCodeForSession()` or returns the error.
- **Callback routes:**
  - `(auth)/confirm-email/` resolves the link. On success it goes to `router.replace('/(tabs)')`; on error it shows `AuthLinkErrorView` and then `/login`.
  - `(auth)/reset-password/` resolves the link and then shows `ResetPasswordCard`. `useResetPassword` calls `updateUser({ password })` and then goes to `/login`. On error it goes to `/forgot-password`.
- **A PKCE code can be exchanged only once.** Depend on the scalar params (`code`, `error`, `error_code`, `error_description`) and keep a `resolvedRef` guard. `useLocalSearchParams` returns a new object every render.
- Never silence `exhaustive-deps` here. A disable comment makes React Compiler skip the component.
- Redirect URLs are `nascenteapp://confirm-email?locale=…` and `nascenteapp://reset-password?locale=…`.
- `src/app/+not-found.tsx` is the catch-all for unmatched routes.

## Auth emails (`supabase/functions/send-email/`)

- The function is a Supabase **Send Email Auth Hook**. It renders per-locale emails with React Email and sends them through Resend. Rationale and deploy steps: `../.docs/email-delivery.md`.
- **Files:** `index.ts` (verify, pick locale, build URL, render, send), `AuthEmail.tsx` (template) and `copy.ts` (strings plus `resolveLocale()`; the only file to edit to reword an email or add a language).
- **Locale resolution:** the `?locale=` on the redirect URL first, then `user_metadata.locale`, then `pt`.
  - `useRegister` and `useForgotPassword` both add `?locale=`. Forgot-password runs signed out, so metadata can't be relied on.
  - `useRegister` also stores `locale` in `user_metadata`, and `setLocale` updates it as a best effort.
- **A non-2xx response blocks the auth action.** Supabase has no fallback mailer. Unhandled action types must return 200.
- **Deploy with `--no-verify-jwt`.** The real gate is the Standard Webhooks signature, checked over the raw `text()` body.
- The link is built by the function: `{SUPABASE_URL}/auth/v1/verify?token=…&type=…&redirect_to=…`.
- Email copy lives here, not in `src/i18n`. A new locale must be added in both places.

## Profile (`src/app/(tabs)/settings/profile/`)

- The screen has a view mode (avatar, name, email, sign out, change password, delete account) and an edit mode (name and photo), toggled by the `Switch` in `ScreenHeader`'s `right` slot.
- `useUpdateProfile` writes `firstName`, `lastName` and `profileImageUrl` to `user_metadata` with `updateUser({ data })`. Names are validated by the zod factory in `src/schemas/profile.ts`.
- **Email can't be changed in the app.**
- **Change password:** `ChangePasswordModal` → `useResetPassword` (`updateUser({ password })`).

### Avatar upload (`src/lib/avatar-storage.ts`)

- **Flow:**
  1. Pick with `expo-image-picker`.
  2. Show a local preview.
  3. On save, `uploadAvatar(localUri, previousUrl)` runs.
- **Processing:** `processAvatarImage` resizes to a 512 px square JPEG (`expo-image-manipulator`), which also normalizes HEIC. The picker's `quality` doesn't reduce dimensions, and the bucket limit is 5 MB.
- **Storage path:** `<uid>/avatar-<timestamp>.jpg`. The `<uid>` comes from the live session to satisfy RLS. The file is read into an `ArrayBuffer` with `expo-file-system`'s `File`.
- **Bucket `avatars`:** public-read. Insert, update and delete are restricted to the `<uid>/` folder.
  - There is also an owner-scoped SELECT policy (`avatars_select_own_for_delete`, with `not storage.allow_only_operation('object.list')`) so delete works without allowing listing.
- **Never pass `upsert: true`.** It triggers a preflight SELECT; the timestamped path never collides anyway.
- **The old object is deleted only after the new upload succeeds**, and failure is tolerated.
  - ⚠️ Without a SELECT policy, `remove()` returns 200 and deletes nothing. A null error does not prove the delete happened.
  - Direct SQL deletes on `storage.objects` are blocked by `protect_delete()`.
- `pathFromPublicUrl` lives in `src/lib/avatar-url.ts`, free of native imports, so node tests can cover it. It returns `null` for non-bucket URLs (e.g. Google/Apple avatars), so a foreign avatar URL is never passed to `remove()`.

## Logout & account deletion

- **`useLogout`:**
  1. Clears the auth store and the whole query cache, and clears the user's sync cursors.
  2. Calls `supabase.auth.signOut()` as a best effort.
  3. Resets the RevenueCat and PostHog identity, after capturing `signed_out`.
  4. **Removes every AsyncStorage key that starts with `AUTH_STORAGE_KEY`.** This step guarantees that a failed or offline sign-out can't leave a token behind.
- **`useDeleteAccount`** is required by App Store Guideline 5.1.1(v). It is a Ghost button on the profile screen that opens a destructive `AppModal` confirm.
  1. It calls `callDeleteAccount()` (`src/services/delete-account.ts`), i.e. the `delete-account` Edge Function, which is deployed **with** `verify_jwt`.
     - The function takes the user id from the verified JWT.
     - It removes the user's `avatars/<uid>/` files first, because storage doesn't cascade.
     - It then calls `auth.admin.deleteUser(id, false)`, which cascades to every user table.
  2. Only after the server succeeds, it calls `purgeUser(userId)` on the highlights, bookmarks, notes, plan-enrollments and plan-completions stores. This is a hard delete, not a tombstone.
  3. It captures `account_deleted` and then reuses `useLogout`.
  - The device-wide reading-progress store is **not** purged.
  - On success the screen shows a toast and goes to `router.replace('/(tabs)')`.
