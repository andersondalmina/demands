import type { DemandsApi } from '@shared/types'
import { Demands } from './components/Demands'
import { Description } from './components/Description'
import { ProjectHeader } from './components/ProjectHeader'
import { Sidebar } from './components/Sidebar'
import { Updates } from './components/Updates'
import { useProjects } from './hooks/useProjects'
import { useTheme } from './hooks/useTheme'

export function App({ api }: { api: DemandsApi }) {
  const state = useProjects(api)
  const { theme, toggle } = useTheme()
  const { selected } = state

  const confirmDelete = () => {
    if (window.confirm(`Delete “${selected?.title || 'Untitled project'}”? This cannot be undone.`)) void state.remove()
  }

  return (
    <div className="grid h-screen grid-cols-[minmax(220px,260px)_1fr]">
      <Sidebar
        projects={state.projects}
        selectedId={selected?.id ?? null}
        dark={theme === 'dark'}
        onSelect={(id) => void state.select(id)}
        onCreate={() => void state.create()}
        onToggleTheme={toggle}
      />
      <main className="flex min-w-0 flex-col gap-[18px] overflow-y-auto px-7 pb-7 pt-5">
        {state.loaded && !selected && (
          <p className="m-auto text-muted">Create your first project with “New project”.</p>
        )}
        {selected && (
          <>
            <ProjectHeader key={selected.id} project={selected} onPatch={(p) => void state.patch(p)} onDelete={confirmDelete} />
            <div className="flex flex-wrap items-start gap-5">
              <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-5">
                <Description key={selected.id} value={selected.description} onCommit={(description) => void state.patch({ description })} />
                <Demands
                  demands={selected.demands}
                  onAdd={(text, owner) => void state.addDemand(text, owner)}
                  onToggle={(id, done) => void state.setDemandDone(id, done)}
                  onDelete={(id) => void state.deleteDemand(id)}
                />
              </div>
              <Updates updates={selected.updates} onPost={(text) => void state.addUpdate(text)} />
            </div>
          </>
        )}
      </main>
    </div>
  )
}
