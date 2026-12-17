import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron, type ElectronApplication, type Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Requires `npm run build` first (the `e2e` script does it).
let dir: string
let app: ElectronApplication | undefined

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'demands-e2e-'))
})
afterAll(async () => {
  await app?.close()
  rmSync(dir, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await electron.launch({
    args: ['.', '--user-data-dir=' + join(dir, 'profile')],
    env: { ...process.env, DEMANDS_DB: join(dir, 'demands.db') }
  })
  const page = await app.firstWindow()
  await page.getByRole('button', { name: 'New project' }).waitFor()
  return page
}

describe('Electron app', () => {
  it('runs isolated, saves to SQLite and keeps data after a restart', async () => {
    const page = await launch()

    // Renderer is sandboxed: only the bridge exists, no Node.
    expect(await page.evaluate(() => typeof (window as never as { require?: unknown }).require)).toBe('undefined')
    expect(await page.evaluate(() => typeof window.api.listProjects)).toBe('function')

    await page.getByRole('button', { name: 'New project' }).click()
    await page.getByLabel('Project title').fill('Supplier portal')
    await page.getByLabel('Owner').fill('Ana Souza')
    await page.getByLabel('Description in markdown').fill('## Goal\nShip **it**')
    await page.getByLabel('New demand').fill('Export list')
    await page.getByLabel('Responsible').fill('Bruno Lima')
    await page.getByRole('button', { name: 'Add' }).click()
    await page.getByLabel('Write an update').fill('Kickoff done')
    await page.getByRole('button', { name: 'Post update' }).click()
    await page.getByText('Kickoff done').waitFor()

    await page.getByRole('button', { name: 'Preview' }).click()
    await page.getByRole('heading', { name: 'Goal' }).waitFor()
    expect(await page.locator('.md strong').textContent()).toBe('it')

    await app!.close()
    app = undefined

    const again = await launch()
    await again.getByRole('navigation', { name: 'Projects' }).getByText('Supplier portal').waitFor()
    expect(await again.getByLabel('Owner').inputValue()).toBe('Ana Souza')
    await again.getByText('Export list').waitFor()
    await again.getByText('Bruno Lima').waitFor()
    await again.getByText('Kickoff done').waitFor()
    await again.getByRole('heading', { name: 'Goal' }).waitFor()
  })
})
