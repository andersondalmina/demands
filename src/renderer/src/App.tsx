import { useEffect, useRef, useState } from 'react'
import type { Demand, DemandsApi, ProjectUpdate } from '@shared/types'
import { Demands } from './components/Demands'
import { Description } from './components/Description'
import { Icon } from './components/Icon'
import { ConfirmDialog, NotificationPreview, UndoToast } from './components/Overlays'
import { PeopleView } from './components/PeopleView'
import { ProjectHeader } from './components/ProjectHeader'
import { Sidebar, type View } from './components/Sidebar'
import { TimelineView } from './components/TimelineView'
import { Button, cardClass } from './components/ui'
import { Updates } from './components/Updates'
import { WeekView } from './components/WeekView'
import { useProjects } from './hooks/useProjects'
import { useReminder } from './hooks/useReminder'
import { useTheme } from './hooks/useTheme'
import { useToday } from './hooks/useToday'
import { allNames, titleOf, visibleProjects, type Filter, type Sort } from './lib/projects'
import { reminderMessage } from './lib/reminder'
import type { Zoom } from './lib/timeline'

interface Toast {
  text: string
  restore: () => Promise<void>
}

export function App({ api }: { api: DemandsApi }) {
  const { loaded, projects, selected, select, write } = useProjects(api)
  const { theme, toggle } = useTheme()
  const today = useToday()
  const reminder = useReminder(api)

  const [view, setView] = useState<View>('projects')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('created')
  const [zoom, setZoom] = useState<Zoom>('weeks')
  const [person, setPerson] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [preview, setPreview] = useState(false)
  const main = useRef<HTMLElement>(null)

  const visible = visibleProjects(projects, filter, query, sort)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 8000)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!preview) return
    const timer = setTimeout(() => setPreview(false), 7000)
    return () => clearTimeout(timer)
  }, [preview])

  // A new view or project starts at the top.
  useEffect(() => {
    if (main.current) main.current.scrollTop = 0
  }, [view, selected?.id])

  const open = (id: number) => {
    select(id)
    setView('projects')
  }

  const create = async () => {
    await write(async () => select((await api.createProject()).id))
    setView('projects')
    setFilter('all')
    setQuery('')
  }

  /** Deletes right away and offers to put it back. */
  const remove = async (text: string, run: () => Promise<void>, restore: () => Promise<void>) => {
    await write(run)
    setToast({ text, restore })
  }

  const undo = () => {
    if (!toast) return
    setToast(null)
    void write(toast.restore)
  }

  const deleteProject = () => {
    if (!selected) return
    const snapshot = selected
    setConfirmingDelete(false)
    void remove(
      `Deleted “${titleOf(snapshot)}”`,
      () => api.deleteProject(snapshot.id),
      async () => {
        await api.restoreProject(snapshot)
        select(snapshot.id)
      }
    )
  }

  const deleteDemand = (demand: Demand) =>
    void remove(`Deleted demand “${demand.text}”`, () => api.deleteDemand(demand.id), () => api.restoreDemand(demand))

  const deleteUpdate = (update: ProjectUpdate) =>
    void remove('Deleted update', () => api.deleteUpdate(update.id), () => api.restoreUpdate(update))

  return (
    <>
      <datalist id="people-list">
        {allNames(projects).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div inert={confirmingDelete} className="grid h-screen grid-cols-[256px_minmax(0,1fr)] grid-rows-[100%]">
        <Sidebar
          projects={projects}
          visible={visible}
          today={today}
          view={view}
          selectedId={view === 'projects' || view === 'timeline' ? (selected?.id ?? null) : null}
          query={query}
          filter={filter}
          sort={sort}
          dark={theme === 'dark'}
          onView={setView}
          onSelect={(id) => {
            select(id)
            if (view !== 'timeline') setView('projects')
          }}
          onCreate={() => void create()}
          onQuery={setQuery}
          onFilter={setFilter}
          onSort={setSort}
          onToggleTheme={toggle}
        />
        <main ref={main} className="flex min-w-0 flex-col gap-5 overflow-y-auto px-8 pb-8 pt-6">
          {view === 'projects' && loaded && !selected && (
            <div className={`${cardClass} mx-auto my-20 flex max-w-[420px] flex-col items-center gap-2.5 p-8 text-center`}>
              <h1 className="m-0 text-lg font-semibold">No project selected</h1>
              <p className="m-0 text-muted-foreground">Pick a project in the side menu or start a new one.</p>
              <Button onClick={() => void create()}>New project</Button>
            </div>
          )}

          {view === 'projects' && selected && (
            <>
              {selected.archived && (
                <div role="status" className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
                  <Icon name="archive" />
                  <div className="flex-1">
                    <div className="font-medium">This project is archived</div>
                    <div className="text-[13px] text-muted-foreground">It's hidden from the list, timeline and This week.</div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void write(() => api.updateProject(selected.id, { archived: false }))}>
                    Unarchive
                  </Button>
                </div>
              )}
              <ProjectHeader
                key={`header-${selected.id}`}
                project={selected}
                today={today}
                onPatch={(patch) => void write(() => api.updateProject(selected.id, patch))}
                onDelete={() => setConfirmingDelete(true)}
                onShowTimeline={() => setView('timeline')}
              />
              <div className="flex flex-wrap items-start gap-5">
                <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-5">
                  <Description
                    key={selected.id}
                    value={selected.description}
                    onCommit={(description) => void write(() => api.updateProject(selected.id, { description }))}
                  />
                  <Demands
                    key={`demands-${selected.id}`}
                    demands={selected.demands}
                    today={today}
                    onAdd={(text, owner, due) => void write(() => api.addDemand(selected.id, text, owner, due))}
                    onUpdate={(id, patch) => void write(() => api.updateDemand(id, patch))}
                    onMove={(id, direction) => void write(() => api.moveDemand(id, direction))}
                    onDelete={deleteDemand}
                  />
                </div>
                <Updates
                  key={`updates-${selected.id}`}
                  updates={selected.updates}
                  onPost={(text) => void write(() => api.addUpdate(selected.id, text))}
                  onEdit={(id, text) => void write(() => api.editUpdate(id, text))}
                  onDelete={deleteUpdate}
                />
              </div>
            </>
          )}

          {view === 'week' && (
            <WeekView
              projects={projects}
              today={today}
              reminder={reminder}
              onOpen={open}
              onDone={(id) => void write(() => api.updateDemand(id, { done: true }))}
              onPreviewReminder={() => setPreview(true)}
            />
          )}

          {view === 'timeline' && (
            <TimelineView projects={visible} today={today} selectedId={selected?.id ?? null} zoom={zoom} onZoom={setZoom} onOpen={open} />
          )}

          {view === 'people' && (
            <PeopleView
              projects={projects}
              today={today}
              selected={person}
              onSelect={setPerson}
              onRename={(from, to) => void write(() => api.renamePerson(from, to))}
              onToggle={(id, done) => void write(() => api.updateDemand(id, { done }))}
              onOpen={open}
            />
          )}
        </main>
      </div>

      {confirmingDelete && selected && (
        <ConfirmDialog title="Delete this project?" confirmLabel="Delete project" onConfirm={deleteProject} onCancel={() => setConfirmingDelete(false)}>
          “{titleOf(selected)}” and its demands and updates will be removed. You can undo right after deleting.
        </ConfirmDialog>
      )}
      {toast && <UndoToast text={toast.text} onUndo={undo} onClose={() => setToast(null)} />}
      {preview && <NotificationPreview time={reminder.time} {...reminderMessage(projects, today)} onClose={() => setPreview(false)} />}
    </>
  )
}
