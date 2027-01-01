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

The files in `fastlane/metadata` and `fastlane/play` are what the stores get; this is a copy (version 2.0.0).

### English (US)
- **Name (30):** Formigo: Ant Colony
- **Subtitle (30, Apple):** Quests, bosses and a 3D nest
- **Short description (80, Google):** Lead your ants on 16 quests, beat six giant bosses and grow a 3D jungle nest.
- **Keywords (100, Apple):** ant,ants,colony,simulator,queen,jungle,insect,adventure,bug,leafcutter,farm,strategy,offline,idle
- **Description:**
  Lead your ants on sixteen 3D quests, beat six giant bosses, and grow the nest they all live in.

  CARRY, CLIMB, SAIL AND FLY
  Send your ants to lift a strawberry bigger than all of them. Climb the sky flower and float home. Steer a leaf boat, dig for amber, ride a dragonfly over the lake, sneak across a spider's web and race ladybugs for the honey. Every quest plays differently.

  SIX JUNGLES, SIX BOSSES
  The Giant Rhino Beetle, the Mantis Queen, the Great Tarantula, the Scorpion King, the Thousand-Leg Terror and the Great Anteater. Watch the red marks, hop over the shock waves, and send everybody when the boss gets dizzy.

  A NEST THAT GROWS WITH YOU
  Quests bring home food, eggs and friends. Dig bedrooms, nurseries, food stores and barracks in a 3D nest, and watch your ants work in their glowing rooms. More ants open bigger quests.

  GEMS AND HATS
  Find blue gems in the quests and pick hats for your scout and your queen. Gems are only found by playing. They are never sold.

  THE CLASSIC GAME IS STILL HERE
  The Jungle Map, Free play and Survival are all in the menu, with eight real ant species that each play differently. Your old colonies open as before.

  Play in English, Portuguese or Spanish, even with no internet. No ads, no accounts, no purchases, no data collected. Your colonies save on your device.

### Português (Brasil)
- **Nome (30):** Formigo: Colônia de Formigas
- **Subtítulo (30, Apple):** Missões, chefões e ninho 3D
- **Palavras-chave (100, Apple):** formiga,formigas,colônia,simulador,rainha,selva,saúva,inseto,aventura,fazenda,estratégia,offline
- **Descrição:**
  Leve suas formigas em dezesseis missões 3D, vença seis chefões gigantes e faça crescer o ninho onde todas moram.

  CARREGUE, ESCALE, NAVEGUE E VOE
  Mande as formigas levantarem um morango maior que todas elas. Escale a flor do céu e volte flutuando para casa. Guie um barco de folha, cave em busca de âmbar, voe de libélula sobre o lago, atravesse a teia da aranha sem acordar ninguém e corra de joaninha até o mel. Cada missão se joga de um jeito.

  SEIS SELVAS, SEIS CHEFÕES
  O Besouro-Rinoceronte Gigante, a Rainha Louva-a-deus, a Grande Tarântula, o Rei Escorpião, o Terror das Mil Patas e o Grande Tamanduá. Fique de olho nas marcas vermelhas, pule as ondas de choque e mande todo mundo quando o chefão ficar tonto.

  UM NINHO QUE CRESCE COM VOCÊ
  As missões trazem comida, ovos e amigas para casa. Cave dormitórios, berçários, depósitos de comida e quartéis num ninho 3D e veja suas formigas trabalhando nas salas que brilham. Com mais formigas, missões maiores se abrem.

  GEMAS E CHAPÉUS
  Ache gemas azuis nas missões e escolha chapéus para sua exploradora e sua rainha. As gemas só se ganham jogando. Nunca são vendidas.

  O JOGO CLÁSSICO CONTINUA AQUI
  O Mapa da Selva, o Modo livre e a Sobrevivência estão no menu, com oito espécies reais de formigas, cada uma com seu jeito de jogar. Suas colônias antigas abrem como antes.

  Jogue em português, inglês ou espanhol, mesmo sem internet. Sem anúncios, sem contas, sem compras, nenhum dado coletado. Suas colônias ficam salvas no aparelho.

## Questionnaire answers (general audience, not Kids / Families)

- **Apple age rating:** Cartoon or fantasy violence: *Infrequent/Mild*. Everything else: *None*. Expected 9+. Made for Kids: **No**.
- **Google content rating (IARC):** Category Game. Violence: cartoon creatures fighting, no blood. No user interaction, no sharing of location, no purchases. Expected Everyone / PEGI 7.
- **Google target audience:** 9 and up (ages 9-12 and older). No ads, accounts or data, and sharing asks a grown-up first, as Google's Families rules want.
- **Checked for 2.0.0:** the quests add cartoon scuffles (ants climb on a dizzy beetle, mantis, tarantula, scorpion, centipede and anteater; rival ants are knocked off). Nobody bleeds or dies, tired ants get up again, and every boss walks away. Same kind and same mildness as before, so the answers above do not change. Gems are only earned by playing and hats have fixed prices: no purchases, no chance boxes.
- **Apple App Privacy:** Data Not Collected.
- **Google Data safety:** No data collected, no data shared.
- **Ads:** No. **In-app purchases:** No. **Category:** Games > Simulation (secondary Strategy).
- **Export compliance (Apple):** Uses only standard encryption exempt from documentation: answer "None of the algorithms mentioned above" (ITSAppUsesNonExemptEncryption = NO is set in Info.plist).

## Screenshots

Made from the real game by the small robot in `scripts/f2-test/store.mjs`, in GitHub's own Chrome: run "Tutorial test" with `scripts/f2-test/s-<iphone69|ipad13|play>-<en|pt>-<a|b>.test.mjs` (and `s-feature-en-a`) on the branch to picture, then copy the files into `fastlane/screenshots` and `fastlane/play`. `scripts/store_shots.py` and `scripts/store_compose.py` made the 1.x set.

## Version 2.0.0: "What's New" text

**English**

Formigo 2 is the biggest update yet.

- Sixteen new 3D quests in six jungles: carry a giant strawberry, sail a leaf boat, fly a dragonfly, race ladybugs and more.
- Six giant bosses, from the Rhino Beetle to the Great Anteater.
- A new 3D nest, with carved soil and glowing rooms.
- Find blue gems and dress up your scout and your queen in hats.

Your old colonies are still here, and so are Free play and Survival.

**Português (Brasil)**

O Formigo 2 é a maior atualização até hoje.

- Dezesseis missões 3D em seis selvas: carregue um morango gigante, navegue num barco de folha, voe de libélula, corra de joaninha e muito mais.
- Seis chefões gigantes, do Besouro-Rinoceronte ao Grande Tamanduá.
- Ninho novo em 3D, com terra esculpida e salas que brilham.
- Ache gemas azuis e escolha chapéus para sua exploradora e sua rainha.

Suas colônias antigas continuam aqui, e também o Modo livre e a Sobrevivência.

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
