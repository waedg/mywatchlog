// Types partagés entre la fonction serverless (api/tmdb.ts) et l'interface (src/).
// Import en `import type` uniquement : aucun code n'est embarqué.

export type MediaType = 'movie' | 'tv'

export interface SearchResult {
  id: number
  type: MediaType
  title: string
  year: number | null
  posterPath: string | null
  overview: string
}

/** Candidat proposé par le modèle (phase 11) : jamais d'identifiant TMDB, seulement titre, année et type. */
export interface DescribeCandidate {
  title: string
  year: number | null
  type: MediaType
}

/** Réponse de l'action `describe` : résultats TMDB vérifiés, 5 au maximum. */
export interface DescribeResponse {
  results: SearchResult[]
}

export interface SearchResponse {
  page: number
  totalPages: number
  results: SearchResult[]
}

export interface TitleDetails {
  id: number
  type: MediaType
  imdbId: string | null
  title: string
  originalTitle: string
  year: number | null
  posterPath: string | null
  overview: string
  genres: string[]
  voteAverage: number | null
  /** Renseigné pour les séries uniquement. */
  tv: TvInfo | null
  /** Date de sortie (film) ou de première diffusion (série), AAAA-MM-JJ. */
  releaseDate: string | null
  /** Prochain épisode annoncé (séries). */
  nextEpisode: NextEpisode | null
  /** Premiers rôles, dans l'ordre du générique. */
  cast: CastMember[]
  /** Réalisateurs (film) ou créateurs (série), 2 au maximum. */
  makers: Maker[]
}

export interface Maker {
  id: number
  name: string
}

export interface NextEpisode {
  seasonNumber: number
  episodeNumber: number
  name: string
  airDate: string
}

export interface CastMember {
  id: number
  name: string
  character: string
  profilePath: string | null
}

export interface SeasonSummary {
  seasonNumber: number
  name: string
  episodeCount: number
  airDate: string | null
}

export interface TvInfo {
  /** Saisons triées par numéro (la saison 0 = épisodes spéciaux). */
  seasons: SeasonSummary[]
  /** Série terminée ou annulée. */
  ended: boolean
}

export interface EpisodeInfo {
  episodeNumber: number
  name: string
  airDate: string | null
  runtime: number | null
}

export interface SeasonDetails {
  seasonNumber: number
  episodes: EpisodeInfo[]
}

export interface ProviderInfo {
  id: number
  name: string
  logoPath: string | null
}

export interface ProvidersResponse {
  region: string
  /** Faux si TMDB ne référence aucune plateforme pour ce pays. */
  available: boolean
  flatrate: ProviderInfo[]
  rent: ProviderInfo[]
  buy: ProviderInfo[]
}

export interface PersonCredit {
  id: number
  type: MediaType
  title: string
  year: number | null
  posterPath: string | null
  character: string
  /** Date de sortie, AAAA-MM-JJ (null si inconnue). */
  date: string | null
}

export interface PersonDetails {
  id: number
  name: string
  biography: string
  birthday: string | null
  deathday: string | null
  placeOfBirth: string | null
  profilePath: string | null
  credits: PersonCredit[]
}

// ---------- Phase 8 : découverte ----------

/** Résultat de liste (tendances, populaires, exploration, recommandations). */
export interface ListResult extends SearchResult {
  /** Note TMDB sur 10 (null si absente ou nulle). */
  voteAverage: number | null
}

export interface ListResponse {
  page: number
  totalPages: number
  results: ListResult[]
}

export interface Genre {
  id: number
  name: string
}

export interface GenresResponse {
  genres: Genre[]
}

export type DiscoverSort = 'popularity' | 'rating' | 'date'

/** Résultat de « Pour toi » : `score` = nombre de titres sources qui le recommandent. */
export interface ForYouResult extends ListResult {
  score: number
}

export interface ForYouResponse {
  results: ForYouResult[]
}

export interface ProviderListResponse {
  region: string
  /** Plateformes de streaming du pays, les plus courantes d'abord. */
  providers: ProviderInfo[]
}

/** Filtres de la recherche par critères (Explorer). */
export interface DiscoverFilters {
  genres?: number[]
  yearFrom?: number
  yearTo?: number
  minRating?: number
  provider?: number
  region?: string
  sort?: DiscoverSort
  page?: number
}

// ---------- Phase 12 : « Aussi par le réalisateur / le créateur » ----------

/** Autres films du réalisateur (type « movie ») ou autres séries du créateur (type « tv »), 12 au maximum. */
export interface MakerWorksResponse {
  works: ListResult[]
}
