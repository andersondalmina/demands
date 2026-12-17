import { avatarColor, initials } from '../lib/people'

const SIZES = { sm: 'size-5 text-[9px]', md: 'size-8 text-[11px]', lg: 'size-12 text-base' }

export function Avatar({ name, size = 'sm', className = '' }: { name: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex flex-none items-center justify-center rounded-full font-semibold text-white ${SIZES[size]} ${className}`}
      style={{ background: avatarColor(name) }}
    >
      {initials(name)}
    </span>
  )
}
