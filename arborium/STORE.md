# Arborium - store kit

Publisher: **Arborium App LLC** (Apple Team ID `WR3V9FHY3A`, Google Play account "Arborium App").
App ID / bundle ID: **`com.arborium.app`** (existing App Store record "Arborium App", ID 6474360529; version 2.0.0
replaces the old 1.49). Google Play package: **`com.arborium.trees`** (`com.arborium.app` is taken on Play).
Support e-mail: info@arborium.app. Free, no ads, no in-app purchases.

| Link | URL |
|---|---|
| Privacy policy | https://sbonholo.github.io/ArboriumApp/privacy.html |
| Support | https://sbonholo.github.io/ArboriumApp/support.html |
| Marketing | https://sbonholo.github.io/ArboriumApp/ |

## Listing

Text in `fastlane/metadata/` (Apple, en-US) and `fastlane/play/` (Google, en-US). Name "Arborium", subtitle
"Every tree is a treasure". Apple category Games > Adventure (secondary Casual). Google: Game > Adventure.
App Review contact: Simao Bonholo Silva, info@arborium.app (replaces the old contact). No sign-in.

## Questionnaire answers (general audience, not Kids / Families)

- **Apple age rating:** every content question *None*; no web access, no user-generated content, no messaging,
  no advertising; location is not shared with other users. Made for Kids: No.
- **Apple content rights:** shows OpenStreetMap map data (open data, attributed in the app).
- **Apple App Privacy:** Location > Precise Location: collected, used for App Functionality, not linked to the
  user, not used for tracking (positions go to OpenFreeMap, Overpass and Nominatim to draw the map, list mapped
  trees and name the street). Photos and everything else: not collected (stay on the device).
- **Google content rating (IARC):** Category: Game. All content questions no; users cannot interact or share
  content; shares the user's location with other users: no.
- **Google Data safety:** Location > Precise location: collected, not shared, for App functionality, required,
  encrypted in transit; no other data types. No account, so no account deletion.
- **Google target audience:** 13-15, 16-17 and 18+.
- **Google declarations:** sign-in: none needed. Ads: none. Advertising ID: not used. Government app: no.
  Financial features: none (Leaves have no money value). Health features: none.
- **Export compliance (Apple):** only exempt encryption (`ITSAppUsesNonExemptEncryption = NO`).

## Releasing

1. Copy `www/` from `sbonholo/ArboriumApp` `main` and set the store switches (see README).
2. Run **Arborium iOS**, then **Arborium Android** with *Upload* ticked.
3. Run **Arborium screenshots** when the screens change, then **Arborium listing**.
4. Review: **App Review** (`mode=submit`, bundle `com.arborium.app`) and **Play release**.
