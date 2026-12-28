import { useEffect, useMemo, useRef, useState } from 'react'
import { ChatCircleDots, X } from '@phosphor-icons/react'
import { Header } from './components/Header'
import { EditorialPage } from './components/EditorialPage'
import { ProductExperience } from './components/ProductExperience'
import { useDocumentVisibility, useMediaPreferences } from './hooks/useMediaPreferences'
import { useShowcaseSequence, type RoastScene } from './hooks/useShowcaseSequence'
import { pageHref, readPage, type NavigationHandler } from './navigation'

const stages = [
  { name: 'RAW', title: 'TURN THE DIAL.', flavor: 'RAW · GRASSY', temp: '165°C' },
  { name: 'LIGHT', title: 'LIGHT & BRIGHT.', flavor: 'FLORAL · CITRUS', temp: '196°C' },
  { name: 'MEDIUM', title: 'SMOOTH OPERATOR.', flavor: 'FLORAL · NUTTY', temp: '218°C' },
  { name: 'DARK', title: 'DARK, DEEP, DONE.', flavor: 'SMOKY · BOLD', temp: '225°C' },
] as const

function clamp(value: number, min: number, max: number) { return Math.max(min, Math.min(max, value)) }

function readStage(params: URLSearchParams) {
  const value = Number(params.get('stage') ?? 0)
  return Number.isFinite(value) ? clamp(value, 0, 3) : 0
}

function App() {
  const rootRef = useRef<HTMLElement | null>(null)
  const focusOnNavigation = useRef(false)
  const initialParams = useMemo(() => new URLSearchParams(location.search), [])
  const [page, setPage] = useState(() => readPage(initialParams))
  const [progress, setProgress] = useState(() => readStage(initialParams) / 3)
  const initialScene = initialParams.get('scene')
  const [scene, setScene] = useState<RoastScene>(initialScene === 'showcase' || initialScene === 'transition' ? initialScene : 'roaster')
  const [demoCopyStage, setDemoCopyStage] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const { reducedMotion, reducedTransparency } = useMediaPreferences()
  const documentVisible = useDocumentVisibility()
  const stage = Math.round(progress * 3)
  const displayStage = demoCopyStage ?? stage
  const data = stages[displayStage]
  const isDev = initialParams.has('dev')

  const {
    transitionProgressRef,
    isDemoRunning,
    scheduleShowcase,
    startDemo,
    stopDemo,
    cancelSequence,
    resetShowcase,
  } = useShowcaseSequence({ rootRef, setScene, reducedMotion, documentVisible })

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(location.search)
      const next = readPage(params)
      const nextScene = params.get('scene')
      cancelSequence({ scene: nextScene === 'showcase' || nextScene === 'transition' ? nextScene : 'roaster' })
      setProgress(readStage(params) / 3)
      setNotice('')
      focusOnNavigation.current = next !== page
      setPage(next)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [cancelSequence, page])

  useEffect(() => {
    if (!focusOnNavigation.current) return
    focusOnNavigation.current = false
    window.scrollTo(0, 0)
    rootRef.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }, [page])

  const navigate: NavigationHandler = (event, destination, selection) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (destination === page && selection === undefined) return

    const nextStage = selection ?? stage
    // Persist the current roast and finished scene before leaving this entry.
    const currentUrl = new URL(location.href)
    currentUrl.searchParams.set('stage', String(stage))
    if (scene === 'showcase') currentUrl.searchParams.set('scene', 'showcase')
    if (scene === 'roaster') currentUrl.searchParams.delete('scene')
    history.replaceState(history.state, '', currentUrl)
    history.pushState(null, '', pageHref(destination, nextStage))
    cancelSequence({ scene: 'roaster' })
    setDemoCopyStage(null)
    setNotice('')
    if (selection !== undefined) setProgress(selection / 3)
    focusOnNavigation.current = destination !== page
    setPage(destination)
  }

  const chooseStage = (index: number, complete = false) => {
    cancelSequence({ scene: 'roaster' })
    setDemoCopyStage(null)
    setProgress(index / 3)
    if (index === 3 && complete) scheduleShowcase()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (scene === 'showcase') return
    if (['ArrowRight', 'ArrowUp'].includes(event.key)) { event.preventDefault(); chooseStage(clamp(stage + 1, 0, 3)) }
    if (['ArrowLeft', 'ArrowDown'].includes(event.key)) { event.preventDefault(); chooseStage(clamp(stage - 1, 0, 3)) }
    if (event.key === 'Home') chooseStage(0)
    if (event.key === 'End') chooseStage(3, true)
  }

  const cssVars = useMemo(() => ({ '--progress': progress, '--stage': stage } as React.CSSProperties), [progress, stage])

  return (
    <main
      ref={rootRef}
      className={page === 'roasts' ? `app stage-${stage} copy-stage-${displayStage} scene-${scene}` : 'app editorial-app'}
      style={cssVars}
      data-document-visible={documentVisible}
      data-reduced-motion={reducedMotion}
      data-reduced-transparency={reducedTransparency}
    >
      <Header page={page} stage={stage} onNavigate={navigate} onNotice={setNotice} />
      {page === 'roasts' ? <>
      <section className="hero" aria-label="Interactive roast explorer">
        <div className="ambient" aria-hidden="true"><i /><i /><i /></div>
        <div className="copy-block" aria-live="polite">
          <div className="copy-swap" key={scene === 'roaster' ? data.title : 'showcase-copy'}>
            <h1 tabIndex={-1}>{scene !== 'roaster' ? <>YOUR ROAST.<br />YOUR RULES.</> : data.title}</h1>
            <span className="flavor">{scene !== 'roaster' ? 'FLORAL · CITRUS' : data.flavor}</span>
          </div>
        </div>

        <Dial
          progress={progress}
          stage={stage}
          hidden={scene === 'showcase'}
          onProgress={(next) => {
            cancelSequence({ scene: 'roaster' })
            setDemoCopyStage(null)
            setProgress(next)
          }}
          onRelease={(releasedProgress) => Math.round(releasedProgress * 3) === 3 && chooseStage(3, true)}
          onKeyDown={onKeyDown}
          onStage={chooseStage}
        />

        <ProductExperience
          progress={progress}
          stage={stage}
          scene={scene}
          transitionProgressRef={transitionProgressRef}
          reducedMotion={reducedMotion}
          documentVisible={documentVisible}
        />
        <div className="heat-ribbons" aria-hidden="true"><i /><i /></div>

        <RoastChart stage={stage} temperature={stages[stage].temp} hidden={scene === 'showcase'} />

        <div className="showcase-content" aria-hidden={scene === 'roaster'} inert={scene === 'roaster'}>
          <div className="product-label label-origin">SINGLE ORIGIN</div>
          <div className="product-label label-batch">SMALL BATCH</div>
          <div className="product-label label-week">ROASTED THIS WEEK</div>
          <div className="foreground-brand">FIRST<br />CRACK</div>
          <button className="cta" disabled={scene !== 'showcase'} onClick={() => { resetShowcase(); setDemoCopyStage(null); setProgress(0) }}>FIND YOUR ROAST</button>
        </div>

        <a className="chat" aria-label="Open Brew Guide" title="Brew Guide" href={pageHref('brew-guide', stage)} inert={scene === 'showcase'} onClick={(event) => navigate(event, 'brew-guide')}>
          <ChatCircleDots size={20} weight="fill" />
        </a>
      </section>

      <div className="stage-tabs" aria-label="Roast stages">
        {stages.map((item, index) => (
          <button key={item.name} className={stage === index && scene === 'roaster' ? 'active' : ''} onClick={() => chooseStage(index)}>{item.name}</button>
        ))}
      </div>
      </> : <EditorialPage key={page} page={page} stage={stage} onNavigate={navigate} />}

      {notice && <div className="toast" role="status">{notice}<button aria-label="Dismiss" onClick={() => setNotice('')}><X size={15} /></button></div>}

      {isDev && page === 'roasts' && <aside className="dev-panel">
        <strong>REFERENCE CONTROLS</strong>
        <button onClick={() => {
          if (isDemoRunning) stopDemo('roaster')
          else startDemo({ setRoastProgress: setProgress, setCopyStage: setDemoCopyStage })
        }}>{isDemoRunning ? 'STOP DEMO' : 'PLAY 10.3S DEMO'}</button>
        <button onClick={() => {
          cancelSequence({ scene: scene === 'showcase' ? 'roaster' : 'showcase' })
        }}>TOGGLE SHOWCASE</button>
      </aside>}
    </main>
  )
}

function Dial({ progress, stage, hidden, onProgress, onRelease, onKeyDown, onStage }: {
  progress: number; stage: number; hidden: boolean
  onProgress: (value: number) => void; onRelease: (value: number) => void
  onKeyDown: (event: React.KeyboardEvent) => void; onStage: (index: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const latestProgress = useRef(progress)
  useEffect(() => { latestProgress.current = progress }, [progress])
  const update = (x: number, y: number) => {
    const rect = ref.current!.getBoundingClientRect()
    let angle = Math.atan2(y - (rect.top + rect.height / 2), x - (rect.left + rect.width / 2)) * 180 / Math.PI
    if (angle < 55) angle += 360
    const normalized = clamp((angle - 125) / 290, 0, 1)
    latestProgress.current = normalized
    onProgress(normalized)
  }
  return <div className={`dial-cluster ${hidden ? 'hidden' : ''}`} inert={hidden}>
    <div className="dial-labels" aria-label="Choose roast stage">
      {stages.map((item, index) => <button key={item.name} className={stage === index ? 'active' : ''} onClick={() => onStage(index)}>{item.name}</button>)}
      <span aria-hidden="true" className="dial-minor minor-one">LIGHT-</span>
      <span aria-hidden="true" className="dial-minor minor-two">LIGHT+</span>
      <span aria-hidden="true" className="dial-minor minor-three">MEDIUM+</span>
      <span aria-hidden="true" className="dial-minor minor-four">DARK+</span>
    </div>
    <div ref={ref} className="dial" role="slider" tabIndex={hidden ? -1 : 0} aria-label="Roast level" aria-valuemin={0} aria-valuemax={3} aria-valuenow={stage} aria-valuetext={stages[stage].name}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); update(e.clientX, e.clientY) }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && update(e.clientX, e.clientY)}
      onPointerCancel={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && e.currentTarget.releasePointerCapture(e.pointerId)}
      onPointerUp={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); onRelease(latestProgress.current) }}>
      <div className="dial-face"><i className="pointer" /></div>
    </div>
  </div>
}

function RoastChart({ stage, temperature, hidden }: { stage: number; temperature: string; hidden: boolean }) {
  const paths = [
    'M12 84 C38 79 58 32 90 38 S134 74 174 30 S218 38 248 28',
    'M12 86 C45 80 63 56 92 52 S135 25 167 31 S213 18 248 24',
    'M12 88 C43 84 62 65 90 59 S132 35 164 40 S207 17 248 20',
    'M12 89 C44 81 64 68 88 60 S129 43 161 38 S210 13 248 17',
  ]
  return <div className={`chart ${hidden ? 'hidden' : ''}`}>
    <div className="chart-top"><span>ROAST CRACK</span><strong>{temperature}</strong></div>
    <svg viewBox="0 0 260 104" role="img" aria-label={`${stages[stage].name} roast curve at ${temperature}`}>
      <path className="grid" d="M8 28H252M8 58H252M8 88H252" />
      <path className="area" d={`${paths[stage]} L248 100 L12 100 Z`} />
      <path className="curve" d={paths[stage]} />
      <circle cx="166" cy={stage === 0 ? 38 : stage === 1 ? 31 : 40} r="3" />
      <circle className="hot" cx="220" cy={stage === 0 ? 35 : 20} r="4" />
    </svg>
    <span className="crack-tag">FIRST CRACK</span>
  </div>
}

export default App
