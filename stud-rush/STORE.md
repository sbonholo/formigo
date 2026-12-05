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

- **Apple age rating:** Cartoon or fantasy violence: *Infrequent* (cartoon climbers are knocked out by magma
  and embers, no blood). Everything else: *None*. All capability questions (web access, user-generated content,
  messaging, advertising): *No*. Result: 9+ (12+ in Brazil and Vietnam, ALL in Korea). Made for Kids: **No**
  ("Not Applicable").
- **Apple content rights:** does not contain, show or access third-party content.
- **Apple price and availability:** free, all countries and regions. Release: automatically after approval.
- **Google content rating (IARC):** Category Game. Violence against humans: yes, in a fantastical setting,
  childlike style, unrealistic reactions, often shown from a distance, no blood, no war setting, no defenceless
  victims, no dark overtones. Everything else: no (fear, sexuality, gambling, language, substances, crude humour,
  purchases, user interaction, location sharing). Result: ESRB Everyone 10+ (Fantasy Violence), PEGI 3, USK 6,
  Brazil all ages, Australia PG. Contact e-mail info@arborium.app.
- **Google AI asset declaration:** "Don't label assets" (owner's decision, 5 Dec 2026). For the record: the icon and
  feature graphic are drawn in code, and the screenshots are real captures of the game with a caption added.
- **Google target audience:** 13-15, 16-17 and 18+ (general audience; keeps the app out of the Families program).
- **Google declarations:** sign-in details: nothing restricted. Ads: none. Advertising ID: not used. Government
  app: no. Financial features: none. Health features: none. Category: Game > Arcade. All countries and regions.
- **Google store listing is entered by hand** in Play Console (Grow users > Store listings): the pipeline's
  service account can upload builds but not store listings ("The caller does not have permission"). The listing
  workflow still uploads the images, which then appear in the console's asset library ready to attach. Granting the
  service account "Manage store presence" in Users and permissions would make the listing fully automatic.
- **Apple App Privacy:** Data Not Collected.
- **Google Data safety:** No data collected, no data shared.
- **Ads:** No. **In-app purchases:** No.
- **Export compliance (Apple):** only standard encryption exempt from documentation
  (`ITSAppUsesNonExemptEncryption = NO` is set in Info.plist).

## Releasing

1. Copy `index.html` from `sbonholo/stud-rush` `main` to `www/index.html`.
2. Run **Stud Rush iOS** (first run registers the bundle ID; the App Store Connect app record is created once by
   hand: Apps > + > New App, bundle `com.arborium.studrush`, SKU `studrush`).
3. Run **Stud Rush Android** with *Upload* ticked: the build goes to internal testing as a draft (this worked for
   the very first build too, because the package name is set when the app is created in Play Console).
4. Run **Stud Rush listing** for text and screenshots. The screenshots and Play graphics are generated: in the game
   repo run `node tools/store/shots.js` and `node tools/store/compose.js`, copy `store-out/fastlane` over `fastlane/`
   here, then `node tools/play-graphics.js` for the Play icon and feature graphic.
5. TestFlight testers: **App Store Connect status** with `testers_for=com.arborium.studrush`.
6. Review: **App Review** (`mode=submit`) and **Play release**.
