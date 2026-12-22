# Formigo: Ant Colony

Pedro's jungle ant-colony game, published by Arborium App LLC for the web, iPhone/iPad and Android.

- `www/` is the whole game (one HTML file plus `i18n.js` for English, Portuguese and Spanish; local fonts, no network calls). New on-screen text goes through `tr()` and needs a row in `i18n.js`. Edit `www/index.html`, then run `npx cap sync`.
- `www/share-kit.js` opens the phone's share sheet: a Share button on the start screen, result pictures (`shareWin`) on win menus and a small pill after an achievement. No tracking and no reward for sharing.
- `ios/` and `android/` are the Capacitor app shells (app ID `com.arborium.formigo`).
- `.github/workflows/` builds signed apps in the cloud: no Mac needed.
- `STORE.md` has the store setup steps, listing text (EN and PT-BR) and questionnaire answers.
- `brand/` has the mascot, icon and splash sources; `store/` has screenshots, icons and the Play feature graphic.

Play locally: `npm run serve`, then open http://localhost:8765.
