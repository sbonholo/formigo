# Stud Rush: Tower Meltdown - store kit

Publisher: **Arborium App LLC** (Apple Team ID `WR3V9FHY3A`, Google Play account "Arborium App").
App ID / bundle ID: **`com.arborium.studrush`** (permanent once published).
Support e-mail: info@arborium.app. Free, no ads, no in-app purchases.

| Link | URL |
|---|---|
| Privacy policy | https://sbonholo.github.io/formigo/stud-rush/privacy.html |
| Support | https://sbonholo.github.io/formigo/stud-rush/support.html |

## Listing

Text lives in `fastlane/metadata/` (Apple: en-US, pt-BR, es-MX) and `fastlane/play/` (Google: en-US, pt-BR, es-419).
Name "Stud Rush: Tower Meltdown". Apple category Games > Action (secondary Casual). Google category Game > Arcade.

Listing rule: never use another company's product or brand names, or art that imitates them, in the title,
subtitle, keywords, description or screenshots.

## Questionnaire answers (general audience, not Kids / Families)

- **Apple age rating:** Cartoon or fantasy violence: *Infrequent/Mild* (cartoon climbers are knocked out by magma
  and embers, no blood). Everything else: *None*. All capability questions (web access, user-generated content,
  messaging, advertising): *No*. Expected 9+. Made for Kids: **No**.
- **Google content rating (IARC):** Category Game. Mild cartoon violence, no blood. No user interaction, no
  sharing of location, no purchases. Expected Everyone / PEGI 3 to 7.
- **Google target audience:** 13+ (general audience; keeps the app out of the Families program).
- **Apple App Privacy:** Data Not Collected.
- **Google Data safety:** No data collected, no data shared.
- **Ads:** No. **In-app purchases:** No.
- **Export compliance (Apple):** only standard encryption exempt from documentation
  (`ITSAppUsesNonExemptEncryption = NO` is set in Info.plist).

## Releasing

1. Copy `index.html` from `sbonholo/stud-rush` `main` to `www/index.html`.
2. Run **Stud Rush iOS** (first run registers the bundle ID; the App Store Connect app record is created once by
   hand: Apps > + > New App, bundle `com.arborium.studrush`, SKU `studrush`).
3. Run **Stud Rush Android** (the first .aab is uploaded by hand in the Play Console; later runs can tick *Upload*).
4. Run **Stud Rush listing** for text and screenshots.
5. TestFlight testers: **App Store Connect status** with `testers_for=com.arborium.studrush`.
6. Review: **App Review** (`mode=submit`) and **Play release**.
