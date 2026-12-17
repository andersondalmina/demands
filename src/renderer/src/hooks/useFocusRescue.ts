import { useEffect } from 'react'

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

const usable = (el: Element) => el.isConnected && !el.closest('[inert]') && !(el as HTMLButtonElement).disabled

/**
 * Keeps keyboard users in place when the control they are on disappears: the Delete button of a deleted row,
 * an Edit button swapped for its editor, the close button of a message. The browser would move focus to the
 * page itself; instead it goes to whatever now follows the control that came before the lost one.
 */
export function useFocusRescue() {
  useEffect(() => {
    let current: Element | null = null
    let order: Element[] = [] // the focusable controls when `current` got focus

    const remember = (e: FocusEvent) => {
      current = e.target as Element
      order = [...document.querySelectorAll(FOCUSABLE)]
    }

    const rescue = () => {
      if (!current || current.isConnected) return
      const at = order.indexOf(current)
      current = null
      if (at < 0) return
      const before = order.slice(0, at).reverse().find(usable)
      const now = [...document.querySelectorAll(FOCUSABLE)].filter(usable)
      const target = before ? (now[now.indexOf(before) + 1] ?? before) : now[0]
      ;(target as HTMLElement | undefined)?.focus()
    }

    const observer = new MutationObserver(rescue)
    observer.observe(document.body, { childList: true, subtree: true })
    document.addEventListener('focusin', remember)
    return () => {
      observer.disconnect()
      document.removeEventListener('focusin', remember)
    }
  }, [])
}
