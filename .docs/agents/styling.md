# Styling, Reanimated & Expo UI

Agent notes for `nascente-app/`. Read before changing themes, styles, animations or native UI.

## Unistyles setup

- `src/theme/config.ts` calls `StyleSheet.configure` and registers the themes and breakpoints through module augmentation. `src/index.ts` imports it once, before the router entry.
- **Themes:** `light`, `dark` and `sepia` (sepia reuses the light shadows). Each theme is built from shared tokens plus its own `colors` (`colors.ts`) and `shadows` (`shadows.ts`).
  - The shared tokens are `font`, `typography`, `spacing`/`gap`, `radius`, `zIndex`, `opacity`, `motion` and `highlights`.
  - To add a token, put it in its file in `src/theme/` and wire it into `sharedTokens` or the per-theme objects in `config.ts`.
- **Style API:** style with `StyleSheet.create((theme) => ({...}))` from `react-native-unistyles`, never from `react-native`.
  - Read colors from `theme.colors.semantic.*` (`bgPrimary`, `bgSecondary`, `bgTertiary`, `textPrimary`, `textSecondary`, `accent`, `accentSubtle`, `danger`, …). The flat shadcn-style aliases on the colors object are legacy.
  - Never hardcode values; read them from `theme`.
- **The Babel plugin is mandatory.** `babel.config.js` registers `react-native-unistyles/plugin` (`root: 'src'`). Without it, `UnistylesRuntime.setTheme()` only applies after a reload.
  - It must run before React Compiler. Compiler stays inside `babel-preset-expo` (`experiments.reactCompiler` in `app.json`) and Unistyles is a top-level plugin, and Babel runs top-level plugins first.
  - Never also add `babel-plugin-react-compiler`.
  - After editing `babel.config.js`, run `pnpm start -c`.

## Theme reactivity on non-Unistyles surfaces

The plugin only processes components imported from `react-native`. Anything else keeps its first-render colors unless you use one of these patterns:

- **SafeAreaView:** always import it from `@/components/atoms`. It is a `withUnistyles` wrapper over `react-native-safe-area-context`.
- **Color props on leaf components** (lucide icons, `ActivityIndicator`): `const ThemedX = withUnistyles(X, (theme) => ({ color: theme.colors.semantic.Y }))` at module scope (see `BackButton`, `ChapterNavBar`).
  - For state-dependent props, use `uniProps` per instance.
  - Use `useUnistyles()` only where `withUnistyles` can't work.
- **Navigator options, NativeTabs, Expo UI and native views:** use `const themeName = useThemeStore((s) => s.theme)` and `UnistylesRuntime.getTheme(themeName)`, then pass plain values.
  - A bare store subscription isn't enough. React Compiler memoizes `styles.X` as stable, so the colors have to be real dependencies.
- **Never wrap Reanimated-driven components with `withUnistyles`.** This means gorhom `BottomSheet` and pressto `PressableScale` (used by `Button`, `Card`/`PressableCard`, `StudyCard`, `PlanDayRow`, `ThemePreviewCard`, `LanguageOption`, `TranslationOption`).
  - If one of them needs themed values, derive plain objects with the theme-name pattern above (see `VerseActionSheet`, the AI sheets, `StudyCard`).

## Reanimated rules

- **Never read `.value` or `.get()` of a shared value in a render body.** Read it only inside worklets (`useAnimatedStyle`, `useDerivedValue`, animation callbacks, gesture handlers).
  - Breaking this causes the "Reading from 'value' during component render" warning. Derive the render-time value from props or state instead.
  - The Metro log's component stack names the offending component.
- **Never give a Unistyles `styles.X` to `Animated.*` or to `PressableScale`.** It throws `[Reanimated] Invalid value for "unistyles_<hash>": an empty object is not a valid style value`.
  - The cause: the Unistyles Babel plugin adds a `unistyles_<hash>` marker that stays `{}` on non-Unistyles surfaces. This contradicts the Unistyles docs.
  - `StyleSheet.flatten` keeps the marker, so it doesn't help.
  - **Fix:** use a plain module-level `const` (with raw tokens from `@/theme/*`), or build plain objects from `UnistylesRuntime.getTheme(themeName)`. Examples: `SplashScreen`, `AnimatedSun`, `ShineButton`, `WelcomeHeader`, `credits.tsx`.
  - `Button` strips the marker from a caller's `style` with `toPlainStyle`, so callers may pass Unistyles styles to `Button`.
  - Prefer `Button`/`PressableCard` over a bare `PressableScale`.
- **To animate SVG attributes**, use `Animated.createAnimatedComponent(Circle)` with `useAnimatedProps` (see `WelcomeHeader`'s twinkling stars).

## Fonts

- Reader fonts are the variable `Literata` and `Source Serif 4` plus `Lato`, which has only weight 400. They are registered through the `expo-font` plugin in `app.json`.
- **Reference them by family name** (`'Literata'`, `'Source Serif 4'`, `'Lato'`), never by PostScript name (`'Literata-Regular'`). A PostScript name pins the font to its static instance and `fontWeight` silently stops working.
- Before wiring up a new font, read the family name from its name table.
- Font changes need a native rebuild.

## Expo UI (`@expo/ui`)

Expo UI renders native controls: SwiftUI on iOS (with liquid glass) and Jetpack Compose on Android. It needs a dev build, and its components are not Unistyles surfaces, so use the theme-name pattern above.

- **`Slider`** (atom) uses `@expo/ui/community/slider` with a step-index API (`steps`/`value`/`onChange`).
  - `minimumTrackTintColor`/`thumbTintColor` take the accent.
  - **`maximumTrackTintColor` = `bgTertiary` is required on Android**; otherwise Material uses purple.
  - Used by `FontSizeSlider` and the AI-plan day count.
- **`SegmentedControl`** (molecule) uses `@expo/ui/community/segmented-control` with the API `{ segments, value, onChange }`.
  - iOS ignores `tintColor`, so pass `appearance` (`dark` for the dark theme, else `light`).
  - `tintColor` = `accentSubtle`.
  - Used by the Study filter and the `AiExplainSheet` mode toggle.
- **Prefer the `@expo/ui/community/*` drop-ins** for standalone controls: they wrap themselves in the right `Host`. Universal components render without a `Host` and fail to lay out.
- **`Switch`** (atom) uses the universal `@expo/ui` `Switch`, wrapped once in `<Host matchContents>` with a theme-driven `colorScheme`/`seedColor`. It is the profile screen's view/edit toggle.
- **`SettingsGroup`** (molecule folder: `.ios.tsx`, `.android.tsx`, base `.tsx`, `.types.ts`) is the native grouped list for the Settings body.
  - Items are `{ type: 'picker' | 'nav', … }`, grouped into `sections`.
  - Current rows: Language and Theme (pickers), Text size, Credits and Support (nav). The Notifications row is commented out.
  - One `Host` wraps the whole group.
  - **iOS:**
    - Built from a swift-ui `Form` (`listStyle('insetGrouped')`) and a swift-ui `Picker` with `label`.
    - `scrollContentBackground('hidden')` plus a transparent `Host` lets the RN `bgSecondary` show through.
    - `listRowBackground(bgPrimary)` sets the row color.
    - Nav rows are a plain `Button` containing `HStack(label, Spacer, value, chevron.right)`.
  - **Android:**
    - No universal `Picker` (its anchor can't be themed) and no `FieldGroup` (fixed Material colors).
    - Instead the list is built from themed Compose `Column`s (`bgSecondary` around rounded `bgPrimary` cards) with `DropdownMenu` + `DropdownMenuItem` pickers.
    - **Every Compose `Text` needs an explicit `color`.**
    - Nav rows use a `'›'` glyph.
  - `SettingsRow`/`SettingsList` are no longer used by Settings.

## Native tabs

`src/app/(tabs)/_layout.tsx` uses `NativeTabs` from `expo-router/native-tabs`, which renders the system tab bar: UIKit with liquid glass on iOS, Material on Android. It needs a dev build.

- **Icons:** `<NativeTabs.Trigger.Icon sf={…} md={…} />` (SF Symbols / Material Symbols). Pass `{ default, selected }` to get a filled selected icon.
- **Theme-driven props** come from `UnistylesRuntime.getTheme(themeName)`:
  - `tintColor` = accent.
  - `iconColor` and `labelStyle` = textSecondary.
  - `backgroundColor`.
  - `indicatorColor` = accentSubtle; Android's default pill ignores the theme.
- **The tab bar chrome is themed only through `unstable_nativeProps`.** On iOS, expo-router drops the appearance props (`backgroundColor`, `iconColor`, …), so the bar followed the OS scheme and flickered.
  - `colorScheme: isDark ? 'dark' : 'light'` forces the bar to the app theme.
  - `nativeContainerStyle: { backgroundColor: bgPrimary }` gives it an opaque fill.
  - `disableTransparentOnScrollEdge` stops the standard ↔ scroll-edge appearance swap.
  - Keep the `ThemeProvider` (in the tabs layout and the root navigator) for screen backgrounds.
  - Never drive these from `useColorScheme()`, which returns the OS scheme.
- Also set: `minimizeBehavior="onScrollDown"`.
- **`NativeTabs` keeps every tab mounted.** Effects that fire on mount or when data is ready must also check `useIsFocused()`.
