import { useId, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react'
import { pageHref, type NavigationHandler, type Page } from '../navigation'
import './editorial.css'

const roasts = [
  { name: 'Raw', note: 'Green-bean reference', image: 'first-crack-raw-jar.webp' },
  { name: 'Light', note: 'Floral · Citrus', image: 'first-crack-light-jar.webp' },
  { name: 'Medium', note: 'Floral · Nutty', image: 'first-crack-roasted-jar-v2.webp' },
  { name: 'Dark', note: 'Smoky · Bold', image: 'first-crack-dark-jar.webp' },
] as const

const methods = [
  {
    name: 'Pour-over', image: 'pour-over', description: 'Ceramic pour-over dripper on a glass carafe',
    ratio: '1:16', grind: 'Medium-fine', time: 'About 3 min',
    steps: [
      'Rinse the filter and add 20 g of ground coffee.',
      'Pour 60 g of hot water and let the coffee bloom for 30 seconds.',
      'Pour slowly until you reach 320 g of water, then let it drain.',
    ],
  },
  {
    name: 'French Press', image: 'french-press', description: 'Glass French press filled with coffee',
    ratio: '1:15', grind: 'Coarse', time: 'About 4 min',
    steps: [
      'Add 24 g of coarsely ground coffee to the press.',
      'Pour 360 g of hot water, stir gently and steep for 4 minutes.',
      'Press the plunger slowly and pour the coffee into your cup.',
    ],
  },
  {
    name: 'AeroPress', image: 'aeropress', description: 'Manual coffee press on a ceramic cup',
    ratio: '1:14', grind: 'Medium-fine', time: 'About 2 min',
    steps: [
      'Rinse the filter and place the brewer upright on a sturdy mug.',
      'Add 15 g of ground coffee and 210 g of hot water. Stir and wait 90 seconds.',
      'Press gently for around 30 seconds.',
    ],
  },
] as const

type EditorialPageProps = {
  page: Exclude<Page, 'roasts'>
  stage: number
  onNavigate: NavigationHandler
}

export function EditorialPage({ page, stage, onNavigate }: EditorialPageProps) {
  if (page === 'beans') return <Beans stage={stage} onNavigate={onNavigate} />
  if (page === 'brew-guide') return <BrewGuide stage={stage} onNavigate={onNavigate} />

  return (
    <section className="editorial-page editorial-story" aria-labelledby="story-title">
      <div className="editorial-copy">
        <h1 id="story-title" tabIndex={-1}>WHY FIRST<br />CRACK?</h1>
        <div className="story-body">
          <p className="story-lead">As coffee beans heat up, they expand and begin to pop. Roasters call that moment first crack.</p>
          <p>The name inspired this interactive explorer. Turn the dial to see how coffee changes from green bean to dark roast.</p>
          <BackToRoasts stage={stage} onNavigate={onNavigate} />
        </div>
      </div>
      <figure className="editorial-art story-art">
        <div className="editorial-photo photo-story is-visible" role="img" aria-label="Close-up of roasted coffee beans in a tray" />
      </figure>
    </section>
  )
}

type ReturnProps = Pick<EditorialPageProps, 'stage' | 'onNavigate'>

function BackToRoasts({ stage, onNavigate }: ReturnProps) {
  return (
    <a className="editorial-return" href={pageHref('roasts', stage)} onClick={(event) => onNavigate(event, 'roasts')}>
      <ArrowLeft size={16} aria-hidden="true" />
      Back to the roast dial
    </a>
  )
}

function Beans({ stage, onNavigate }: ReturnProps) {
  const [selection, setSelection] = useState(stage)
  return (
    <section className="editorial-page editorial-beans" aria-labelledby="beans-title">
      <figure className="editorial-art beans-art">
        {roasts.map((roast, index) => (
          <span key={roast.name} className={`beans-light beans-light-${index}${selection === index ? ' is-visible' : ''}`} aria-hidden="true" />
        ))}
        {roasts.map((roast, index) => (
          <img key={roast.name} className={`beans-jar jar-${index}${selection === index ? ' is-visible' : ''}`}
            src={`/assets/${roast.image}`} fetchPriority={selection === index ? 'high' : 'low'}
            alt={selection === index ? `Jar of ${roast.name.toLowerCase()} coffee beans` : ''}
            aria-hidden={selection !== index} />
        ))}
      </figure>
      <div className="editorial-copy">
        <h1 id="beans-title" tabIndex={-1}>FIND YOUR<br className="editorial-title-break" /> ROAST.</h1>
        <p>Compare four profiles, then explore your pick on the roast dial.</p>
        <div className="bean-picker" role="group" aria-label="Coffee roast profiles">
          <span className="bean-highlight" aria-hidden="true" style={{ transform: `translateY(${selection * 100}%)` }} />
          {roasts.map((roast, index) => (
            <button className="bean-option" type="button" key={roast.name} aria-pressed={selection === index} onClick={() => setSelection(index)}>
              <span className={`bean-swatch swatch-${index}`} style={{ backgroundImage: `url('/assets/${roast.image}')` }} aria-hidden="true" />
              <span><strong>{roast.name}</strong><small>{roast.note}</small></span>
              <Check className="bean-check" size={22} weight="bold" aria-hidden="true" />
            </button>
          ))}
        </div>
        <a className="editorial-cta" href={pageHref('roasts', selection)} onClick={(event) => onNavigate(event, 'roasts', selection)}>
          <span className="motion-label" key={selection}>Explore {roasts[selection].name} roast</span>
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}

function BrewGuide({ stage, onNavigate }: ReturnProps) {
  const [selection, setSelection] = useState(0)
  const id = useId()

  function changeTab(event: KeyboardEvent<HTMLButtonElement>) {
    let next: number
    switch (event.key) {
      case 'ArrowRight': next = (selection + 1) % methods.length; break
      case 'ArrowLeft': next = (selection + methods.length - 1) % methods.length; break
      case 'Home': next = 0; break
      case 'End': next = methods.length - 1; break
      default: return
    }
    event.preventDefault()
    setSelection(next)
    document.getElementById(`${id}-tab-${next}`)?.focus()
  }

  return (
    <section className="editorial-page editorial-brew" aria-labelledby="brew-title">
      <figure className="editorial-art brew-art">
        {methods.map((item, index) => (
          <div key={item.name} className={`editorial-photo photo-${item.image}${selection === index ? ' is-visible' : ''}`}
            role="img" aria-label={item.description} aria-hidden={selection !== index} />
        ))}
      </figure>
      <div className="editorial-copy">
        <h1 id="brew-title" tabIndex={-1}>BREW GUIDE.</h1>
        <p>Pick a method and start with a simple recipe.</p>
        <div className="brew-tabs" role="tablist" aria-label="Brewing methods">
          <span className="brew-indicator" aria-hidden="true" style={{ transform: `translateX(${selection * 100}%)` }} />
          {methods.map((item, index) => (
            <button type="button" role="tab" key={item.name} id={`${id}-tab-${index}`}
              aria-controls={`${id}-recipe-${index}`} aria-selected={selection === index}
              tabIndex={selection === index ? 0 : -1} onClick={() => setSelection(index)} onKeyDown={changeTab}>
              {item.name}
            </button>
          ))}
        </div>
        <div className="brew-recipes">
          {methods.map((item, index) => (
            <div key={item.name} role="tabpanel" id={`${id}-recipe-${index}`} aria-labelledby={`${id}-tab-${index}`}
              className={`brew-recipe${selection === index ? ' is-visible' : ''}`} aria-hidden={selection !== index}
              inert={selection !== index} tabIndex={selection === index ? 0 : -1}>
              <dl className="brew-stats">
                <div><dt>Ratio</dt><dd>{item.ratio}</dd></div>
                <div><dt>Grind</dt><dd>{item.grind}</dd></div>
                <div><dt>Brew time</dt><dd>{item.time}</dd></div>
              </dl>
              <ol>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            </div>
          ))}
        </div>
        <BackToRoasts stage={stage} onNavigate={onNavigate} />
      </div>
    </section>
  )
}
