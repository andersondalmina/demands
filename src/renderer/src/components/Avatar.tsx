import { avatarColor, initials } from '../lib/people'

export function Avatar({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex flex-none items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size <= 22 ? 10 : 11 }}
    >
      {initials(name)}
    </span>
  )
}
