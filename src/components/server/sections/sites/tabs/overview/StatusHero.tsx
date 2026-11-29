import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { BehindChip } from '@/components/deploy/BehindChip'
import { RunBars } from '@/components/deploy/RunBars'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { liveCaption } from '@/utils/deploy/siteDetail'
import { recentRuns, runsCaption, sourceMeta } from '@/utils/deploy/siteRow'
import { shortSha, siteBadge } from '@/utils/deploy/siteStatus'
import type { DeployRecord, SiteSummary } from '@/types/deploy'
import { DOT_TONE, StatusDot } from '../../../../kit'
import { heroView } from '../../model/overview'
import type { SitePageProps } from '../../SiteDetailPage'

const latestDeploy = (summary: SiteSummary): DeployRecord | undefined => summary.history.find((record) => record.trigger !== 'env')

function heroAction(page: SitePageProps): ReactNode {
  const { summary } = page.entry
  const badge = siteBadge(summary, page.data.deploy.pcDrift[summary.config.name])
  const latest = latestDeploy(summary)
  if (badge === 'failed' && latest) {
    return <Button size="sm" variant="primary" onClick={() => { page.runs.select(latest.id); page.openTab('deployments') }}>Review the run <ArrowRight size={13} /></Button>
  }
  if (badge === 'deploying' || badge === 'waiting') {
    return <Button size="sm" onClick={() => page.openTab('deployments')}>{badge === 'waiting' ? 'Review' : 'Watch'} <ArrowRight size={13} /></Button>
  }
  if (badge === 'check-stopped') return <Button size="sm" onClick={() => page.openTab('settings')}>Open server check <ArrowRight size={13} /></Button>
  return null
}

function FailureNote({ page }: { page: SitePageProps }) {
  const { summary } = page.entry
  const latest = latestDeploy(summary)
  if (siteBadge(summary) !== 'failed' || !latest?.note) return null
  return <p className="line-clamp-2 text-[13px] text-nd-error-fg">{latest.note}</p>
}

export function StatusHero({ page }: { page: SitePageProps }) {
  const { summary } = page.entry
  const { config, state } = summary
  const pcDrift = page.data.deploy.pcDrift[config.name]
  const hero = heroView(summary, pcDrift)
  const action = heroAction(page)
  return (
    <section aria-label="Site status" className="relative overflow-hidden rounded-xl border border-nd-border bg-nd-surface">
      <span aria-hidden className={cn('absolute inset-y-0 left-0 w-[3px]', DOT_TONE[hero.tone])} />
      <div className="flex flex-wrap items-start gap-x-8 gap-y-4 py-4 pl-6 pr-5">
        <div className="flex min-w-0 flex-1 basis-[420px] flex-col gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <StatusDot tone={hero.tone} />
            <h2 className="truncate text-[16px] font-semibold text-nd-text-primary">{hero.title}</h2>
            <BehindChip summary={summary} pcDrift={pcDrift} />
          </div>
          {state.current && (
            <div className="flex min-w-0 flex-col gap-1">
              <span className="flex min-w-0 items-center gap-2 text-[14px] text-nd-text-primary">
                <span className="shrink-0 rounded bg-nd-surface-raised px-1.5 py-px font-mono text-xs text-nd-text-secondary">{shortSha(state.current)}</span>
                <span className="truncate">{state.currentSubject || 'Live commit'}</span>
              </span>
              <span className="truncate text-xs text-nd-text-muted">{[hero.tone === 'error' ? 'still live' : null, liveCaption(summary)].filter(Boolean).join(' · ')}</span>
            </div>
          )}
          <FailureNote page={page} />
          {action && <div className="flex">{action}</div>}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          <RunBars runs={recentRuns(summary)} caption={runsCaption(summary)} />
          <span className="text-xs text-nd-text-muted">{config.sourceMode === 'auto' ? 'Auto on server' : 'From my PC'} · {sourceMeta(config)}</span>
        </div>
      </div>
    </section>
  )
}
