# Catch the Charm

3D hide-and-seek game: wade through a giant breakfast bowl, find the hidden charms, dress up Tuck.
One web page (`www/index.html`, Three.js built in, no network), packaged for iOS and Android with Capacitor.

- App ID / bundle ID: `com.arborium.catchthecharm`, publisher Arborium App LLC, version 1.0.0
- Workflows (run by hand): `catch-the-charm-ios` (TestFlight), `catch-the-charm-android` (signed bundle, optional
  Play internal testing), `catch-the-charm-listing` (store text and pictures). None of them submits for review.
- Privacy: `legal/privacy.html`, published at https://sbonholo.github.io/formigo/catch-the-charm/privacy.html by `web.yml`, linked from the Charm book and both listings.
- Support link: the shared Arborium App page.
- Android Back: `MainActivity` asks `window.charmBack()`, which closes the open card or pauses the game.
- Saves in `localStorage` (`catch-the-charm-v1`). The app carries no personal names.
