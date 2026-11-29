import { Lightbulb } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { worthDoing, type SetupAction, type SiteFacts } from '../../model/overview'

export function WorthDoingCard({ facts, onAction }: { facts: SiteFacts; onAction: (action: SetupAction) => void }) {
  const items = worthDoing(facts)
  if (items.length === 0) return null
  return (
    <section aria-label="Worth doing" className="flex flex-col rounded-xl border border-nd-warning/30 bg-nd-warning/[0.05]">
      <div className="flex items-center gap-2 px-4 pt-3.5 text-nd-warning-fg">
        <Lightbulb size={14} />
        <h2 className="text-[13px] font-semibold">Worth doing</h2>
      </div>
      <ul className="flex flex-col divide-y divide-nd-warning/15 px-4 pb-1">
        {items.map((item) => (
          <li key={item.id} className="flex min-w-0 items-center gap-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[13px] font-medium text-nd-text-primary">{item.title}</span>
              <span className="truncate text-xs text-nd-text-muted">{item.detail}</span>
            </div>
            <Button size="sm" onClick={() => onAction(item.id)}>{item.actionLabel}</Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
