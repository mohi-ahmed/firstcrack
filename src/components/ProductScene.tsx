import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  LinearFilter,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  NormalBlending,
  Object3D,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Quaternion,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  type AmbientLight,
  type Group,
  type Mesh,
  type PointLight,
} from 'three'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react'

export type ProductSceneState = 'roaster' | 'transition' | 'showcase'

type ProductSceneCanvasProps = {
  progress: number
  stage: number
  scene: ProductSceneState
  transitionProgressRef: MutableRefObject<number>
  reducedMotion: boolean
  documentVisible: boolean
  onReady: () => void
}

const RAW_TEXTURE = '/assets/first-crack-raw-jar.webp'
const ROASTED_TEXTURE = '/assets/first-crack-roasted-jar-v2.webp'
const CUP_TEXTURE = '/assets/first-crack-cup-v2.webp'

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

function seeded(index: number, salt: number) {
  const value = Math.sin(index * 91.133 + salt * 47.77) * 43758.5453
  return value - Math.floor(value)
}

function createSoftTexture(size = 128, inner = 'rgba(255,255,255,.62)') {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return new CanvasTexture(canvas)
  const gradient = context.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, inner)
  gradient.addColorStop(0.25, 'rgba(255,255,255,.3)')
  gradient.addColorStop(0.68, 'rgba(255,255,255,.06)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  const texture = new CanvasTexture(canvas)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function createShadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return new CanvasTexture(canvas)
  const gradient = context.createRadialGradient(128, 64, 4, 128, 64, 118)
  gradient.addColorStop(0, 'rgba(46,20,8,.44)')
  gradient.addColorStop(0.38, 'rgba(62,29,12,.22)')
  gradient.addColorStop(1, 'rgba(62,29,12,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 256, 128)
  const texture = new CanvasTexture(canvas)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function configureTexture(texture: Texture, anisotropy: number) {
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = Math.min(8, anisotropy)
  texture.needsUpdate = true
}

type SceneProps = Omit<ProductSceneCanvasProps, 'documentVisible'> & { compact: boolean }

function ProductScene({
  progress,
  stage,
  scene,
  transitionProgressRef,
  reducedMotion,
  compact,
  onReady,
}: SceneProps) {
  const [rawTexture, roastedTexture, cupTexture] = useLoader(TextureLoader, [
    RAW_TEXTURE,
    ROASTED_TEXTURE,
    CUP_TEXTURE,
  ])
  const { viewport, camera, gl, invalidate } = useThree()
  const productGroup = useRef<Group>(null)
  const rawMaterial = useRef<MeshBasicMaterial>(null)
  const roastedMaterial = useRef<MeshBasicMaterial>(null)
  const cupMaterial = useRef<MeshBasicMaterial>(null)
  const jarShadowMaterial = useRef<MeshBasicMaterial>(null)
  const cupShadowMaterial = useRef<MeshBasicMaterial>(null)
  const burstMesh = useRef<InstancedMesh>(null)
  const scatterMesh = useRef<InstancedMesh>(null)
  const steamPoints = useRef<Points>(null)
  const steamWisps = useRef<Group>(null)
  const steamMaterial = useRef<PointsMaterial>(null)
  const ambientLight = useRef<AmbientLight>(null)
  const warmLight = useRef<PointLight>(null)
  const firstFrame = useRef(false)
  const previousStage = useRef(-1)
  const burstStart = useRef(0)
  const smoothProgress = useRef(progress)
  const smoothTransition = useRef(scene === 'showcase' ? 1 : scene === 'transition' ? 0.45 : 0)
  const beanHelper = useMemo(() => new Object3D(), [])
  const matrix = useMemo(() => new Matrix4(), [])
  const quaternion = useMemo(() => new Quaternion(), [])
  const scale = useMemo(() => new Vector3(), [])
  const position = useMemo(() => new Vector3(), [])
  const steamTexture = useMemo(() => createSoftTexture(128), [])
  const shadowTexture = useMemo(() => createShadowTexture(), [])

  const burstSeeds = useMemo(() => Array.from({ length: 14 }, (_, index) => ({
    x: seeded(index, 1) * 2 - 1,
    y: seeded(index, 2),
    z: seeded(index, 3) * 2 - 1,
    drift: seeded(index, 4) * 2 - 1,
    spin: 1.8 + seeded(index, 5) * 3.4,
    delay: index * 0.035,
  })), [])

  const scatterSeeds = useMemo(() => Array.from({ length: 11 }, (_, index) => ({
    x: seeded(index, 8) * 2 - 1,
    y: seeded(index, 9),
    z: seeded(index, 10),
    rotation: seeded(index, 11) * Math.PI,
    scale: 0.72 + seeded(index, 12) * 0.46,
  })), [])

  const steamSeeds = useMemo(() => Array.from({ length: 64 }, (_, index) => ({
    x: seeded(index, 15) * 2 - 1,
    phase: seeded(index, 16),
    speed: 0.045 + seeded(index, 17) * 0.035,
    drift: 0.7 + seeded(index, 18) * 1.4,
    z: seeded(index, 19),
  })), [])

  const steamWispSeeds = useMemo(() => Array.from({ length: 7 }, (_, index) => ({
    phase: seeded(index, 23),
    speed: 0.045 + seeded(index, 24) * 0.025,
    sway: 0.75 + seeded(index, 25) * 0.7,
    scale: 0.78 + seeded(index, 26) * 0.48,
  })), [])

  const steamPositions = useMemo(() => new Float32Array(steamSeeds.length * 3), [steamSeeds.length])

  useEffect(() => {
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy()
    configureTexture(rawTexture, maxAnisotropy)
    configureTexture(roastedTexture, maxAnisotropy)
    configureTexture(cupTexture, maxAnisotropy)
  }, [cupTexture, gl, rawTexture, roastedTexture])

  useEffect(() => {
    burstMesh.current?.instanceMatrix.setUsage(DynamicDrawUsage)
    scatterMesh.current?.instanceMatrix.setUsage(DynamicDrawUsage)
  }, [])

  useEffect(() => {
    if (!reducedMotion) return
    smoothProgress.current = progress
    smoothTransition.current = scene === 'showcase'
      ? 1
      : scene === 'transition'
        ? Math.max(0.45, transitionProgressRef.current)
        : 0
    invalidate()
  }, [invalidate, progress, reducedMotion, scene, transitionProgressRef])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20)
    const targetTransition = scene === 'showcase'
      ? 1
      : scene === 'transition'
        ? Math.max(0.45, transitionProgressRef.current)
        : 0
    smoothProgress.current = reducedMotion
      ? progress
      : MathUtils.damp(smoothProgress.current, progress, 7.5, dt)
    smoothTransition.current = reducedMotion
      ? targetTransition
      : MathUtils.damp(smoothTransition.current, targetTransition, 4.8, dt)

    const roast = clamp01(smoothProgress.current)
    const showcase = clamp01(smoothTransition.current)
    const width = viewport.width
    const height = viewport.height
    const isNarrow = compact
    const jarHeight = height * (isNarrow ? 0.68 : 0.78)
    const rawWidth = jarHeight * (1024 / 1536)
    const roastedWidth = jarHeight * (1189 / 1323)
    const cupHeight = height * (isNarrow ? 0.32 : 0.43)
    const cupWidth = cupHeight * (1536 / 1024)
    const jarX = MathUtils.lerp(-width * (isNarrow ? 0.08 : 0.035), -width * (isNarrow ? 0.12 : 0.12), showcase)
    const jarY = MathUtils.lerp(height * 0.015, height * 0.015, showcase)
    const cupX = MathUtils.lerp(width * (isNarrow ? 0.18 : 0.245), width * (isNarrow ? 0.22 : 0.255), showcase)
    const cupY = MathUtils.lerp(-height * 0.19, -height * 0.225, showcase)

    if (productGroup.current) {
      productGroup.current.position.x = MathUtils.damp(productGroup.current.position.x, -width * 0.035 * showcase, 5, dt)
      productGroup.current.position.y = MathUtils.damp(productGroup.current.position.y, -height * 0.012 * showcase, 5, dt)
      const groupScale = 1 + showcase * (isNarrow ? 0.01 : 0.055)
      productGroup.current.scale.setScalar(MathUtils.damp(productGroup.current.scale.x, groupScale, 5, dt))
    }

    const camera3d = camera as PerspectiveCamera
    camera3d.position.x = MathUtils.damp(camera3d.position.x, width * 0.018 * showcase, 4.5, dt)
    camera3d.position.z = MathUtils.damp(camera3d.position.z, 10 - showcase * 0.22, 4.5, dt)
    camera3d.lookAt(0, 0, 0)

    const rawOpacity = 1 - MathUtils.smoothstep(roast, 0.08, 0.27)
    const roastedOpacity = scene === 'roaster' ? MathUtils.smoothstep(roast, 0.08, 0.27) : 1
    const cupOpacity = scene === 'roaster' ? MathUtils.smoothstep(roast, 0.18, 0.36) : 1
    const roastDarkness = MathUtils.smoothstep(roast, 0.5, 1)
    const sceneBrightness = scene === 'roaster' ? MathUtils.lerp(1, 0.65, roastDarkness) : 0.98
    const cupBrightness = scene === 'roaster' ? MathUtils.lerp(1, 0.38, roastDarkness) : 0.99

    if (rawMaterial.current) {
      rawMaterial.current.opacity = rawOpacity
      rawMaterial.current.color.setRGB(1, 1, 1)
    }
    if (roastedMaterial.current) {
      roastedMaterial.current.opacity = roastedOpacity
      roastedMaterial.current.color.setRGB(sceneBrightness, sceneBrightness * 0.99, sceneBrightness * 0.97)
    }
    if (cupMaterial.current) {
      cupMaterial.current.opacity = cupOpacity
      cupMaterial.current.color.setRGB(cupBrightness, cupBrightness * 0.99, cupBrightness * 0.96)
    }

    const meshes = productGroup.current?.children ?? []
    const rawMesh = meshes.find((child) => child.name === 'raw-product')
    const roastedMesh = meshes.find((child) => child.name === 'roasted-product')
    const cupMesh = meshes.find((child) => child.name === 'cup-product')
    if (rawMesh) {
      rawMesh.position.set(jarX, jarY, 0.05)
      rawMesh.scale.set(rawWidth, jarHeight, 1)
    }
    if (roastedMesh) {
      roastedMesh.position.set(jarX, jarY, 0.1)
      roastedMesh.scale.set(roastedWidth, jarHeight, 1)
    }
    if (cupMesh) {
      cupMesh.position.set(cupX, cupY, 0.38)
      cupMesh.scale.set(cupWidth, cupHeight, 1)
    }

    if (jarShadowMaterial.current) jarShadowMaterial.current.opacity = MathUtils.lerp(0.12, 0.2, showcase)
    if (cupShadowMaterial.current) cupShadowMaterial.current.opacity = cupOpacity * MathUtils.lerp(0.09, 0.18, showcase)

    if (previousStage.current !== stage) {
      if (stage === 1) burstStart.current = state.clock.elapsedTime
      previousStage.current = stage
    }
    const burstElapsed = state.clock.elapsedTime - burstStart.current
    const burstVisible = scene === 'roaster' && stage === 1 && burstElapsed >= 0 && burstElapsed < 1.65
    if (burstMesh.current) {
      burstMesh.current.visible = burstVisible
      const baseX = jarX + width * 0.015
      const baseY = jarY + jarHeight * 0.46
      burstSeeds.forEach((seed, index) => {
        const localTime = Math.max(0, burstElapsed - seed.delay)
        const normalized = clamp01(localTime / 1.45)
        const lift = Math.sin(normalized * Math.PI) * height * (0.06 + seed.y * 0.05)
        position.set(
          baseX + seed.x * width * 0.095 + seed.drift * normalized * width * 0.028,
          baseY + lift - normalized * height * 0.028,
          0.52 + seed.z * 0.22,
        )
        quaternion.setFromEuler(new Euler(normalized * seed.spin, normalized * seed.spin * 0.7, seed.spin))
        const beanSize = height * (0.0115 + seed.y * 0.0025)
        scale.set(beanSize * 1.52, beanSize * 0.76, beanSize * 0.68)
        matrix.compose(position, quaternion, scale)
        burstMesh.current!.setMatrixAt(index, matrix)
      })
      burstMesh.current.instanceMatrix.needsUpdate = true
    }

    if (scatterMesh.current) {
      scatterMesh.current.visible = showcase > 0.02
      scatterSeeds.forEach((seed, index) => {
        position.set(
          -width * 0.24 + seed.x * width * 0.16,
          -height * 0.405 + seed.y * height * 0.025,
          0.5 + seed.z * 0.12,
        )
        quaternion.setFromEuler(new Euler(seed.rotation * 0.3, seed.rotation, seed.rotation * 0.65))
        const beanSize = height * 0.0115 * seed.scale
        scale.set(beanSize * 1.55, beanSize * 0.84, beanSize * 0.72)
        matrix.compose(position, quaternion, scale)
        scatterMesh.current!.setMatrixAt(index, matrix)
      })
      scatterMesh.current.instanceMatrix.needsUpdate = true
      const material = scatterMesh.current.material
      if (!Array.isArray(material)) {
        material.transparent = true
        material.opacity = showcase
      }
    }

    const steamIntensity = scene === 'roaster'
      ? MathUtils.smoothstep(roast, 0.47, 1) * 0.86
      : MathUtils.lerp(0.7, 0.92, showcase)
    if (steamPoints.current && steamMaterial.current) {
      steamPoints.current.visible = steamIntensity > 0.015
      const elapsed = reducedMotion ? 3.4 : state.clock.elapsedTime
      steamSeeds.forEach((seed, index) => {
        const life = (seed.phase + elapsed * seed.speed) % 1
        const curl = Math.sin(life * Math.PI * seed.drift * 2.2 + seed.phase * 7) * width * 0.022
        const broadCurl = Math.sin(life * Math.PI * 1.3 + seed.phase * 5) * width * life * 0.018
        steamPositions[index * 3] = cupX + width * 0.015 + seed.x * width * 0.03 + curl + broadCurl
        steamPositions[index * 3 + 1] = cupY + cupHeight * 0.3 + life * height * 0.5
        steamPositions[index * 3 + 2] = 0.58 + seed.z * 0.16 - life * 0.08
      })
      const attribute = steamPoints.current.geometry.getAttribute('position')
      attribute.needsUpdate = true
      steamMaterial.current.opacity = steamIntensity * 0.035
      steamMaterial.current.size = height * MathUtils.lerp(0.13, 0.2, steamIntensity)
    }

    if (steamWisps.current) {
      steamWisps.current.visible = steamIntensity > 0.02
      const elapsed = reducedMotion ? 2.8 : state.clock.elapsedTime
      steamWisps.current.children.forEach((child, index) => {
        const mesh = child as Mesh
        const seed = steamWispSeeds[index]
        const life = (seed.phase + elapsed * seed.speed) % 1
        const sway = Math.sin(life * Math.PI * 2.1 * seed.sway + seed.phase * 8) * width * 0.042
        mesh.position.set(
          cupX - width * 0.025 + sway,
          cupY + cupHeight * 0.3 + life * height * 0.5,
          0.62 - life * 0.06,
        )
        mesh.rotation.z = Math.sin(life * Math.PI * 1.7 + seed.phase * 4) * 0.34
        mesh.scale.set(
          width * 0.075 * seed.scale * (0.8 + life * 0.8),
          height * 0.17 * seed.scale * (0.85 + life * 0.95),
          1,
        )
        const material = mesh.material as MeshBasicMaterial
        material.opacity = steamIntensity * (0.38 - life * 0.22)
      })
    }

    if (ambientLight.current) ambientLight.current.intensity = MathUtils.lerp(0.72, 0.42, roast)
    if (warmLight.current) {
      warmLight.current.intensity = MathUtils.lerp(0.45, 1.15, Math.max(roast, showcase))
      warmLight.current.color.copy(new Color('#fff0d4').lerp(new Color('#d77a3f'), roast * 0.45))
      warmLight.current.position.set(width * 0.3, height * 0.34, 3)
    }

    if (!firstFrame.current) {
      firstFrame.current = true
      onReady()
    }
  })

  return (
    <>
      <ambientLight ref={ambientLight} intensity={0.7} />
      <pointLight ref={warmLight} color="#fff0d4" intensity={0.6} position={[2, 2, 3]} />
      <group ref={productGroup}>
        <mesh name="jar-shadow" position={[-0.18, -2.1, -0.14]} scale={[2.4, 0.54, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={jarShadowMaterial} map={shadowTexture} transparent depthWrite={false} opacity={0.14} />
        </mesh>
        <mesh name="cup-shadow" position={[1.25, -1.62, 0.18]} scale={[2.2, 0.48, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={cupShadowMaterial} map={shadowTexture} transparent depthWrite={false} opacity={0.1} />
        </mesh>
        <mesh name="raw-product">
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={rawMaterial} map={rawTexture} transparent depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh name="roasted-product">
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={roastedMaterial} map={roastedTexture} transparent depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh name="cup-product">
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial ref={cupMaterial} map={cupTexture} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      <instancedMesh ref={burstMesh} args={[undefined, undefined, burstSeeds.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 8]} />
        <meshStandardMaterial color="#925636" emissive="#6b321d" emissiveIntensity={0.58} roughness={0.68} metalness={0.02} />
      </instancedMesh>

      <instancedMesh ref={scatterMesh} args={[undefined, undefined, scatterSeeds.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 8]} />
        <meshStandardMaterial color="#8a4a2c" emissive="#60301d" emissiveIntensity={0.55} roughness={0.72} metalness={0.01} transparent opacity={0} />
      </instancedMesh>

      <points ref={steamPoints} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[steamPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={steamMaterial}
          map={steamTexture}
          color="#fff5e5"
          transparent
          opacity={0}
          depthWrite={false}
          alphaTest={0.015}
          blending={NormalBlending}
          sizeAttenuation
        />
      </points>

      <group ref={steamWisps}>
        {steamWispSeeds.map((_, index) => (
          <mesh key={index} frustumCulled={false}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={steamTexture}
              color="#fff4e2"
              transparent
              opacity={0}
              depthWrite={false}
              depthTest={false}
              blending={NormalBlending}
            />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0, -2]} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial blending={AdditiveBlending} />
      </mesh>
    </>
  )
}

export function ProductSceneCanvas({
  progress,
  stage,
  scene,
  transitionProgressRef,
  reducedMotion,
  documentVisible,
  onReady,
}: ProductSceneCanvasProps) {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)')
    const sync = () => setNarrow(media.matches)
    media.addEventListener?.('change', sync)
    sync()
    return () => media.removeEventListener?.('change', sync)
  }, [])

  return (
    <Canvas
      className="product-canvas-element"
      aria-hidden="true"
      dpr={narrow ? [1, 1.2] : [1, 1.5]}
      frameloop={documentVisible && !reducedMotion ? 'always' : 'demand'}
      camera={{ fov: 28, position: [0, 0, 10], near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        gl.outputColorSpace = SRGBColorSpace
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1
      }}
      style={{ pointerEvents: 'none' }}
    >
      <ProductScene
        progress={progress}
        stage={stage}
        scene={scene}
        transitionProgressRef={transitionProgressRef}
        reducedMotion={reducedMotion}
        compact={narrow}
        onReady={onReady}
      />
    </Canvas>
  )
}
