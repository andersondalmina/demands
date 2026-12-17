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
  await page.getByRole('button', { name: 'New project' }).first().waitFor()
  return page
}

describe('Electron app', () => {
  it('runs isolated, saves to SQLite and keeps data after a restart', async () => {
    const page = await launch()

    // Renderer is sandboxed: only the bridge exists, no Node.
    expect(await page.evaluate(() => typeof (window as never as { require?: unknown }).require)).toBe('undefined')
    expect(await page.evaluate(() => typeof window.api.listProjects)).toBe('function')

    await page.getByRole('button', { name: 'New project' }).first().click()
    await page.getByLabel('Project title').fill('Supplier portal')
    await page.getByLabel('Owner', { exact: true }).fill('Ana Souza')
    await page.getByLabel('Description in markdown').fill('## Goal\nShip **it**')
    await page.getByLabel('New demand', { exact: true }).fill('Export list')
    await page.getByLabel('Responsible', { exact: true }).fill('Bruno Lima')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByLabel('Write an update').fill('Kickoff done')
    await page.getByRole('button', { name: 'Post update' }).click()
    await page.getByRole('list', { name: 'Updates' }).getByText('Kickoff done').waitFor()

    await page.getByRole('button', { name: 'Preview' }).click()
    await page.getByRole('heading', { name: 'Goal' }).waitFor()
    expect(await page.locator('.md strong').textContent()).toBe('it')

    await app!.close()
    app = undefined

    const again = await launch()
    await again.getByRole('navigation', { name: 'Projects' }).getByText('Supplier portal').waitFor()
    expect(await again.getByLabel('Owner', { exact: true }).inputValue()).toBe('Ana Souza')
    expect(await again.getByLabel('Demand', { exact: true }).inputValue()).toBe('Export list')
    expect(await again.getByLabel('Responsible for Export list').inputValue()).toBe('Bruno Lima')
    await again.getByRole('list', { name: 'Updates' }).getByText('Kickoff done').waitFor()
    await again.getByRole('heading', { name: 'Goal' }).waitFor()

    // The timeline opens on today, even when a project started long ago.
    const daysFromToday = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString('sv')
    const enter = async (label: string, value: string) => {
      const field = again.getByLabel(label, { exact: true })
      await field.fill(value)
      await field.press('Enter')
    }
    await enter('Start date', daysFromToday(-700))
    await enter('Due date', daysFromToday(10))
    await again.getByText(/^Due date set to/).waitFor()
    const views = again.getByRole('navigation', { name: 'Views' })
    await views.getByRole('button', { name: /Timeline/ }).click()
    const chart = (await again.getByRole('region', { name: 'Project timeline' }).boundingBox())!
    const today = (await again.getByText('Today', { exact: true }).boundingBox())!
    expect(today.x).toBeGreaterThan(chart.x + 240)
    expect(today.x + today.width).toBeLessThan(chart.x + chart.width)
    await views.getByRole('button', { name: /Projects/ }).click()

    // Closing the delete dialog returns focus to the button that opened it.
    const focusedName = () => again.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent)
    await again.getByRole('button', { name: 'Delete project' }).click()
    expect(await focusedName()).toBe('Cancel')
    await again.keyboard.press('Escape')
    expect(await focusedName()).toBe('Delete project')

    // A rejected change is reported with the main process's own reason.
    await enter('Due date', '2150-01-01')
    await again.getByRole('alert').getByText('Dates must be between 1970 and 2099').waitFor()
    await again.getByText('Not saved').waitFor()
    expect(await again.getByLabel('Due date', { exact: true }).inputValue()).toBe('2150-01-01')
  })
})
