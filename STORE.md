# Formigo: store launch kit

Publisher: **Arborium App LLC** (Apple Team ID `WR3V9FHY3A`, Google Play account "Arborium App").
App ID / bundle ID: **`com.arborium.formigo`** (permanent once published).
Support e-mail: info@arborium.app

| Link | URL (after GitHub Pages is on) |
|---|---|
| Web game | https://sbonholo.github.io/formigo/ |
| Privacy policy | https://sbonholo.github.io/formigo/privacy.html |
| Support | https://sbonholo.github.io/formigo/support.html |

## One-time setup (owner)

1. **GitHub Pages:** repo Settings > Pages > Source: GitHub Actions. Then run "Publish web game and legal pages".
2. **Apple:** App Store Connect > Users and Access > Integrations > App Store Connect API > generate a key with *App Manager* access. Add repo secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the full text of the .p8 file).
3. **Apple app record:** App Store Connect > Apps > + New App: iOS, name "Formigo: Ant Colony", bundle ID `com.arborium.formigo` (the first iOS workflow run registers it if it is not in the list yet), SKU `formigo`.
4. **Android upload key** (on any computer with Java):
   `keytool -genkeypair -v -keystore upload.jks -alias formigo -keyalg RSA -keysize 2048 -validity 10000`
   Add secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 upload.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`formigo`), `ANDROID_KEY_PASSWORD`. Keep the file and passwords in a password manager; Play App Signing holds the real app key.
5. **Google Play app:** Play Console > Create app: "Formigo: Ant Colony", Game, Free. Upload the first .aab from the "Android release build" run by hand (Google requires the first upload in the console). For later builds, add `PLAY_SERVICE_ACCOUNT_JSON` and run the workflow with *Upload* ticked.

## Releasing

- Run **iOS build and TestFlight upload** and **Android release build** from the Actions tab, or push a tag like `v1.0.0` to run both.
- Build numbers come from the workflow run number, so every run can be uploaded.

## Listing text

### English (US)
- **Name (30):** Formigo: Ant Colony
- **Subtitle (30, Apple):** Grow a jungle ant kingdom
- **Short description (80, Google):** Raise a queen, dig a nest and grow your ant colony across six wild jungles.
- **Keywords (100, Apple):** ant,ants,colony,simulator,nest,queen,jungle,insect,idle,strategy,leafcutter,farm,bug,builder
- **Description:**
  Formigo starts with one queen and a patch of jungle floor. Dig her first room, raise her first workers and grow a colony of thousands.

  Six jungles, six bosses. Each jungle has its own goal and a boss at the end, from a rhino beetle to a giant tarantula. Earn up to three stars per jungle, and when you win, a princess flies on to found the next colony.

  Eight real ant species. Leafcutters, fire ants, carpenter ants, army ants, bullet ants, weaver ants, honeypot ants and trap-jaw ants each play differently.

  Build your nest your way. Queen rooms, nurseries, food stores, barracks and secret tunnels.

  Free play and Survival. Build with no rules, or play a mode where your queen can die.

  A jungle that feels alive. The sun, the moon and the stars cross the sky, glowing mushrooms light up your rooms, and a marimba tune plays while your ants work. Big moments end in confetti.

  Play in English, Portuguese or Spanish. No ads, no accounts, no data collected. Your colonies save on your device.

### Português (Brasil)
- **Nome (30):** Formigo: Colônia de Formigas
- **Subtítulo (30, Apple):** Crie seu reino de formigas
- **Descrição curta (80, Google):** Crie uma rainha, cave o ninho e faça sua colônia crescer em seis selvas.
- **Palavras-chave (100, Apple):** formiga,formigas,colônia,simulador,ninho,rainha,selva,saúva,inseto,estratégia,fazenda
- **Descrição:**
  O Formigo começa com uma rainha e um pedacinho de chão da selva. Cave a primeira câmara, crie as primeiras operárias e faça a colônia chegar a milhares.

  Seis selvas, seis chefões. Cada selva tem seu objetivo e um chefão no final, do besouro-rinoceronte à tarântula gigante. Ganhe até três estrelas por selva, e quando vencer, uma princesa voa para fundar a próxima colônia.

  Oito espécies reais: saúvas, lava-pés, carpinteiras, formigas-de-correição, tocandiras, tecelãs, formigas-pote-de-mel e formigas-mandíbula-de-armadilha, cada uma com seu jeito de jogar.

  Monte o ninho do seu jeito: câmara da rainha, berçário, despensa, quartel e túneis secretos.

  Modo livre e Sobrevivência: construa sem regras ou jogue no modo em que sua rainha pode morrer.

  Uma selva cheia de vida. O sol, a lua e as estrelas cruzam o céu, cogumelos brilhantes iluminam as salas e uma musiquinha de marimba toca enquanto as formigas trabalham. Os grandes momentos terminam em confete.

  Jogue em português, inglês ou espanhol. Sem anúncios, sem contas, nenhum dado coletado. Suas colônias ficam salvas no aparelho.

## Questionnaire answers (general audience, not Kids / Families)

- **Apple age rating:** Cartoon or fantasy violence: *Infrequent/Mild*. Everything else: *None*. Expected 9+. Made for Kids: **No**.
- **Google content rating (IARC):** Category Game. Violence: cartoon creatures fighting, no blood. No user interaction, no sharing of location, no purchases. Expected Everyone / PEGI 7.
- **Google target audience:** 9 and up (ages 9-12 and older). No ads, accounts or data, and sharing asks a grown-up first, as Google's Families rules want.
- **Apple App Privacy:** Data Not Collected.
- **Google Data safety:** No data collected, no data shared.
- **Ads:** No. **In-app purchases:** No. **Category:** Games > Simulation (secondary Strategy).
- **Export compliance (Apple):** Uses only standard encryption exempt from documentation: answer "None of the algorithms mentioned above" (ITSAppUsesNonExemptEncryption = NO is set in Info.plist).

## Screenshots

`store/screenshots/` holds generated captures (iPhone 6.9", iPad 13", Android phone). Retake after art changes with `python3 scripts/screenshots.py` (needs Chrome and Python Playwright).

## Version 1.4.0: "What's New" text

In `fastlane/metadata/<language>/release_notes.txt`: sharing the game or a visit link now asks a grown-up first.

## Version 1.3.0: "What's New" text

Same text for the App Store and Google Play (under 500 characters); kept here for the record.

**English**: New to Formigo? A quick three-step tutorial now shows you how to start your colony: help your queen dig, drop sugar for your workers and choose your first new room. You can play it again any time from Menu, How to play. We also removed the long list of early tips, so your first minutes are all about your ants.

**Português (Brasil)**: Primeira vez no Formigo? Agora um tutorial rápido, de três passos, mostra como começar sua colônia: ajude sua rainha a cavar, solte açúcar para as operárias e escolha a primeira sala nova. Dá para ver de novo quando quiser em Menu, Como jogar. Também tiramos a longa lista de dicas do começo, para você curtir suas formigas desde o primeiro minuto.

## Version 1.1.0: "What's New" text

The art and sound update. Same rules, same saves: old colonies open as before. No new permissions, no network use, nothing collected.

**English**
- A new look: colorful buttons and pictures in every menu.
- The sun, the moon and the stars cross the sky, and glowing mushrooms light up your rooms.
- New music and sounds: a marimba tune by day, a lullaby at night.
- Confetti and a banner for your big moments.
- Every tap gives a little burst. Tap fast to help your queen dig and watch the combo grow.
- Surprises: tap the sun, a butterfly or a treetop.

**Português (Brasil)**
- Visual novo: botões coloridos e figuras em todos os menus.
- O sol, a lua e as estrelas cruzam o céu, e cogumelos brilhantes iluminam as salas.
- Música e sons novos: marimba de dia, canção de ninar à noite.
- Confete e uma faixa nos seus grandes momentos.
- Cada toque solta faíscas. Toque rápido para ajudar a rainha a cavar e veja o combo crescer.
- Surpresas: toque no sol, numa borboleta ou na copa de uma árvore.

`appstore-listing.yml` still targets `--app_version 1.0.0`; point it at the version you create in App Store Connect before pasting these notes there.

## Version 1.0.1: "What's New" text

Submit 1.0.1 only after 1.0.0 is approved. `appstore-listing.yml` still targets `--app_version 1.0.0`; change it to 1.0.1 when you create the new version in App Store Connect.

**English**
- Help your queen: tap the screen to dig the first room faster.
- New daily goal. Each one earns a golden leaf, and golden leaves unlock new ants.
- Share a short time-lapse video of your nest growing.
- Cleaner screen on phones, bigger buttons, new sounds, smoother on older phones.

**Português (Brasil)**
- Ajude sua rainha: toque na tela para cavar a primeira sala mais rápido.
- Nova meta diária. Cada uma vale uma folha dourada, e folhas douradas liberam formigas novas.
- Compartilhe um vídeo acelerado do seu ninho crescendo.
- Tela mais limpa no celular, botões maiores, sons novos e mais leve em celulares antigos.

Privacy: unchanged. The video and the daily goal are made and stored on the device; no analytics, no server.
