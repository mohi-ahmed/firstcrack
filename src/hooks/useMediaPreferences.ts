import { useEffect, useState } from 'react'

function readMediaQuery(query: string, fallback: boolean) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return fallback
  return window.matchMedia(query).matches
}

export function useMediaQuery(query: string, fallback = false) {
  const [matches, setMatches] = useState(() => readMediaQuery(query, fallback))

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return

    const media = window.matchMedia(query)
    const sync = () => setMatches(media.matches)

    sync()
    media.addEventListener?.('change', sync)

    return () => media.removeEventListener?.('change', sync)
  }, [query])

  return matches
}

export function useMediaPreferences() {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const reducedTransparency = useMediaQuery('(prefers-reduced-transparency: reduce)')

  return { reducedMotion, reducedTransparency }
}

function readDocumentVisibility() {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden'
}

export function useDocumentVisibility() {
  const [documentVisible, setDocumentVisible] = useState(readDocumentVisibility)

  useEffect(() => {
    const sync = () => setDocumentVisible(readDocumentVisibility())
    document.addEventListener('visibilitychange', sync)
    sync()

    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  return documentVisible
}
