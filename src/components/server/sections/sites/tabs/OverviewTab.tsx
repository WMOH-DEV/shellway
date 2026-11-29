import { siteBadge } from '@/utils/deploy/siteStatus'
import { plainBlock } from '@/utils/server/sites/join'
import type { SetupAction } from '../model/overview'
import { httpsRoute } from '../routes'
import type { SitePageProps } from '../SiteDetailPage'
import { LogsCard } from './overview/LogsCard'
import { RecentDeployments } from './overview/RecentDeployments'
import { SetupChecklist } from './overview/SetupChecklist'
import { StatusHero } from './overview/StatusHero'
import { useOverviewFacts } from './overview/useOverviewFacts'
import { Vitals } from './overview/Vitals'
import { WorthDoingCard } from './overview/WorthDoingCard'
import { jobsRoute } from './WorkersTab'

export function OverviewTab({ page }: { page: SitePageProps }) {
  const { ctx, entry } = page
  const { config, state } = entry.summary
  const facts = useOverviewFacts(page)
  const openJobs = () => ctx.navigate(jobsRoute(config.name, config.path))

  const act = (action: SetupAction) => {
    const plain = plainBlock(entry)
    switch (action) {
      case 'server-check': return page.openTab('settings')
      case 'deploy': return page.runs.followNewest(page.onShip)()
      case 'scheduler': return openJobs()
      case 'add-https': return plain ? ctx.navigate(httpsRoute(plain.id, config.name)) : page.openTab('domains')
      case 'https':
      case 'add-domain': return page.openTab('domains')
    }
  }

  if (!state.current) {
    return (
      <div className="flex flex-col gap-4">
        {siteBadge(entry.summary) !== 'never' && <StatusHero page={page} />}
        <SetupChecklist title={entry.domain ?? config.name} facts={facts.site} onAction={act} />
        {entry.summary.history.length > 0 && <RecentDeployments page={page} />}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <StatusHero page={page} />
      <Vitals page={page} facts={facts} onOpenJobs={openJobs} />
      <WorthDoingCard facts={facts.site} onAction={act} />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <RecentDeployments page={page} />
        <LogsCard page={page} />
      </div>
    </div>
  )
}
