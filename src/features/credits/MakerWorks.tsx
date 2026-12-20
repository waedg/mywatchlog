import { Loader2, WifiOff } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import PosterCard from '@/components/PosterCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { libraryKey, STATUS_LABELS } from '@/features/library/group'
import { useLibrary } from '@/features/library/useLibrary'
import { useOnline } from '@/hooks/useOnline'
import { getMakerWorks } from '@/lib/api'
import { apiErrorMessage } from '@/lib/api-error'
import type { Maker, MediaType } from '../../../shared/tmdb-types'

const DAY = 24 * 60 * 60_000
const GRID = 'grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'

interface Props {
  /** Type de la fiche : film (réalisateurs) ou série (créateurs). */
  type: MediaType
  /** Identifiant du titre de la fiche (exclu de la liste). */
  id: number
  makers: Maker[]
}

/** Une section par réalisateur (film) ou créateur (série), 2 au maximum ; absente s'il n'y a rien à montrer. */
export default function MakerWorks({ type, id, makers }: Props) {
  return (
    <>
      {makers.map((maker) => (
        <MakerSection key={maker.id} type={type} id={id} maker={maker} />
      ))}
    </>
  )
}

function MakerSection({ type, id, maker }: { type: MediaType; id: number; maker: Maker }) {
  const online = useOnline()
  const library = useLibrary()
  const query = useQuery({
    queryKey: ['maker-works', type, maker.id, id],
    queryFn: ({ signal }) => getMakerWorks(type, maker.id, id, signal),
    enabled: online,
    staleTime: DAY,
    gcTime: DAY,
  })
  const statuses = new Map((library.data ?? []).map((entry) => [libraryKey(entry.type, entry.id), entry.status]))
  const works = query.data?.works ?? []
  const label = type === 'movie' ? 'Aussi par le réalisateur' : 'Aussi par le créateur'

  // Rien à montrer : la section disparaît sans laisser de trou dans la page.
  if (online && query.isSuccess && works.length === 0) return null

  return (
    <div className="min-w-0 space-y-3 md:col-span-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-primary">
          {label} <span className="font-normal normal-case tracking-normal text-muted-foreground">· {maker.name}</span>
        </h2>
        <Link to={`/person/${maker.id}`} className="text-xs font-medium text-primary hover:underline">
          Voir tout
        </Link>
      </div>

      {!online && !query.data && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <WifiOff className="size-4" />
          Hors connexion : cette section nécessite internet.
        </p>
      )}

      {online && query.isPending && (
        <div className={GRID} aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="aspect-[2/3] rounded-xl" />
          ))}
        </div>
      )}

      {online && query.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/40 px-4 py-3 text-sm">
          <span>{apiErrorMessage(query.error)}</span>
          <Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
            {query.isFetching && <Loader2 className="animate-spin" />}
            Réessayer
          </Button>
        </div>
      )}

      {works.length > 0 && (
        <div className={GRID}>
          {works.map((work) => {
            const status = statuses.get(libraryKey(work.type, work.id))
            return (
              <PosterCard
                key={libraryKey(work.type, work.id)}
                title={work.title}
                year={work.year}
                type={work.type}
                posterPath={work.posterPath}
                to={`/title/${work.type}/${work.id}`}
                action={
                  status ? (
                    <div>
                      <Badge variant="secondary">{STATUS_LABELS[status]}</Badge>
                    </div>
                  ) : undefined
                }
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
