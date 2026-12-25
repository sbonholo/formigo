# Marombinha (store apps)

Native shell (Capacitor) for **Marombinha**, the gym-life Tamagotchi game. The game code lives in the
private repo `sbonholo/Gymgosh`; this folder only packages it for the App Store and Google Play under
Arborium App LLC.

- App ID / bundle ID: `com.arborium.marombinha`. Portrait. Language: Portuguese (Brazil).
- Build: `tools/web-build.sh` downloads the store build (`VITE_STORE_BUILD=1`, see Gymgosh
  `src/config/build.ts`) that Gymgosh's Pages deploy publishes at `sbonholo.github.io/Gymgosh/store/`,
  into `www/` (not committed). No token: same code already public on the website. Videos stream from
  `sbonholo.github.io/Gymgosh` so the app stays about 70 MB.
- iOS: `.github/workflows/marombinha-ios.yml` (TestFlight). Android: `marombinha-android.yml` (signed AAB,
  optional Play internal upload). Artifacts are kept 1 day: this repo is public.
- Legal pages: `legal/` published at `sbonholo.github.io/formigo/marombinha/`.
- Rating 13+ (14 in Brazil): the store build has no Clandestino tab, no GLP-1 or diuretic, no real-money packs, guest account deletion
  in Ajustes, Report/Block in the Community.
