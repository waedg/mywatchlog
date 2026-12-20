# Phase 12 — « Aussi par le réalisateur / le créateur » (cadrage)

Statut : **en cours** (2026-12-20) : 12.1 (API) et 12.2 (interface) livrés, 12.3 (clôture) après ton test. Décisions : section 6 (D-54). La phase 11 (recherche par description) reste en test chez l'utilisateur (11.4) ; elle ne bloque pas cette phase, qui touche d'autres fichiers (`details`, fiche, nouvelle action).

## 1. Objectif

Sur la fiche d'un film, afficher les autres films du même réalisateur ; sur la fiche d'une série, afficher les autres séries du même créateur. Cartes cliquables, avec la pastille de statut de Ma liste, et un lien vers la page personne pour tout voir.

Hors périmètre : ajout direct depuis la carte, filtres (documentaires, courts métrages), saga, bande-annonce et « Dans la même veine » (B-055), section pour les acteurs (existe déjà via les pages personnes).

## 2. Principe

| Étape | Film | Série |
|---|---|---|
| Qui | Réalisateurs du film : crédits d'équipe TMDB, poste `Director` | Créateurs : champ `created_by` des détails TMDB |
| Quoi | `/person/{id}/movie_credits`, crédits d'équipe `job = Director` | `/person/{id}/tv_credits`, crédits d'équipe `job = Creator` |
| Où | Section « Aussi par le réalisateur » sous la fiche | Section « Aussi par le créateur » sous la fiche |

Contrat envisagé :

```ts
// shared/tmdb-types.ts
interface TitleDetails { /* … */ makers: { id: number; name: string }[] } // réalisateurs (film) ou créateurs (série)
interface MakerWorksResponse {
  works: ListResult[]   // films pour un réalisateur, séries pour un créateur (le nom vient de `makers`)
}

// src/lib/api.ts
getMakerWorks(type: MediaType, personId: number, excludeId: number, signal?: AbortSignal): Promise<MakerWorksResponse>
```

Action serveur `makerWorks` (`type`, `id` de la personne, `exclude` : titre de la fiche, facultatif ; appel TMDB `/person/{id}/combined_credits`) avec le cache `private, max-age=3600` (D-42). Aucune migration SQL.

## 3. Règles

| Sujet | Règle |
|---|---|
| Plusieurs personnes | Une section par personne, 2 au maximum (ordre du générique TMDB) |
| Liste | Titre courant exclu, doublons supprimés, uniquement les titres avec affiche, du plus récent au plus ancien (titres annoncés inclus), 12 au maximum |
| Voir tout | Lien « Voir tout » vers `/person/:id` |
| Cartes | `PosterCard` avec pastille de statut de Ma liste (« Dans ma liste », « Vu ») ; pas d'ajout depuis la carte |
| Filtres | Aucun filtre documentaire ou court métrage (TMDB ne les distingue pas sans requêtes supplémentaires) |
| Hors connexion | Section masquée avec un message (hypothèse retenue, question 7 sans réponse explicite) |
| Section vide | Aucune section si la personne n'a pas d'autre titre avec affiche |

## 4. Découpage

| Bloc | Contenu | Livrable |
|---|---|---|
| 12.1 | API : `makers` dans `details`, action `makerWorks`, types partagés, tests Vitest (filtrage, tri, exclusion, doublons, plafond) | Tests verts, aucun changement visible |
| 12.2 | Section dans la fiche (film et série) : chargement, vide, erreur, hors connexion ; pastilles ; lien « Voir tout » | Section visible |
| 12.3 | Tests, `tsc`, `oxlint`, build, clôture des fichiers de suivi et du Project | Phase terminée |

Un bloc à la fois, validation de l'utilisateur entre chaque bloc.

## 5. Points techniques et risques

- **Poste « Creator » des séries :** TMDB renseigne `created_by` sur les séries, mais le poste `Creator` dans les crédits d'équipe d'une personne n'est pas garanti pour toutes les séries. À vérifier en 12.1 sur des réponses réelles de TMDB ; repli prévu : `/person/{id}/combined_credits` filtré sur les séries où la personne figure en `created_by` ou au poste `Creator`.
- **Homonymes et crédits multiples :** un même titre peut apparaître plusieurs fois (plusieurs postes) : déduplication par (type, id).
- **Coût :** une requête TMDB de plus par personne affichée (2 au plus), uniquement à l'ouverture d'une fiche.
- **Tests :** les tests dans `tests/` ne doivent pas importer de module utilisant l'alias `@/` (vérifiés par `tsconfig.api.json`) ; la logique de filtrage vit dans un fichier sans dépendance au DOM.
- **Livraison :** push direct sur `main` après accord explicite (la création de pull request est refusée depuis la session, voir la phase 11).

## 6. Décisions de cadrage (2026-12-20)

| N° | Question | Réponse |
|---|---|---|
| 1 | Périmètre | Films et séries : réalisateur sur une fiche film, créateur sur une fiche série |
| 2 | Plusieurs personnes | Une section par personne, 2 au maximum |
| 3 | Contenu de la liste | Titre courant exclu, avec affiche, du plus récent au plus ancien, annoncés inclus, 12 au maximum |
| 4 | Aller plus loin | Lien « Voir tout » vers la page personne |
| 5 | Actions sur les cartes | Pastille de statut seulement |
| 6 | Documentaires et courts métrages | Pas de filtre |
| 7 | Hors connexion | Section masquée avec un message (hypothèse : recommandation non contredite) |

## 7. Réalisation

### 12.1 — API (2026-12-20)

- `api/tmdb.ts` : `mapMakers` (film : crédits d'équipe `Director` ; série : `created_by` ; 2 au maximum, sans doublon), champ `makers` dans `mapDetails`, `mapMakerWorks` (poste `Director` pour les films, `Creator` pour les séries ; titre courant exclu, sans doublon, avec affiche, du plus récent au plus ancien, titres sans date en tête, 12 au maximum), action `makerWorks` (cache `private, max-age=3600`).
- `shared/tmdb-types.ts` : `Maker`, `TitleDetails.makers`, `MakerWorksResponse`. `src/lib/api.ts` : `getMakerWorks`.
- Tests : 13 nouveaux (213 au total), dont validation des paramètres sans appel TMDB et 404.
- **À vérifier en production (12.2) :** le poste `Creator` des séries dans `combined_credits` n'a pas pu être contrôlé sur une vraie réponse TMDB depuis la session. Si une série connue (créateur identifié) n'affiche aucune autre série, le repli prévu en section 5 sera étudié.

### 12.2 — Interface (2026-12-20)

- `src/features/credits/MakerWorks.tsx` : une section par personne (2 au maximum) sous le casting de la fiche, pour un film (« Aussi par le réalisateur ») comme pour une série (« Aussi par le créateur »), avec le nom de la personne et le lien « Voir tout » vers `/person/:id`.
- Cartes `PosterCard` en grille de 3 à 6 colonnes, pastille de statut de Ma liste (« À regarder », « En cours », « Vu », « Abandonné ») sous les titres présents dans Ma liste ; pas d'ajout depuis la carte.
- États : squelettes, erreur avec « Réessayer », message hors connexion, section absente (sans trou dans la page) si la personne n'a pas d'autre titre avec affiche.
- Résultat mis en cache 24 h côté client, clé (type, personne, titre de la fiche). Une fiche déjà en cache sans `makers` (ancienne réponse) n'affiche simplement pas la section.
