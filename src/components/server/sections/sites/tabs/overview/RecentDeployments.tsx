import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { DeployRecord } from '@/types/deploy'
import { recordTitle, runStatus, type RunStatusTone } from '@/utils/deploy/siteDetail'
import { triggerLabel } from '@/utils/deploy/siteRow'
import { duration, shortSha, timeAgo } from '@/utils/deploy/siteStatus'
import { SectionCard, StatusDot, TEXT_TONE, type KitTone } from '../../../../kit'
import type { SitePageProps } from '../../SiteDetailPage'

const RECENT = 5

const RUN_TONES: Record<RunStatusTone, KitTone> = { success: 'success', warning: 'warning', error: 'error', info: 'info', muted: 'neutral' }

function DeploymentRow({ record, page }: { record: DeployRecord; page: SitePageProps }) {
  const { summary } = page.entry
  const status = runStatus(record, summary)
  const tone = RUN_TONES[status.tone]
  const meta = [shortSha(record.commit), triggerLabel(record.trigger), duration(record)].filter(Boolean).join(' · ')
  return (
    <button
      type="button"
      onClick={() => { page.runs.select(record.id); page.openTab('deployments') }}
      className="-mx-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-nd-surface-hover"
    >
      <StatusDot tone={tone} label={status.label} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] text-nd-text-primary">{recordTitle(record)}</span>
        <span className="truncate font-mono text-[11px] text-nd-text-muted">
          {tone === 'success' ? meta : <><span className={TEXT_TONE[tone]}>{status.label.toLowerCase()}</span> · {meta}</>}
        </span>
      </span>
      <span className="whitespace-nowrap text-xs text-nd-text-muted">{timeAgo(record.finished ?? record.started, summary.state.now)}</span>
    </button>
  )
}

export function RecentDeployments({ page }: { page: SitePageProps }) {
  const records = page.entry.summary.history.slice(0, RECENT)
  const all = <Button size="sm" variant="ghost" onClick={() => page.openTab('deployments')}>All <ArrowRight size={13} /></Button>
  return (
    <SectionCard title="Recent deployments" aside={all}>
      {records.length === 0
        ? <p className="text-[13px] text-nd-text-muted">No deployments yet. Each run shows up here with its result.</p>
        : <div className="flex flex-col">{records.map((record) => <DeploymentRow key={record.id} record={record} page={page} />)}</div>}
    </SectionCard>
  )
}
