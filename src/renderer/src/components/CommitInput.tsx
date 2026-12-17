import type { InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'defaultValue' | 'onChange'> & {
  value: string
  onCommit: (value: string) => void
}

/** Uncontrolled input that saves on blur or Enter, only when the value changed. Remount with `key` to reset. */
export function CommitInput({ value, onCommit, onBlur, onKeyDown, ...rest }: Props) {
  const commit = (el: HTMLInputElement) => {
    if (el.value !== value) onCommit(el.value)
  }
  return (
    <input
      {...rest}
      defaultValue={value}
      onBlur={(e) => {
        commit(e.currentTarget)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        onKeyDown?.(e)
      }}
    />
  )
}
