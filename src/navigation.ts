import type { MouseEvent } from 'react'

export type Page = 'roasts' | 'beans' | 'brew-guide' | 'story'
export type NavigationHandler = (event: MouseEvent<HTMLAnchorElement>, page: Page, stage?: number) => void

export const navigationItems: { page: Page; label: string }[] = [
  { page: 'beans', label: 'Beans' },
  { page: 'roasts', label: 'Roasts' },
  { page: 'brew-guide', label: 'Brew Guide' },
  { page: 'story', label: 'Story' },
]

export function readPage(params: URLSearchParams): Page {
  const page = params.get('page')
  return page === 'beans' || page === 'brew-guide' || page === 'story' ? page : 'roasts'
}

export function pageHref(page: Page, stage?: number) {
  const url = new URL(window.location.href)
  url.searchParams.delete('scene')
  url.searchParams.delete('stage')
  if (page === 'roasts') url.searchParams.delete('page')
  else url.searchParams.set('page', page)
  if (stage !== undefined) url.searchParams.set('stage', String(stage))
  url.hash = ''
  return url.pathname + url.search
}
