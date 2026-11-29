import type { ServerFacts } from '../../../types/server/core'
import { CRONTABS_PROBE, PM2_PROBE, SUPERVISOR_PROBE, type CronEntry, type CrontabFacts, type Pm2Facts, type SupervisorFacts } from '../jobs/types'

export type SchedulerState = 'set' | 'missing' | 'unknown'

export interface LogError {
  at: string
  message: string
}

export interface LogErrorSummary {
  count: number
  last: LogError | null
}

export interface SiteWorkload {
  queueWorkers: number
  otherWorkers: number
  cronJobs: number
  scheduler: SchedulerState
}

const SCHEDULER = /\bschedule:(run|work)\b/
const QUEUE_WORKER = /\b(queue:work|queue:listen|horizon)\b/
const LARAVEL_ERROR = /^\[(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2})[^\]]*\]\s+[\w-]+\.(ERROR|CRITICAL|ALERT|EMERGENCY):\s*(.*)$/
const MAX_MESSAGE = 160
const PATH_END = /^($|[/\s"';&|)])/

export function logErrorSummary(text: string): LogErrorSummary {
  const errors = text.split('\n').flatMap((line) => {
    const match = LARAVEL_ERROR.exec(line)
    return match ? [{ at: match[1].replace('T', ' '), message: match[3].slice(0, MAX_MESSAGE) }] : []
  })
  return { count: errors.length, last: errors.at(-1) ?? null }
}

const trimmed = (path: string): string => path.replace(/\/+$/, '')

function mentionsSite(text: string, sitePath: string): boolean {
  const base = trimmed(sitePath)
  if (base === '') return false
  for (let at = text.indexOf(base); at !== -1; at = text.indexOf(base, at + 1)) {
    if (PATH_END.test(text.slice(at + base.length))) return true
  }
  return false
}

function okData<T>(facts: ServerFacts, id: string): T | null {
  const result = facts[id]
  return result?.status === 'ok' ? (result.data as T) : null
}

interface Worker {
  command: string
}

function siteWorkers(facts: ServerFacts, sitePath: string): Worker[] {
  const programs = okData<SupervisorFacts>(facts, SUPERVISOR_PROBE)?.programs ?? []
  const apps = okData<Pm2Facts>(facts, PM2_PROBE)?.apps ?? []
  return [
    ...programs.filter((p) => mentionsSite(p.command, sitePath) || mentionsSite(p.directory, sitePath)).map((p) => ({ command: p.command })),
    ...apps.filter((a) => mentionsSite(a.cwd, sitePath) || mentionsSite(a.script, sitePath)).map((a) => ({ command: a.script }))
  ]
}

function siteCronEntries(crontabs: CrontabFacts, sitePath: string): CronEntry[] {
  const entries = [...crontabs.crontabs.flatMap((crontab) => crontab.entries), ...crontabs.system]
  return entries.filter((entry) => mentionsSite(entry.command, sitePath))
}

function schedulerState(workers: Worker[], cron: CronEntry[] | null, crontabs: CrontabFacts | null): SchedulerState {
  if ([...workers, ...(cron ?? [])].some((job) => SCHEDULER.test(job.command))) return 'set'
  return crontabs?.readsOthers ? 'missing' : 'unknown'
}

export function siteWorkload(facts: ServerFacts, sitePath: string): SiteWorkload {
  const workers = siteWorkers(facts, sitePath)
  const crontabs = okData<CrontabFacts>(facts, CRONTABS_PROBE)
  const cron = crontabs ? siteCronEntries(crontabs, sitePath) : null
  const queueWorkers = workers.filter((w) => QUEUE_WORKER.test(w.command)).length
  return {
    queueWorkers,
    otherWorkers: workers.length - queueWorkers,
    cronJobs: cron?.length ?? 0,
    scheduler: schedulerState(workers, cron, crontabs)
  }
}
