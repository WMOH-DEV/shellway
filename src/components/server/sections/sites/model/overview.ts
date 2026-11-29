import type { RemoteDrift, SiteSummary } from '@/types/deploy'
import { commitCount } from '@/utils/deploy/siteRow'
import { commitsBehind, siteBadge, type SiteBadge } from '@/utils/deploy/siteStatus'
import type { SchedulerState } from '@/utils/server/sites/overview'
import type { KitTone } from '../../../kit'

export type StepState = 'done' | 'todo' | 'checking'
export type SetupAction = 'server-check' | 'deploy' | 'https' | 'add-https' | 'add-domain' | 'scheduler'
export type HttpsSetup = 'checking' | 'done' | 'risk' | 'unverified' | 'plain' | 'unmatched'

export interface SetupStep {
  id: SetupAction
  label: string
  detail: string
  state: StepState
}

export interface WorthDoing {
  id: SetupAction
  title: string
  detail: string
  actionLabel: string
}

export interface SiteFacts {
  serverReady: boolean | null
  deployed: boolean
  deploying: boolean
  https: HttpsSetup
  scheduler: SchedulerState | null
}

export interface HeroView {
  title: string
  tone: KitTone
}

const HEROES: Record<Exclude<SiteBadge, 'behind'>, HeroView> = {
  live: { title: 'Live and up to date', tone: 'success' },
  deploying: { title: 'Deploying now', tone: 'info' },
  waiting: { title: 'Waiting for your approval', tone: 'warning' },
  failed: { title: 'Last deploy failed', tone: 'error' },
  'check-stopped': { title: 'Auto deploy stopped checking', tone: 'warning' },
  never: { title: 'Not deployed yet', tone: 'neutral' }
}

export function heroView(summary: SiteSummary, pcDrift?: RemoteDrift): HeroView {
  const badge = siteBadge(summary, pcDrift)
  if (badge !== 'behind') return HEROES[badge]
  const behind = commitsBehind(summary, pcDrift)
  return { title: behind ? `Live · ${commitCount(behind)} not deployed yet` : 'Live · newer commits waiting', tone: 'info' }
}

function httpsStep(https: HttpsSetup): SetupStep {
  const id: SetupAction = https === 'plain' ? 'add-https' : https === 'unmatched' ? 'add-domain' : 'https'
  const base = { id, label: 'Serve it over HTTPS' }
  if (https === 'checking') return { ...base, detail: 'Checking certificates…', state: 'checking' }
  if (https === 'done') return { ...base, detail: 'Every domain has a working certificate.', state: 'done' }
  if (https === 'plain') return { ...base, detail: 'The site answers on plain HTTP only.', state: 'todo' }
  if (https === 'risk') return { ...base, detail: 'A domain is broken, about to expire or not encrypted to the server.', state: 'todo' }
  if (https === 'unverified') return { ...base, detail: 'Shellway could not confirm the certificate of every domain.', state: 'todo' }
  return { ...base, detail: 'No web server site points at this folder yet.', state: 'todo' }
}

function deployStep({ deployed, deploying }: SiteFacts): SetupStep {
  const base = { id: 'deploy', label: 'Run the first deploy' } as const
  if (deployed) return { ...base, detail: 'The site has code live.', state: 'done' }
  if (deploying) return { ...base, detail: 'Deploying now…', state: 'checking' }
  return { ...base, detail: 'Puts the newest commit live.', state: 'todo' }
}

export function setupSteps(facts: SiteFacts): SetupStep[] {
  const steps: SetupStep[] = [
    {
      id: 'server-check',
      label: 'Server is ready to deploy',
      detail: facts.serverReady === false ? 'The server check found something to fix.' : 'Git, the deploy key and folder access are in place.',
      state: facts.serverReady === null ? 'checking' : facts.serverReady ? 'done' : 'todo'
    },
    deployStep(facts),
    httpsStep(facts.https)
  ]
  if (facts.scheduler === null || facts.scheduler === 'unknown') return steps
  return [...steps, {
    id: 'scheduler',
    label: 'Run the Laravel scheduler',
    detail: facts.scheduler === 'set' ? 'A cron job runs schedule:run every minute.' : 'Without it, scheduled tasks never run.',
    state: facts.scheduler === 'set' ? 'done' : 'todo'
  }]
}

export function worthDoing(facts: SiteFacts): WorthDoing[] {
  const items: WorthDoing[] = []
  if (facts.https === 'risk') items.push({ id: 'https', title: 'HTTPS needs attention', detail: 'A domain is broken, about to expire or not encrypted to the server.', actionLabel: 'Fix HTTPS' })
  if (facts.https === 'plain') items.push({ id: 'add-https', title: 'The site is on plain HTTP', detail: 'Visitors see "Not secure" and data travels unencrypted.', actionLabel: 'Add HTTPS' })
  if (facts.scheduler === 'missing') items.push({ id: 'scheduler', title: 'The Laravel scheduler is not set up', detail: 'Scheduled tasks never run without a cron job for schedule:run.', actionLabel: 'Add cron job' })
  if (facts.serverReady === false) items.push({ id: 'server-check', title: 'The server check found a problem', detail: 'The next deploy may fail until it is fixed.', actionLabel: 'Open check' })
  return items
}
