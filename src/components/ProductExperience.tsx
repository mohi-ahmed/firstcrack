import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useMemo,
  useState,
  type ErrorInfo,
  type MutableRefObject,
  type ReactNode,
} from 'react'
import { ProductFallback } from './ProductFallback'
import type { ProductSceneState } from './ProductScene'

const ProductSceneCanvas = lazy(() =>
  import('./ProductScene').then((module) => ({ default: module.ProductSceneCanvas })),
)

export type ProductExperienceProps = {
  progress: number
  stage: number
  scene: ProductSceneState
  transitionProgressRef: MutableRefObject<number>
  reducedMotion: boolean
  documentVisible: boolean
}

type BoundaryProps = {
  children: ReactNode
  onError: () => void
}

type BoundaryState = { failed: boolean }

class ProductSceneBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('First Crack WebGL product scene failed; using the image fallback.', error, info)
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function canUseWebGL() {
  if (typeof document === 'undefined') return false
  const canvas = document.createElement('canvas')
  try {
    const context = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false })
      ?? canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false })
    if (!context) return false
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

export function ProductExperience({
  progress,
  stage,
  scene,
  transitionProgressRef,
  reducedMotion,
  documentVisible,
}: ProductExperienceProps) {
  const forcedFallback = useMemo(() => {
    if (typeof location === 'undefined') return false
    return new URLSearchParams(location.search).get('renderer') === 'fallback'
  }, [])
  const [supported] = useState(() => !forcedFallback && canUseWebGL())
  const [rendererState, setRendererState] = useState<'loading' | 'ready' | 'failed'>(
    supported ? 'loading' : 'ready',
  )

  const markReady = useCallback(() => setRendererState('ready'), [])
  const markFailed = useCallback(() => setRendererState('failed'), [])
  const webglReady = supported && rendererState === 'ready'

  return (
    <div
      className={`product-zone product-experience${webglReady ? ' webgl-ready' : ''}`}
      data-product-renderer={webglReady ? 'webgl' : 'fallback'}
      data-renderer-state={rendererState}
      data-roast-progress={progress.toFixed(4)}
      aria-hidden="true"
    >
      <ProductFallback />
      {supported && rendererState !== 'failed' && (
        <div className="product-canvas" aria-hidden="true">
          <ProductSceneBoundary onError={markFailed}>
            <Suspense fallback={null}>
              <ProductSceneCanvas
                progress={progress}
                stage={stage}
                scene={scene}
                transitionProgressRef={transitionProgressRef}
                reducedMotion={reducedMotion}
                documentVisible={documentVisible}
                onReady={markReady}
              />
            </Suspense>
          </ProductSceneBoundary>
        </div>
      )}
    </div>
  )
}
