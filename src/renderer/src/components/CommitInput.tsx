import { useEffect, useRef, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'defaultValue' | 'onChange'> & {
  value: string
  onCommit: (value: string) => void
  /** Restore the saved value instead of committing an empty one. */
  required?: boolean
}

/** Uncontrolled input that saves on blur or Enter, only when the value changed. */
export function CommitInput({ value, onCommit, onBlur, onKeyDown, required, ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null)

  // Follow changes made elsewhere (undo, rename) without clobbering what is being typed.
  useEffect(() => {
    const el = ref.current
    if (el && el !== document.activeElement) el.value = value
  }, [value])

  return (
    <input
      {...rest}
      ref={ref}
      defaultValue={value}
      onBlur={(e) => {
        const el = e.currentTarget
        if (required && !el.value.trim()) el.value = value
        else if (el.value !== value) onCommit(el.value)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        onKeyDown?.(e)
      }}
    />
  )
}
