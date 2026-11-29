import { useServerFacts } from '@/components/server/useServerFacts'
import type { Verdict } from '@/types/ssl'
import { CRONTABS_PROBE, JOBS_PROBES } from '@/utils/server/jobs/types'
import { plainBlock, siteStack, worstHost } from '@/utils/server/sites/join'
import { logSources } from '@/utils/server/sites/logSources'
import { logErrorSummary, siteWorkload, type LogErrorSummary, type SiteWorkload } from '@/utils/server/sites/overview'
import type { HttpsSetup, SiteFacts } from '../../model/overview'
import type { SitePageProps } from '../../SiteDetailPage'
import { useSiteLog } from '../useSiteLog'

const ERROR_SCAN_LINES = 200

const UNREADABLE = {
  missing: 'No log file yet',
  'unknown-site': 'Site settings not found',
  'no-permission': 'Needs sudo to read'
} as const

const HTTPS_BY_VERDICT: Record<Verdict, HttpsSetup> = {
  ok: 'done',
  broken: 'risk',
  'will-break': 'risk',
  expiring: 'risk',
  'not-encrypted': 'risk',
  unchecked: 'unverified',
  'no-dns': 'unverified'
}

export type ErrorsView = { state: 'loading' } | { state: 'unavailable'; reason: string } | { state: 'ok'; summary: LogErrorSummary }
export type JobsView = { state: 'loading' } | { state: 'unavailable' } | { state: 'ok'; workload: SiteWorkload }

export interface OverviewFacts {
  site: SiteFacts
  jobs: JobsView
  errors: ErrorsView | null
}

function httpsSetup({ data, entry }: SitePageProps): HttpsSetup {
  if (plainBlock(entry)) return 'plain'
  const host = worstHost(entry.hosts)
  if (host) return HTTPS_BY_VERDICT[host.verdict]
  return data.ssl.report ? 'unmatched' : 'checking'
}

function serverReady({ check }: SitePageProps): boolean | null {
  if (check.error) return false
  return check.report === null ? null : !check.hasProblem
}

function errorsView(log: ReturnType<typeof useSiteLog>): ErrorsView {
  if (log.error) return { state: 'unavailable', reason: log.error }
  if (!log.result) return { state: 'loading' }
  if (log.result.state !== 'ok') return { state: 'unavailable', reason: UNREADABLE[log.result.state] }
  return { state: 'ok', summary: logErrorSummary(log.result.text) }
}

function jobsView(scan: ReturnType<typeof useServerFacts>, sitePath: string): JobsView {
  if (scan.facts[CRONTABS_PROBE]) return { state: 'ok', workload: siteWorkload(scan.facts, sitePath) }
  return scan.loading || !scan.error ? { state: 'loading' } : { state: 'unavailable' }
}

export function useOverviewFacts(page: SitePageProps): OverviewFacts {
  const { ctx, data, entry } = page
  const { config, state } = entry.summary
  const scan = useServerFacts(ctx, JOBS_PROBES)
  const appLog = logSources(entry, data.inventory).find((option) => option.source === 'app')
  const log = useSiteLog(data.connectionId, config.name, appLog, ERROR_SCAN_LINES, false)
  const jobs = jobsView(scan, config.path)
  const isLaravel = siteStack(entry.summary) === 'laravel'
  return {
    site: {
      serverReady: serverReady(page),
      deployed: Boolean(state.current),
      deploying: state.busy,
      https: httpsSetup(page),
      scheduler: isLaravel && jobs.state === 'ok' ? jobs.workload.scheduler : null
    },
    jobs,
    errors: appLog ? errorsView(log) : null
  }
}
