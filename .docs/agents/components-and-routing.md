# Components, routing & navigation

Agent notes for `nascente-app/`. Read before changing components, routes or screens.

## Component layers (atomic design)

`src/components/{atoms,molecules,organisms}/`. Each folder has an `index.ts` barrel with named re-exports. Add new components there.

- **atoms:** primitives such as `Text`, `Button`, `Input`, `Divider`, `Avatar`, `ProBadge`, `SafeAreaView`, `Slider`, `Switch`, `BrandIcons` and `TabIcons`.
  - Atoms own their style variants, e.g. `Button` takes `variant` (`BUTTON_VARIANTS`: Primary, Ghost, Destructive, Pro, …) and `size`.
  - `TabIcons` is exported but not used by the tab bar, which uses native SF/Material symbols.
  - `Picker.tsx` only exports the `PickerOption` type.
- **molecules:** small compositions such as `Card`/`PressableCard`, `InputField`, `SocialButton`, `SettingsGroup`, `SettingsRow`, `OnboardingStepHeader`, `BackButton`, `AppModal`, `KeyboardAwareScreen`, `SegmentedControl`, `ChapterNavBar`, `ThemePreviewCard`, `LanguageOption`, `TranslationOption` and `PlanOption`.
- **organisms:** screen sections such as the auth cards, `ScreenHeader`, plan cards, `ProLockCard`, `VerseActionSheet`, the AI sheets, `UpsellModal`, `NoteEditorModal`, `PlanDayCompleteModal`, `ChangePasswordModal`, `Paywall`, `StudyCard` and `StudyEmptyState`.
- **Screens** (`src/app/**`) hold the logic (handlers, mutations) and leave presentation to organisms.

### Reuse rules

- **Tappable icon+label actions use `Button`**, not raw `Pressable`/`TouchableOpacity`. For example, use `variant={BUTTON_VARIANTS.Ghost}` with `icon`/`iconPosition`.
  - Wrapping a `PressableCard`/`PressableScale` around inner pressables makes the outer gesture swallow inner taps.
  - For two or more actions, build an array (`{ key, onPress, label, icon }[]`) and `.map()` it to `Button`s (see `VerseActionSheet`, `VerseOfTheDayCard`).
- **Use the `Card`/`PressableCard` molecules** for surfaces instead of one-off styled `View`s. The auth cards use `Card` and override its padding, radius and shadow via `style`.
- **`AppModal`** (molecule) is the shell for every centered dialog: a dimmed backdrop, an optional close X, and the `showClose`/`dismissOnBackdrop` props.
  - It wraps its content in its own `GestureHandlerRootView`. An RN `Modal` renders outside the root gesture-handler view, so gesture-handler pressables inside it, including every `Button` (pressto `PressableScale`), get no touches. **Never put a `Button` inside a bare RN `Modal`.**
  - It also wraps the card in keyboard-controller's `KeyboardAvoidingView`.
  - `UpsellModal`, `NoteEditorModal`, `PlanDayCompleteModal`, `ChangePasswordModal` and the confirm dialogs are all built on it.
- **Slide-up sheets use `@gorhom/bottom-sheet`** (see `VerseActionSheet`, `AiExplainSheet`, `ChapterSummarySheet`, `AiDevotionalSheet`, `AiPrayerSheet`).
  - They open and close from a `visible` prop that calls `expand()`/`close()` on a ref.
  - Every sheet must force-close on blur with `useFocusEffect(() => () => sheetRef.current?.close())`.
  - They need the root `GestureHandlerRootView` in `src/app/_layout.tsx`.
- **`KeyboardAwareScreen`** (molecule) wraps keyboard-controller's `KeyboardAwareScrollView` with `keyboardShouldPersistTaps="handled"`, `keyboardDismissMode="interactive"` and `bottomOffset={24}`.
  - Use it for any scrollable screen with inputs. It needs the root `KeyboardProvider`.
- **`BackButton`** is a floating chevron that renders `null` when `router.canGoBack()` is false. The auth screens use it.
- **`ScreenHeader`** (back chevron, centered title, optional `right` slot) is the header for every in-app screen. Stacks set `headerShown: false`, because the native nav header isn't a Unistyles surface.
- **Pro gating:**
  - `ProLockCard` is the Pro-lock card. Drive its CTA from `useProGate().openPro(source)` and pass `requiresAccount` to its `hint`.
  - `SignInPromptCard` is legacy.
  - `ProCtaCard` is kept but not rendered.
- `LoginFooter` renders static, non-tappable privacy/terms/support captions on the login screen. Only `RegisterCard` (and the paywall) link to the terms and privacy URLs (`EXPO_PUBLIC_TERMS_URL` / `EXPO_PUBLIC_PRIVACY_URL`).
- `Button` does not forward refs. Attach measurement refs (tour targets) to a wrapping `View`.

## Root layout & navigation

- **`src/app/_layout.tsx`:**
  - Sets the initial i18n locale from `getLocales()`.
  - Calls `configureRevenueCat()` and `configurePostHog()` at module scope.
  - Holds the native splash.
  - Nests the providers: `GestureHandlerRootView` → `SafeAreaProvider` → `KeyboardProvider` → pressto `PressablesConfig` → `QueryClientProvider` → `PostHogProvider` (`autocapture={false}`) → `PostHogErrorBoundary` → `TourGuideProvider` → `RootNavigator` + toast + `TourGuideOverlay`.
  - The toast lives in its own `ToastWithInsets` component, so async safe-area updates don't re-render the root during mount.
- **`src/navigator/root-navigator.tsx`:**
  - Runs `useHydrate()` (auth, theme and onboarding stores), `useSync()`, `useAnalytics()` and `useOtaUpdate(splashDone)`.
  - Renders `null` until hydration finishes, then the animated `SplashScreen`, then a single `Stack`.
  - **There is one `Stack` with two `Stack.Protected` groups.** One is gated on `shouldShowOnboarding` (`FORCE_ONBOARDING || !hasCompleted`) and shows `onboarding`. The other shows `(tabs)`, `(auth)` and `paywall` (a modal). Swapping whole Stack trees confused Expo Router's persisted state.
  - Auth never swaps the navigator, so guests reach `(tabs)` and screens navigate explicitly after sign-in.
  - Wraps everything in `ThemeProvider` (dark → `DarkTheme`, else `DefaultTheme`) so native screen backgrounds follow the app theme.
- **Tabs** (`src/app/(tabs)/_layout.tsx`): `NativeTabs`, in the order home (`index.tsx`), reader, plans, study, settings. See `styling.md` → Native tabs.

## Route folders with co-located logic

- Once a screen has real logic, turn `foo.tsx` into `foo/index.tsx` (UI only) plus `foo/use-foo-screen.ts` (the hook). Both use default exports.
- Move a hook to `src/hooks/` only when more than one screen uses it.
- **`(tabs)` registers every file directly inside it as a tab.** For that reason:
  - Home's logic lives in `src/hooks/use-home-screen.ts`.
  - `reader/`, `plans/`, `study/` and `settings/` each have a nested `Stack` `_layout.tsx`, so their hooks and sub-routes (`plans/[planId]/`, `plans/create/`, `settings/profile/`, `settings/credits.tsx`, `settings/text-size.tsx`) are safe.
  - The `(auth)` and `onboarding` folders sit under a Stack and are unaffected.

## Onboarding

Route `src/app/onboarding/` is mounted only while onboarding isn't complete (`useOnboardingStore.hasCompleted`). Each step is a route folder with its own hook, and most steps use `OnboardingStepHeader` (progress dots + back).

`index.tsx` language (1) → `translation/` (2) → `preferences/` (3) → `account/` (4) → [`account/register` | `account/login` | `account/forgot-password`] → `welcome/` → app

- **account:** "Criar conta" pushes the onboarding register screen. "Usar sem conta" pushes `welcome` as a guest.
- **account/{register,login,forgot-password}:** reuse the root auth cards, but their hooks redirect to `/onboarding/welcome` (see `auth.md` → two parallel copies).
- **welcome:** an animated sunburst (`AnimatedSun`, `ShineButton`). Its single CTA calls `complete()` and then `router.replace('/(tabs)')`. `complete()` runs only here, so the onboarding stack stays mounted until the end.
