import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/utils/cn'
import { STACK_LABELS, siteStack } from '@/utils/server/sites/join'
import { verdictHeadline } from '@/utils/ssl/hostRow'
import { Label, StatusDot, TEXT_TONE, type KitTone } from '../../../../kit'
import { httpsView, siteRuntime } from '../../model/siteView'
import type { SitePageProps } from '../../SiteDetailPage'
import { siteNames } from '../DomainsTab'
import type { ErrorsView, JobsView, OverviewFacts } from './useOverviewFacts'

const SHOWN_DOMAINS = 3

interface TileProps {
  label: string
  value: ReactNode
  meta?: ReactNode
  tone?: KitTone
  onOpen: () => void
  children?: ReactNode
}

function Tile({ label, value, meta, tone = 'neutral', onOpen, children }: TileProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-w-0 flex-col gap-1.5 rounded-xl border border-nd-border bg-nd-surface px-4 py-3.5 text-left transition-colors hover:border-nd-border-hover hover:bg-nd-surface-hover"
    >
      <span className="flex items-center gap-2">
        <StatusDot tone={tone} />
        <Label>{label}</Label>
        <ArrowUpRight size={13} className="ml-auto text-nd-text-dim opacity-0 transition-opacity group-hover:opacity-100" />
      </span>
      <span className={cn('max-w-full truncate text-[15px] font-semibold', tone === 'error' || tone === 'warning' ? TEXT_TONE[tone] : 'text-nd-text-primary')}>{value}</span>
      {meta && <span className="line-clamp-2 max-w-full break-words text-xs text-nd-text-muted">{meta}</span>}
      {children}
    </button>
  )
}

function DomainList({ page }: { page: SitePageProps }) {
  const { data, entry } = page
  const names = siteNames(entry)
  if (names.length === 0) return null
  const hostTone = (name: string): KitTone => {
    const host = entry.hosts.find((h) => h.name === name)
    return host ? verdictHeadline(host, data.now).tone : 'neutral'
  }
  return (
    <span className="mt-1 flex w-full flex-col gap-1 border-t border-nd-border pt-2">
      {names.slice(0, SHOWN_DOMAINS).map((name) => (
        <span key={name} className="flex min-w-0 items-center gap-2">
          <StatusDot tone={hostTone(name)} />
          <span className="min-w-0 truncate font-mono text-xs text-nd-text-secondary">{name}</span>
        </span>
      ))}
      {names.length > SHOWN_DOMAINS && <span className="text-xs text-nd-text-muted">+{names.length - SHOWN_DOMAINS} more</span>}
    </span>
  )
}

function HttpsTile({ page }: { page: SitePageProps }) {
  const view = httpsView(page.entry, page.data.now)
  return (
    <Tile label="HTTPS" value={view.label} meta={view.sub} tone={view.tone} onOpen={() => page.openTab('domains')}>
      <DomainList page={page} />
    </Tile>
  )
}

function RuntimeTile({ page }: { page: SitePageProps }) {
  const { data, entry } = page
  const { summary } = entry
  const runtime = siteRuntime(entry, data.inventory)
  const meta = [summary.user ? `runs as ${summary.user}` : null, summary.config.path].filter(Boolean).join(' · ')
  return <Tile label="Runtime" value={runtime ?? STACK_LABELS[siteStack(summary)]} meta={meta} onOpen={() => page.openTab('settings')} />
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`

function backgroundTile(jobs: JobsView, isLaravel: boolean): Pick<TileProps, 'value' | 'meta' | 'tone'> {
  if (jobs.state === 'loading') return { value: 'Checking…', meta: 'Workers and cron jobs' }
  if (jobs.state === 'unavailable') return { value: '—', meta: 'Could not read workers and cron jobs' }
  const { queueWorkers, otherWorkers, cronJobs, scheduler } = jobs.workload
  const meta = [plural(queueWorkers, 'queue worker'), otherWorkers > 0 ? plural(otherWorkers, 'other worker') : null, plural(cronJobs, 'cron job')].filter(Boolean).join(' · ')
  if (isLaravel && scheduler === 'set') return { value: 'Scheduler running', meta, tone: 'success' }
  if (isLaravel && scheduler === 'missing') return { value: 'No scheduler', meta, tone: 'warning' }
  const total = queueWorkers + otherWorkers + cronJobs
  return { value: total === 0 ? 'No jobs' : plural(total, 'job'), meta }
}

function errorsTile(errors: ErrorsView): Pick<TileProps, 'value' | 'meta' | 'tone'> {
  if (errors.state === 'loading') return { value: 'Reading…', meta: 'laravel.log' }
  if (errors.state === 'unavailable') return { value: '—', meta: errors.reason }
  const { count, last } = errors.summary
  if (count === 0 || !last) return { value: 'No errors', meta: 'in the last 200 lines of laravel.log', tone: 'success' }
  return { value: plural(count, 'error'), meta: `${last.at} · ${last.message}`, tone: 'error' }
}

export function Vitals({ page, facts, onOpenJobs }: { page: SitePageProps; facts: OverviewFacts; onOpenJobs: () => void }) {
  return (
    <div className={cn('grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2', facts.errors ? 'xl:grid-cols-4' : 'xl:grid-cols-3')}>
      <HttpsTile page={page} />
      <RuntimeTile page={page} />
      <Tile label="Background" {...backgroundTile(facts.jobs, siteStack(page.entry.summary) === 'laravel')} onOpen={onOpenJobs} />
      {facts.errors && <Tile label="Errors" {...errorsTile(facts.errors)} onOpen={() => page.openTab('logs')} />}
    </div>
  )
}
