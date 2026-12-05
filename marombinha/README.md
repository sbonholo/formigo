# Marombinha (store apps)

Native shell (Capacitor) for **Marombinha**, the gym-life Tamagotchi game. The game code lives in the
private repo `sbonholo/Gymgosh`; this folder only packages it for the App Store and Google Play under
Arborium App LLC.

- App ID / bundle ID: `com.arborium.marombinha`. Portrait. Language: Portuguese (Brazil).
- Build: `tools/web-build.sh <gymgosh checkout>` makes the store build (`VITE_STORE_BUILD=1`, see
  Gymgosh `src/config/build.ts`) into `www/` (not committed). Videos stream from
  `sbonholo.github.io/Gymgosh` so the app stays about 70 MB.
- iOS: `.github/workflows/marombinha-ios.yml` (TestFlight). Android: `marombinha-android.yml` (signed AAB,
  optional Play internal upload). Both need the `GYMGOSH_READ_TOKEN` secret (fine-grained token,
  Gymgosh only, Contents read-only). Artifacts are kept 1 day: this repo is public.
- Legal pages: `legal/` published at `sbonholo.github.io/formigo/marombinha/`.
- Rating target 12+: the store build has no Clandestino tab, no real-money packs, guest account deletion
  in Ajustes, Report/Block in the Community.
