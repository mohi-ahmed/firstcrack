import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { List, MagnifyingGlass, ShoppingBagOpen, X } from '@phosphor-icons/react'
import { navigationItems, pageHref, type NavigationHandler, type Page } from '../navigation'

type HeaderProps = {
  onNotice: (value: string) => void
  page: Page
  stage: number
  onNavigate: NavigationHandler
}

export function Header({ onNotice, page, stage, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const mobileNavId = useId()
  const menuToggleRef = useRef<HTMLButtonElement>(null)

  function activateLink(event: MouseEvent<HTMLAnchorElement>, destination: Page) {
    onNavigate(event, destination)
    if (event.defaultPrevented) {
      if (menuOpen && destination === page) menuToggleRef.current?.focus()
      setMenuOpen(false)
    }
  }

  const handleHeaderKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || !menuOpen) return
    event.preventDefault()
    setMenuOpen(false)
    menuToggleRef.current?.focus()
  }

  return (
    <header className={`header ${menuOpen ? 'mobile-menu-open' : ''}`} onKeyDown={handleHeaderKeyDown}>
      <a className="wordmark" href={pageHref('roasts', stage)} aria-label="First Crack home" onClick={(event) => activateLink(event, 'roasts')}>
        FIRST<br />CRACK
      </a>

      <nav className="primary-nav" aria-label="Primary navigation">
        {navigationItems.map((item) => (
          <a key={item.page} href={pageHref(item.page, stage)} aria-current={page === item.page ? 'page' : undefined} onClick={(event) => activateLink(event, item.page)}>
            {item.label}
          </a>
        ))}
      </nav>

      <div className="header-actions">
        <button type="button" aria-label="Search (demo)" title="Search demo" onClick={() => onNotice('Search is a preview control in this demo.')}>
          <MagnifyingGlass size={19} />
        </button>
        <button type="button" aria-label="Shopping bag (demo)" title="Shopping bag demo" onClick={() => onNotice('Your demo bag is empty.')}>
          <ShoppingBagOpen size={20} />
        </button>
        <button
          ref={menuToggleRef}
          type="button"
          className="mobile-menu-toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls={mobileNavId}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <List size={21} />}
        </button>
      </div>

      <nav id={mobileNavId} className="mobile-nav" aria-label="Mobile navigation" hidden={!menuOpen}>
        {navigationItems.map((item) => (
          <a key={item.page} href={pageHref(item.page, stage)} aria-current={page === item.page ? 'page' : undefined} onClick={(event) => activateLink(event, item.page)}>
            {item.label}
          </a>
        ))}
      </nav>

      <div className="nav-rule"><i /></div>
    </header>
  )
}
