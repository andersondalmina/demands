import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { Button } from './ui'

interface ConfirmProps {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/** Modal confirmation. Render it outside the `inert` app shell so focus stays inside. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }: ConfirmProps) {
  const cancel = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    cancel.current?.focus()
    return () => before?.focus()
  }, [])

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-overlay pt-44" onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        className="flex w-[440px] max-w-[calc(100%-32px)] flex-col gap-2 rounded-xl border border-border bg-background p-6 shadow-2xl"
      >
        <h2 id="confirm-title" className="m-0 text-lg font-semibold">
          {title}
        </h2>
        <p id="confirm-body" className="m-0 mb-3 leading-normal text-muted-foreground">
          {children}
        </p>
        <div className="flex justify-end gap-2">
          <button ref={cancel} type="button" onClick={onCancel} className="h-9 rounded-lg border border-input bg-card px-4 font-medium shadow-xs hover:bg-accent">
            Cancel
          </button>
          <Button variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

const toastClass = 'flex w-[360px] max-w-[calc(100vw-48px)] gap-3 rounded-lg border border-border bg-popover px-4 py-3.5 text-[13px] shadow-lg'

/** Bottom-right stack for error and undo messages. Always rendered, so screen readers notice what appears in it. */
export function Toasts({ children }: { children: ReactNode }) {
  return <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">{children}</div>
}

export function ErrorAlert({ title, detail, onClose }: { title: string; detail: string; onClose: () => void }) {
  return (
    <div role="alert" className={`${toastClass} items-start`}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-semibold text-destructive">{title}</span>
        <span className="break-words text-muted-foreground">{detail}</span>
      </div>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss error" onClick={onClose}>
        <Icon name="close" size={14} />
      </Button>
    </div>
  )
}

export function UndoToast({ text, onUndo, onClose }: { text: string; onUndo: () => void; onClose: () => void }) {
  return (
    <div role="status" className={`${toastClass} items-center`}>
      <span className="min-w-0 flex-1 break-words">{text}</span>
      <Button size="xs" onClick={onUndo}>
        Undo
      </Button>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss" onClick={onClose}>
        <Icon name="close" size={14} />
      </Button>
    </div>
  )
}

export function NotificationPreview({ time, title, body, onClose }: { time: string; title: string; body: string; onClose: () => void }) {
  return (
    <div role="status" aria-label="Notification preview" className={`${toastClass} fixed right-6 top-5 z-50 items-start`}>
      <div className="flex size-8 flex-none items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">D</div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex justify-between text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Demands</span>
          {time}
        </span>
        <span className="font-semibold">{title}</span>
        <span className="leading-snug text-muted-foreground">{body}</span>
      </div>
      <Button variant="ghost" size="icon-xs" aria-label="Close notification preview" onClick={onClose}>
        <Icon name="close" size={14} />
      </Button>
    </div>
  )
}
