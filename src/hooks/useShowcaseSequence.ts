import { type MutableRefObject, type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

export type RoastScene = 'roaster' | 'transition' | 'showcase'

export interface DemoSequenceActions {
  setRoastProgress: (value: number) => void
  setCopyStage: (value: number | null) => void
  onComplete?: () => void
}

export interface CancelSequenceOptions {
  resetTransition?: boolean
  scene?: RoastScene
}

export interface UseShowcaseSequenceOptions {
  rootRef?: RefObject<HTMLElement | null>
  setScene: (scene: RoastScene) => void
  reducedMotion: boolean
  documentVisible?: boolean
}

export interface ShowcaseSequenceController {
  transitionProgressRef: MutableRefObject<number>
  isDemoRunning: boolean
  scheduleShowcase: () => void
  startDemo: (actions: DemoSequenceActions) => void
  stopDemo: (scene?: RoastScene) => void
  cancelSequence: (options?: CancelSequenceOptions) => void
  resetShowcase: () => void
}

const MANUAL_SETTLE_SECONDS = 0.85
const SHOWCASE_TRANSITION_SECONDS = 1.2
const REDUCED_MOTION_SECONDS = 0.01

export function useShowcaseSequence({
  rootRef,
  setScene,
  reducedMotion,
  documentVisible = true,
}: UseShowcaseSequenceOptions): ShowcaseSequenceController {
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const transitionProgressRef = useRef(0)
  const demoActionsRef = useRef<DemoSequenceActions | null>(null)
  const [isDemoRunning, setIsDemoRunning] = useState(false)

  const writeTransitionProgress = useCallback((value: number) => {
    const next = Math.max(0, Math.min(1, value))
    transitionProgressRef.current = next
    rootRef?.current?.style.setProperty('--showcase-progress', String(next))
  }, [rootRef])

  const killTimeline = useCallback(() => {
    timelineRef.current?.kill()
    timelineRef.current = null
  }, [])

  const clearDemoState = useCallback(() => {
    demoActionsRef.current?.setCopyStage(null)
    demoActionsRef.current = null
    setIsDemoRunning(false)
  }, [])

  const cancelSequence = useCallback((options: CancelSequenceOptions = {}) => {
    killTimeline()
    clearDemoState()

    if (options.resetTransition !== false) writeTransitionProgress(0)
    if (options.scene) setScene(options.scene)
  }, [clearDemoState, killTimeline, setScene, writeTransitionProgress])

  const scheduleShowcase = useCallback(() => {
    killTimeline()
    clearDemoState()
    writeTransitionProgress(0)
    setScene('roaster')

    const settleDuration = reducedMotion ? 0 : MANUAL_SETTLE_SECONDS
    const transitionDuration = reducedMotion ? REDUCED_MOTION_SECONDS : SHOWCASE_TRANSITION_SECONDS
    const timeline = gsap.timeline({ paused: !documentVisible })

    timeline.call(() => setScene('transition'), undefined, settleDuration)
    timeline.to(transitionProgressRef, {
      current: 1,
      duration: transitionDuration,
      ease: reducedMotion ? 'none' : 'power3.inOut',
      onUpdate: () => writeTransitionProgress(transitionProgressRef.current),
    }, settleDuration)
    timeline.call(() => setScene('showcase'), undefined, settleDuration + transitionDuration)

    timelineRef.current = timeline
  }, [clearDemoState, documentVisible, killTimeline, reducedMotion, setScene, writeTransitionProgress])

  const startDemo = useCallback((actions: DemoSequenceActions) => {
    killTimeline()
    clearDemoState()
    demoActionsRef.current = actions
    setIsDemoRunning(true)
    writeTransitionProgress(0)
    setScene('roaster')
    actions.setRoastProgress(0)
    actions.setCopyStage(null)

    // Keep the reference checkpoints, but compress the entire sequence under
    // reduced motion so state changes remain available without a 10.3s wait.
    const timeScale = reducedMotion ? 0.01 : 1
    const at = (seconds: number) => seconds * timeScale
    const timeline = gsap.timeline({ paused: !documentVisible })

    timeline.call(() => {
      actions.setRoastProgress(1 / 3)
      actions.setCopyStage(0)
    }, undefined, at(1.8))
    timeline.call(() => actions.setCopyStage(null), undefined, at(2.6))
    timeline.call(() => {
      actions.setRoastProgress(2 / 3)
      actions.setCopyStage(1)
    }, undefined, at(3.8))
    timeline.call(() => actions.setCopyStage(null), undefined, at(4))
    timeline.call(() => {
      actions.setRoastProgress(1)
      actions.setCopyStage(2)
    }, undefined, at(5))
    timeline.call(() => actions.setCopyStage(null), undefined, at(5.7))
    timeline.call(() => {
      writeTransitionProgress(0)
      setScene('transition')
    }, undefined, at(7.6))
    timeline.to(transitionProgressRef, {
      current: 1,
      duration: at(SHOWCASE_TRANSITION_SECONDS),
      ease: reducedMotion ? 'none' : 'power3.inOut',
      onUpdate: () => writeTransitionProgress(transitionProgressRef.current),
    }, at(7.6))
    timeline.call(() => setScene('showcase'), undefined, at(8.8))
    timeline.call(() => {
      setIsDemoRunning(false)
      demoActionsRef.current = null
      actions.onComplete?.()
    }, undefined, at(10.3))

    timelineRef.current = timeline
  }, [clearDemoState, documentVisible, killTimeline, reducedMotion, setScene, writeTransitionProgress])

  const stopDemo = useCallback((scene: RoastScene = 'roaster') => {
    cancelSequence({ scene })
  }, [cancelSequence])

  const resetShowcase = useCallback(() => {
    cancelSequence({ scene: 'roaster' })
  }, [cancelSequence])

  useEffect(() => {
    const timeline = timelineRef.current
    if (!timeline) return

    if (documentVisible) timeline.resume()
    else timeline.pause()
  }, [documentVisible])

  useEffect(() => () => {
    killTimeline()
    demoActionsRef.current = null
    rootRef?.current?.style.removeProperty('--showcase-progress')
  }, [killTimeline, rootRef])

  return {
    transitionProgressRef,
    isDemoRunning,
    scheduleShowcase,
    startDemo,
    stopDemo,
    cancelSequence,
    resetShowcase,
  }
}
