# Testing, CI & OTA

Detailed agent notes split out of `nascente-app/CLAUDE.md`. Read when working in this area. Paths are relative to `nascente-app/`. Cross-references like "see the X section" point to sibling files in this folder (`.docs/agents/`). A bare `.docs/<file>` usually means the repo-root product docs (`../.docs/`). The exceptions are `ota-updates.md` and `release-runbook.md`, which live in `nascente-app/.docs/`.

## Testing (Jest + RNTL)

Jest with **two projects** split by how much React Native runtime a test needs (`jest.config.js`). The split is the whole design: it keeps the logic that matters testable without dragging in the Unistyles/Reanimated/native-module stack.

- **`node`** — pure functions. Plain `node` environment, no `jest-expo` preset. Matches **`src/**/__tests__/**/*.test.ts`** (`.ts`, no `x`). Covers the sync merge helpers, Zod schemas, `aiCacheKey`, `toAppUser`, the `callAiGenerate` error mapper, and the RevenueCat predicates. Sub-second; put new pure logic here.
- **`hooks`** — anything needing `renderHook`, React Query, or a store that imports RN modules. Runs under `jest-expo`. Matches **`src/**/__tests__/**/*.test.tsx`** (`.tsx`). Covers `useIsPro`/`useTier`/`useProGate`, the auth identity seams, and `useAiGenerate`.
- **The file extension IS the project boundary** — `.test.ts` → node, `.test.tsx` → hooks. A pure test accidentally named `.tsx` silently pays the whole RN-preset cost; a hook test named `.ts` fails to resolve `react-native`.
- **No component/screen project, deliberately.** The UI is Unistyles 3 + Reanimated 4 + native `@expo/ui` views + gorhom sheets — RNTL rendering there is a mocking swamp with poor signal, and this codebase has repeatedly been bitten by RN-version-specific breakage in exactly those libraries (see the Reanimated section). Screen-level flows belong in **Maestro**, against the real native stack.

Shared test infrastructure lives in **`src/test-utils/`** (inside `src/` on purpose — the `@/*` alias, the ESLint config and `tsconfig.include` are all `src`-rooted, so utilities outside it lose type-checking and lint coverage):

- `setup-node.ts` / `setup-hooks.ts` — the two `setupFiles`. `setup-hooks.ts` mocks every native module with no JS fallback (RevenueCat, nitro/quick-crypto, expo-sqlite/secure-store/haptics, AsyncStorage) plus the app seams (`@/lib/supabase`, `@/lib/posthog`, `expo-router`). Defaults are **inert** (no-op / not-configured); tests override per-case.
- `query-wrapper.tsx` — `createQueryWrapper()`, an isolated `QueryClient` per test with retries off. Never reuse the app's `src/lib/query-client.ts` singleton in tests; its cache leaks across cases and makes them order-dependent.

Gotchas, each one a real failure hit while setting this up:

- **`@types/jest` must be listed in `tsconfig.json`'s `types`.** pnpm's non-hoisted layout keeps it out of the `node_modules/@types` directory TS scans by default, so `describe`/`it`/`expect` are unresolved even with the package installed.
- **Keep `jest` on the major `jest-expo` is built against** (currently `jest@30` + `jest-expo@58`). A mismatch makes the runtime call `jest-mock` APIs that don't exist (e.g. `clearMocksOnScope`) and every suite fails to run. Bump them together.
- **`transformIgnorePatterns` needs `(?!\.pnpm/)`.** pnpm resolves to `node_modules/.pnpm/<pkg>@<ver>/node_modules/<pkg>/…` — two `node_modules/` segments. The usual `node_modules/(?!pkg)` idiom matches at the outer one (where the next segment is `.pnpm`, not a package name), so every allowlisted package gets ignored anyway and ESM deps like `expo/virtual/env.js` blow up with `Unexpected token 'export'`. Prefixing `.*` does **not** help — it backtracks to the same position.
- **RNTL 14's `renderHook` is async.** `await` it; `rerender`/`unmount` are async too. Forgetting leaves `result` undefined and every assertion fails with the misleading "Cannot read properties of undefined (reading 'current')".
- **Seed Zustand state BEFORE `renderHook`, with a plain `setState`.** Wrapping pre-render seeding in `act()` detaches `result.current` (it becomes `null`). Only a store write made _while_ a hook is mounted needs `act`.
- **`setup-hooks.ts` makes React Query's `notifyManager` synchronous** (`notifyManager.setScheduler((cb) => cb())`). Without it, a query that settles near the end of a test notifies its observers _after_ the test body returns — a state update outside `act()`, logging "An update to HookContainer inside a test was not wrapped in act(...)". It's a **timing race: it shows up on CI and not locally**, and the suite passes either way, so it's easy to mistake for noise. Wrapping call sites in `act()` does **not** help — the update originates in React Query's scheduler (stack: `notifyManager.batchNotifyFn` → `forceStoreRerender`), not in test code. To reproduce a suspected instance locally, add `--detectOpenHandles`.


## OTA updates (planned — Hot Updater + Cloudflare)

`.docs/ota-updates.md` is the source of truth for the approved OTA architecture, rollout policy, security model, Cloudflare quotas, operations, and implementation phases. The plan uses **Hot Updater** (v1.0.7, all packages exact-pinned) with a dedicated **Cloudflare Worker + D1 + private R2** so OTA traffic and credentials remain isolated from Supabase and user data.

Implemented: `hot-updater.config.ts` (expo build adapter + fingerprint strategy + R2/D1 + local PEM signing + `apiKeys`/`insights`/`remoteConfig` plugins), the `@hot-updater/expo` config plugin in `app.json` (channel `production`, `publicKeyPath: ./keys/public-key.pem`), the client in `src/lib/hot-updater.ts` (module-scope `HotUpdater.init` + `insights()` + PostHog events; no-ops without `EXPO_PUBLIC_HOT_UPDATER_BASE_URL`/`_API_KEY`), the post-splash check via `useOtaUpdate(splashDone)` in `root-navigator.tsx`, `fingerprint.json`, `keys/` (private key gitignored), and the manual `.github/workflows/ota-ios.yml` (reuses ci.yml, protected `production` environment, signing key under `RUNNER_TEMP`). Still pending: Cloudflare provisioning (`.env.hotupdater`), GitHub secrets, a release binary embedding the public key + fingerprint, and device validation.

Key constraints: use the **fingerprint** strategy (never app-version targeting), require RSA-SHA256 bundle signing, initialize/check only after the app is usable so network failure cannot block offline reading, stage normal updates for the next cold launch, and ship through a manually triggered CI-gated workflow with QA → 5% → 25% → 100% rollout. Native dependencies/config, Expo/RN upgrades, permissions, entitlements, signing-key rotation, and material feature changes still require a store binary.

Start on **Cloudflare Workers Free** while the user base is small. Monitor Worker requests/CPU, D1 reads/writes, and R2 operations/storage; upgrade before expected traffic crosses a hard daily limit, after sustained ~70% utilization, after any quota-related incident, or when paid overage behavior is needed. Recheck Cloudflare's current limits/pricing before changing plans.

## CI

`.github/workflows/ci.yml` — runs **typecheck → lint → test** on push to `main` and on PRs targeting it. Also exposes `workflow_call` so the planned OTA-update pipeline can reuse it as a gate rather than duplicating the steps. `concurrency` cancels superseded runs on branches but never on `main`.

Gotchas, each hit for real:

- **Install pnpm before `setup-node`** (via `pnpm/action-setup`), or `cache: pnpm` can't resolve the store path.
- **`package.json` must carry a `packageManager` field** (e.g. `"pnpm@12.28.0"`). `pnpm/action-setup` reads the version from an explicit `version:` input or that field, and nothing else (not `engines.pnpm`, not `devEngines.packageManager`). Without it CI fails with "No pnpm version is specified".
- **Keep the action majors current for their Node runtime.** GitHub is retiring the Node 20 that older action majors bundle (forced to 24 from 2026-06-02, removed 2026-09-16); any action still declaring `using: node20` prints "Node 20 is being deprecated" on every run — visible in the `Post <step>` cleanup steps even when the job succeeds. Pinned at `checkout@v7` / `setup-node@v7` / `pnpm/action-setup@v6`, all `using: node24`. **This is the runtime executing the actions, NOT the project's Node** — that's `.nvmrc` + `engines.node`, and `ACTIONS_ALLOW_USE_UNSECURE_NODE_VERSION` (the escape hatch the warning suggests) would move the wrong direction. Note `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` does not silence the warning either — only a bumped action major does.
