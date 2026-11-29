import { describe, expect, it } from 'vitest'
import type { ServerFacts } from '../../../types/server/core'
import type { CronEntry, CrontabFacts } from '../jobs/types'
import { logErrorSummary, siteWorkload } from './overview'

const cron = (command: string): CronEntry => ({ ref: 'r', user: 'deploy', source: 'crontab', line: 1, expression: '* * * * *', command, shellway: null, lastRun: null })

const crontabFacts = (entries: CronEntry[], system: CronEntry[] = [], readsOthers = true): ServerFacts => ({
  'jobs.crontabs': { status: 'ok', at: 1, data: { installed: true, self: 'root', readsOthers, crontabs: [{ user: 'deploy', sha256: '', text: '', entries }], system } satisfies CrontabFacts }
})

describe('logErrorSummary', () => {
  it('counts Laravel error lines and keeps the newest one', () => {
    const text = [
      '[2026-11-29 09:00:00] production.INFO: started',
      '[2026-11-29 10:12:56] production.ERROR: SQLSTATE[HY000] [2002] Connection refused {"exception":"..."}',
      '#0 /var/www/app/vendor/laravel/framework/src/Database/Connection.php(1)',
      '[2026-11-29T11:00:01.123456+00:00] local.CRITICAL: Out of memory',
      ''
    ].join('\n')
    expect(logErrorSummary(text)).toEqual({ count: 2, last: { at: '2026-11-29 11:00:01', message: 'Out of memory' } })
  })

  it('finds nothing in a quiet log', () => {
    expect(logErrorSummary('[2026-11-29 09:00:00] production.WARNING: slow query\n')).toEqual({ count: 0, last: null })
  })
})

const supervisor = (programs: { command: string; directory?: string }[]): ServerFacts => ({
  'jobs.supervisor': {
    status: 'ok',
    at: 1,
    data: {
      installed: true,
      running: true,
      programs: programs.map((p, i) => ({ name: `p${i}`, file: null, command: p.command, directory: p.directory ?? '', user: 'deploy', numprocs: 1, autostart: true, stdoutLogfile: '', shellway: false, processes: [] })),
      files: [{ path: '/etc/supervisor/conf.d/app.conf', content: 'command=php /var/www/app/artisan queue:work' }],
      services: {},
      appEnv: {}
    }
  }
})

describe('siteWorkload', () => {
  it('sees a cron job that runs schedule:run in the site folder', () => {
    expect(siteWorkload(crontabFacts([cron('cd /var/www/app && php artisan schedule:run >> /dev/null 2>&1')]), '/var/www/app').scheduler).toBe('set')
    expect(siteWorkload(crontabFacts([], [cron('cd /var/www/app/current && php8.4 artisan schedule:run')]), '/var/www/app/').scheduler).toBe('set')
    expect(siteWorkload(crontabFacts([cron('cd "/var/www/app" && php artisan schedule:run')]), '/var/www/app').scheduler).toBe('set')
  })

  it('sees a schedule:work worker', () => {
    expect(siteWorkload(supervisor([{ command: 'php /var/www/app/artisan schedule:work' }]), '/var/www/app').scheduler).toBe('set')
  })

  it('reports the scheduler missing only when every crontab could be read', () => {
    const other = cron('cd /var/www/application && php artisan schedule:run')
    expect(siteWorkload(crontabFacts([other]), '/var/www/app').scheduler).toBe('missing')
    expect(siteWorkload(crontabFacts([other], [], false), '/var/www/app').scheduler).toBe('unknown')
  })

  it('does not guess before the cron check ran', () => {
    expect(siteWorkload({}, '/var/www/app').scheduler).toBe('unknown')
    expect(siteWorkload({ 'jobs.crontabs': { status: 'unavailable', reason: 'no cron', at: 1 } }, '/var/www/app').scheduler).toBe('unknown')
  })

  it('counts each worker and cron job once, and only those of this site', () => {
    const facts = {
      ...supervisor([
        { command: 'php /var/www/app/current/artisan queue:work --tries=3' },
        { command: 'php artisan horizon', directory: '/var/www/app' },
        { command: 'node server.js', directory: '/var/www/app' },
        { command: 'php /var/www/blog/artisan queue:work' }
      ]),
      ...crontabFacts([cron('cd /var/www/app && php artisan schedule:run'), cron('cd /var/www/blog && php artisan queue:work --stop-when-empty')])
    }
    expect(siteWorkload(facts, '/var/www/app')).toEqual({ queueWorkers: 2, otherWorkers: 1, cronJobs: 1, scheduler: 'set' })
  })
})
