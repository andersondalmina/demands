import type { ComponentProps, ReactNode, SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'

/** shadcn-style building blocks. Class strings are written out in full so Tailwind can see them. */
const VARIANTS = {
  default: 'border-transparent bg-primary text-primary-foreground shadow-xs',
  brand: 'border-transparent bg-brand text-white shadow-xs',
  outline: 'border-input bg-card shadow-xs hover:bg-accent',
  secondary: 'border-transparent bg-secondary hover:bg-accent',
  ghost: 'border-transparent hover:bg-accent',
  destructive: 'border-transparent bg-destructive text-background',
  link: 'border-transparent text-brand-ink hover:underline'
}

const SIZES = {
  md: 'h-9 gap-2 rounded-lg px-4 text-sm',
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-[13px]',
  xs: 'h-[26px] gap-1 rounded-md px-2 text-xs',
  icon: 'size-8 rounded-lg',
  'icon-xs': 'size-[26px] rounded-md',
  round: 'size-[22px] rounded-full',
  inline: 'text-xs'
}

export const buttonClass = (variant: keyof typeof VARIANTS = 'default', size: keyof typeof SIZES = 'md') =>
  `inline-flex flex-none items-center justify-center whitespace-nowrap border font-medium disabled:pointer-events-none disabled:opacity-35 ${VARIANTS[variant]} ${SIZES[size]}`

/** Every `<button>` prop, `ref` included. */
interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

export function Button({ variant, size, className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest} />
}

/** Base for text inputs; add a height, width and text size at the call site. */
export const inputClass = 'rounded-lg border border-input px-2.5 shadow-xs placeholder:text-muted-foreground'
export const labelClass = 'text-xs font-medium text-muted-foreground'
export const pageTitleClass = 'm-0 text-2xl font-bold tracking-tight'
export const rowButtonClass = 'flex w-full items-center gap-2.5 rounded-md text-left hover:bg-sidebar-accent'

export function Select({ className = '', wrapperClass = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { wrapperClass?: string }) {
  return (
    <span className={`relative inline-flex ${wrapperClass}`}>
      <select className={`w-full cursor-pointer appearance-none rounded-lg border border-input bg-card pr-7 shadow-xs ${className}`} {...rest}>
        {children}
      </select>
      <Icon name="chevronDown" size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-55" />
    </span>
  )
}

interface CardProps {
  title?: ReactNode
  description?: ReactNode
  aside?: ReactNode
  children?: ReactNode
  className?: string
}

export const cardClass = 'rounded-xl border border-border bg-card shadow-xs'

export function Card({ title, description, aside, children, className = '' }: CardProps) {
  return (
    <section className={`flex flex-col ${cardClass} ${className}`}>
      {title && (
        <div className="flex items-center gap-2 px-5 pt-4">
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[15px] font-semibold leading-tight">{title}</h2>
            {description && <p className="m-0 mt-1 text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

export function Badge({ className = 'border-border', children }: { className?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-md border px-2 text-xs font-medium ${className}`}>
      {children}
    </span>
  )
}

export function Checkbox({ checked, label, onToggle }: { checked: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`flex size-4 flex-none items-center justify-center rounded border p-0 text-primary-foreground shadow-xs ${
        checked ? 'border-primary bg-primary' : 'border-input bg-card'
      }`}
    >
      {checked && <Icon name="check" size={12} strokeWidth={3} />}
    </button>
  )
}

export function Switch({ checked, label, onToggle }: { checked: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`inline-flex h-[18px] w-8 flex-none items-center rounded-full p-px ${checked ? 'bg-primary' : 'bg-input'}`}
    >
      <span className={`size-4 rounded-full bg-background transition-transform motion-reduce:transition-none ${checked ? 'translate-x-3.5' : ''}`} />
    </button>
  )
}

interface TabsProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** Segmented control; the buttons are toggles, so they use aria-pressed. */
export function Tabs<T extends string>({ label, value, options, onChange }: TabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex h-[34px] items-center rounded-[9px] bg-muted p-[3px] text-muted-foreground">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-full rounded-md px-2.5 text-[13px] font-medium ${o.value === value ? 'bg-card text-foreground shadow-sm' : ''}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const Dot = ({ className }: { className: string }) => <span aria-hidden="true" className={`size-2 flex-none rounded-full ${className}`} />
