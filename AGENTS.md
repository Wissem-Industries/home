# Wissem Home — consignes de projet

Wissem Home est le portfolio public de Wissem’s Industries, actuellement en génération produit V3, servi sur `www.wissem.pro`.

## Produit et contenu

- Le site présente le profil, les projets, l’expérience, la formation et le contact, en français et en anglais sur les routes canoniques partagées.
- Utiliser `@wissem-industries/ui` comme Nuxt Layer et conserver les pages et la logique métier du produit dans ce dépôt.
- Le formulaire transmet les demandes à Telegram seulement lorsque les variables serveur sont configurées. Sans ces variables, l’API indique l’indisponibilité et ne stocke pas les messages.
- Les images de projets sont locales (aucune image distante) et servies par `@nuxt/image`. Toutes les couvertures partagent le gabarit de `scripts/cover-template.ts` (lueur violette et élément en verre, sans formes : elles vivent dans les pages) et sont produites par `bun run images:covers`. Les produits en ligne y figurent par leur capture (`scripts/captures/`, rafraîchies en local par `bun run images:screenshots`, `WSM_HOME_URL` pour capturer une build locale du site) ; les projets confidentiels ou sans interface publique ont une tuile d'icône, sans contenu interne.
- Les images de partage 1200×630 (`public/images/og-fr.png`, `og-en.png`) sont générées par `bun run images:og` à partir du contenu du site ; les relancer quand le statut ou l'intitulé change.
- L'en-tête, le bouton de thème, le sélecteur de langue, les apparitions (`v-reveal`) et les fonds viennent de Wissem UI : ne pas les recréer ici. Le français est à la racine, l'anglais sous `/en` ; l'affichage de la carte « stage recherché » dépend du seul booléen `SEEKING_INTERNSHIP` (`shared/content/index.ts`).
- Pages sans Vue : toutes les pages du site principal portent la règle `noScripts` (`nuxt.config.ts`, à partir de `SITE_ROUTES`). Le navigateur reçoit `light/main.ts` : comportements de Wissem UI, formulaire de contact (`light/contact.ts`) et Plausible. Un gestionnaire Vue (`@click`, `useToast`, `ref`) n'y a aucun effet : passer par les attributs `data-wi-*` ou par `light/`. Le résultat d'un envoi s'écrit dans le formulaire, à côté du bouton, et y reste : pas de message flottant. L'hôte Wissem UI garde Vue (`server/middleware/hosts.ts`). `e2e/budget.e2e.ts` refuse plus de 10 Ko de JavaScript et 30 Ko de CSS par page.
- Survol des cartes : convention de Wissem UI. Cartes statiques en `WGlassCard` par défaut (halo qui suit le pointeur), cartes de projet en `WGlassCard interactive` (soulèvement et bord violet). Ne pas recréer d'effet de survol de carte dans `app.css`.
- La page Wissem UI (`app/pages/ui.vue`) présente le système de design avec les vrais composants du paquet (aucune capture) ; la tenir à jour quand Wissem UI ajoute ou change un composant notable. Elle est servie par ce même conteneur sur `ui.wissem.pro` (`NUXT_PUBLIC_UI_SITE_URL`), à la racine et sous `/en` : `app/router.options.ts` et `server/middleware/hosts.ts` répartissent les pages entre les deux hôtes, et les liens vers le site principal passent par `useSiteHost().sitePath`. En local, `ui.localhost:<port>` joue le rôle de l'hôte UI.
- Référencement : chaque page publique est déclarée dans `SITE_ROUTES` (`shared/utils/site.ts`), qui alimente le sitemap, les redirections vers l’adresse unique (`server/middleware/canonical-path.ts`) et les liens de langue (`fr`, `en`, `x-default`). Le cache des images optimisées vient de `image.ipx.maxAge`, celui des fichiers de `public/` des `routeRules` de `nuxt.config.ts`.
- Plausible est optionnel et configurable. Ne pas ajouter de suivi tiers non demandé.
- Les pages `/legal` et `/privacy` (contenus `legal` et `privacy` de `shared/content`) décrivent les traitements réels : les mettre à jour à chaque nouvel outil tiers, nouveau champ de formulaire, nouveau cookie ou changement d’hébergeur, et changer la date « Dernière mise à jour ».
- `V3` désigne la génération du produit, pas une version : les versions SemVer repartent de `1.0.0` (octobre 2026). Versions : CHANGELOG tenu à chaque PR (section `Unreleased`), montée par `bun run release <x.y.z>`.
- Les branches `archive/v1` et `archive/v2` préservent l’ancien historique. Ne pas réécrire, déplacer ou supprimer leurs refs. Seule exception, validée par Wissem le 17 novembre 2026 : leurs auteurs et ceux des tags `archive/homepage-*` ont été réécrits vers « Wissem. » <contact@wissem.pro>, arbres de fichiers inchangés.

## Stack et livraison

- Nuxt 4, Vue 3, TypeScript, Bun 1.5.x, Biome 2 et `@wissem-industries/ui`. Installer avec `bun install --frozen-lockfile`; utiliser `bun run check` avant une livraison pertinente.
- Le contact utilise les variables `NUXT_TELEGRAM_BOT_TOKEN` et `NUXT_TELEGRAM_CHAT_ID`; Plausible utilise ses variables publiques documentées dans `.env.example`. Ne jamais copier de valeurs réelles dans Git ou les logs.
- Woodpecker vérifie push/PR. Les tags `v*` alignés sur `package.json.version` publient l’image GHCR et déclenchent le webhook Dokploy.
- L’image est construite une seule fois, sur `main`, sous `sha-<commit>`. Le tag ne recompile rien : `promote-image.mjs` donne à cette image la version et `latest`, puis la pipeline attend que `/health` annonce cette version. Ne taguer qu’une fois la pipeline de `main` terminée.
- Garder les images Alpine et les étapes CI Bun selon les consignes communes de Wissem's Industries.
- Mettre à jour ce fichier automatiquement pour chaque nouvelle règle durable de Wissem Home; reporter les règles transverses au dépôt central.

- TypeScript 7 : utiliser Golar (golar et @golar/vue) pour les composants Vue, via le CLI Nuxt exécuté avec Node. Les images de validation installent nodejs ; préserver ce choix dans les workflows push, PR et tag.
