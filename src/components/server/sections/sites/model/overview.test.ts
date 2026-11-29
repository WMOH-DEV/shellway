import { describe, expect, it } from 'vitest'
import { makeRecord, makeSummary } from '@/utils/deploy/testSummary'
import { heroView, setupSteps, worthDoing, type SiteFacts } from './overview'

const healthy: SiteFacts = { serverReady: true, deployed: true, deploying: false, https: 'done', scheduler: 'set' }

describe('heroView', () => {
  it('says what state the site is in', () => {
    expect(heroView(makeSummary())).toEqual({ title: 'Live and up to date', tone: 'success' })
    expect(heroView(makeSummary({ state: { remoteHead: 'bbb', behind: 3 } }))).toEqual({ title: 'Live · 3 commits not deployed yet', tone: 'info' })
    expect(heroView(makeSummary({ history: [makeRecord({ status: 'failed' })] })).tone).toBe('error')
    expect(heroView(makeSummary({ state: { current: '' } })).title).toBe('Not deployed yet')
  })
})

describe('setupSteps', () => {
  it('lists each step with its state, and the scheduler only when it is known', () => {
    const steps = setupSteps({ serverReady: null, deployed: false, deploying: false, https: 'plain', scheduler: 'unknown' })
    expect(steps.map((s) => [s.id, s.state])).toEqual([['server-check', 'checking'], ['deploy', 'todo'], ['add-https', 'todo']])
    expect(setupSteps({ ...healthy, scheduler: 'missing' }).at(-1)).toMatchObject({ id: 'scheduler', state: 'todo' })
    expect(setupSteps(healthy).every((s) => s.state === 'done')).toBe(true)
    expect(setupSteps({ ...healthy, https: 'unmatched' })[2]).toMatchObject({ id: 'add-domain', state: 'todo' })
    expect(setupSteps({ ...healthy, https: 'unverified' })[2]).toMatchObject({ id: 'https', state: 'todo' })
    expect(setupSteps({ ...healthy, deployed: false, deploying: true })[1]).toMatchObject({ id: 'deploy', state: 'checking' })
  })
})

describe('worthDoing', () => {
  it('is empty for a healthy site', () => {
    expect(worthDoing(healthy)).toEqual([])
    expect(worthDoing({ ...healthy, scheduler: null })).toEqual([])
  })

  it('suggests what is missing, most urgent first', () => {
    expect(worthDoing({ serverReady: false, deployed: true, deploying: false, https: 'risk', scheduler: 'missing' }).map((i) => i.id)).toEqual(['https', 'scheduler', 'server-check'])
    expect(worthDoing({ ...healthy, https: 'plain' }).map((i) => i.actionLabel)).toEqual(['Add HTTPS'])
  })
})
