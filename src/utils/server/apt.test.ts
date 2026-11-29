import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { APT_UPDATE } from './apt'

describe('APT_UPDATE', () => {
  let root = ''

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'apt-update-'))
    mkdirSync(join(root, 'bin'))
    mkdirSync(join(root, 'etc/apt/sources.list.d'), { recursive: true })
  })

  afterEach(() => rmSync(root, { recursive: true, force: true }))

  const fakeAptGet = (exitCode: number) => {
    writeFileSync(join(root, 'bin/apt-get'), `#!/bin/sh\nexit ${exitCode}\n`)
    chmodSync(join(root, 'bin/apt-get'), 0o755)
  }

  const run = () =>
    spawnSync('sh', ['-c', `set -e\n${APT_UPDATE.replaceAll('/etc/apt', join(root, 'etc/apt'))}\necho after`], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` }
    })

  const addOndrejPpa = () =>
    writeFileSync(join(root, 'etc/apt/sources.list.d/ondrej-ubuntu-php-noble.sources'), 'URIs: https://ppa.launchpadcontent.net/ondrej/php/ubuntu/\n')

  it('says how to move off the frozen ondrej PPA when the update fails with it configured', () => {
    fakeAptGet(100)
    addOndrejPpa()
    const result = run()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('ondrej/php PPA')
    expect(result.stderr).toContain('https://launchpad.net/~ondrej/+archive/ubuntu/php')
    expect(result.stdout).not.toContain('after')
  })

  it('fails without the PPA message when the PPA is not configured', () => {
    fakeAptGet(100)
    const result = run()
    expect(result.status).toBe(1)
    expect(result.stderr).not.toContain('ondrej')
  })

  it('ignores a commented-out PPA line and backup files that apt does not read', () => {
    fakeAptGet(100)
    writeFileSync(join(root, 'etc/apt/sources.list'), '# deb http://ppa.launchpad.net/ondrej/php/ubuntu focal main # disabled on upgrade to jammy\n')
    writeFileSync(join(root, 'etc/apt/sources.list.d/ondrej-ubuntu-php-jammy.list.save'), 'deb https://ppa.launchpadcontent.net/ondrej/php/ubuntu/ jammy main\n')
    const result = run()
    expect(result.status).toBe(1)
    expect(result.stderr).not.toContain('ondrej')
  })

  it('goes on when the update works, even with the PPA configured', () => {
    fakeAptGet(0)
    addOndrejPpa()
    const result = run()
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('after')
  })
})
