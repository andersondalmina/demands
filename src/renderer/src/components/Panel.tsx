import type { ReactNode } from 'react'

interface Props {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}

export function Panel({ title, aside, children, className = '' }: Props) {
  return (
    <section className={`overflow-hidden rounded-xl border border-line bg-card ${className}`}>
      <div className="flex items-center justify-between border-b border-hair px-3.5 py-2.5">
        <h2 className="m-0 text-[13px] font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
