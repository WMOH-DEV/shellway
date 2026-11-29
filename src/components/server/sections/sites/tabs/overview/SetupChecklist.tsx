import { Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { Label } from '../../../../kit'
import { setupSteps, type SetupAction, type SetupStep, type SiteFacts } from '../../model/overview'

const ACTION_LABELS: Record<SetupAction, string> = {
  'server-check': 'Open check',
  deploy: 'Deploy',
  https: 'Fix HTTPS',
  'add-https': 'Add HTTPS',
  'add-domain': 'Add domain',
  scheduler: 'Add cron job'
}

function StepMark({ step, index }: { step: SetupStep; index: number }) {
  if (step.state === 'done') return <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-nd-success/15 text-nd-success-fg"><Check size={13} strokeWidth={2.5} /></span>
  if (step.state === 'checking') return <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-nd-border text-nd-text-muted"><Loader2 size={12} className="animate-spin" /></span>
  return <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-nd-border-hover text-[11px] font-semibold text-nd-text-secondary">{index + 1}</span>
}

function nextStep(steps: SetupStep[]): SetupStep | undefined {
  return steps.find((step) => step.state === 'todo')
}

export function SetupChecklist({ title, facts, onAction }: { title: string; facts: SiteFacts; onAction: (action: SetupAction) => void }) {
  const steps = setupSteps(facts)
  const done = steps.filter((step) => step.state === 'done').length
  const next = nextStep(steps)
  return (
    <section aria-label="Setup checklist" className="flex flex-col gap-4 rounded-xl border border-nd-border bg-nd-surface p-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Label>Getting started</Label>
          <h2 className="truncate text-[16px] font-semibold text-nd-text-primary">Finish setting up {title}</h2>
        </div>
        <span className="text-xs text-nd-text-muted">{done} of {steps.length} done</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-nd-surface-raised">
        <div className="h-full rounded-full bg-nd-success transition-[width]" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="flex flex-col divide-y divide-nd-border">
        {steps.map((step, index) => (
          <li key={step.id} className="flex min-w-0 items-center gap-3 py-3">
            <StepMark step={step} index={index} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className={cn('text-[13px]', step.state === 'done' ? 'text-nd-text-muted line-through decoration-nd-text-dim' : 'font-medium text-nd-text-primary')}>{step.label}</span>
              <span className="truncate text-xs text-nd-text-muted">{step.detail}</span>
            </div>
            {step.state === 'todo' && (
              <Button size="sm" variant={step === next ? 'primary' : 'secondary'} onClick={() => onAction(step.id)}>{ACTION_LABELS[step.id]}</Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
