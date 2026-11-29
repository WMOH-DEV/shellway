import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { logSources } from '@/utils/server/sites/logSources'
import { SectionCard, Segmented } from '../../../../kit'
import type { SitePageProps } from '../../SiteDetailPage'
import { LogText } from '../LogText'
import { useSiteLog } from '../useSiteLog'

const TAIL_LINES = 12

export function LogsCard({ page }: { page: SitePageProps }) {
  const { data, entry } = page
  const options = logSources(entry, data.inventory)
  const [selected, setSelected] = useState(options[0]?.id ?? '')
  const option = options.find((o) => o.id === selected) ?? options[0]
  const log = useSiteLog(data.connectionId, entry.summary.config.name, option, TAIL_LINES, false)
  if (options.length === 0) return null
  return (
    <SectionCard title="Latest log lines" aside={<Segmented ariaLabel="Log file" options={options.map((o) => ({ value: o.id, label: o.label }))} value={option?.id ?? ''} onChange={setSelected} />}>
      <LogText log={log} className="h-64" />
      <div><Button size="sm" variant="ghost" onClick={() => page.openTab('logs')}>Open logs <ArrowRight size={13} /></Button></div>
    </SectionCard>
  )
}
