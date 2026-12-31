import { Stars } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { isMobileViewport } from '../utils/webgl'

/** Deterministic PRNG for pure, reproducible procedural star & leaf placements */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface WorldSceneProps {
  scrollRef: React.MutableRefObject<number>
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
  mobile: boolean
}

function createMoonTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const grad = ctx.createRadialGradient(size * 0.4, size * 0.35, 10, size * 0.5, size * 0.5, size * 0.5)
  grad.addColorStop(0, '#fffaf0')
  grad.addColorStop(0.55, '#ede0c8')
  grad.addColorStop(1, '#c5b8c8')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Soft poetic craters / maria shading
  const patches = [
    { x: 0.32, y: 0.38, r: 0.14, a: 0.11 },
    { x: 0.62, y: 0.32, r: 0.18, a: 0.09 },
    { x: 0.54, y: 0.62, r: 0.15, a: 0.12 },
    { x: 0.25, y: 0.68, r: 0.11, a: 0.08 },
    { x: 0.72, y: 0.58, r: 0.09, a: 0.1 },
    { x: 0.44, y: 0.22, r: 0.08, a: 0.07 },
  ]
  patches.forEach((p) => {
    const g = ctx.createRadialGradient(p.x * size, p.y * size, 2, p.x * size, p.y * size, p.r * size)
    g.addColorStop(0, `rgba(124, 114, 148, ${p.a})`)
    g.addColorStop(1, 'rgba(124, 114, 148, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(p.x * size, p.y * size, p.r * size, 0, Math.PI * 2)
    ctx.fill()
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Floating 3D glass orb containing a tiny glowing universe */
function UniverseGlassOrb({ scrollRef, pointerRef, mobile }: WorldSceneProps) {
  const groupRef = useRef<THREE.Group>(null)
  const nebulaRef = useRef<THREE.Points>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)

  const starGeo = useMemo(() => {
    const count = mobile ? 260 : 520
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const palette = [
      new THREE.Color('#fff7e4'),
      new THREE.Color('#f0cf88'),
      new THREE.Color('#b7a7d9'),
      new THREE.Color('#d8a3ad'),
    ]

    const rand = createSeededRandom(202701)
    for (let i = 0; i < count; i++) {
      // Spiral galaxy distribution inside orb radius 1.15
      const arm = i % 3
      const r = Math.pow(rand(), 0.72) * 1.12
      const angle = r * 4.4 + (arm * Math.PI * 2) / 3 + (rand() - 0.5) * 0.9
      const y = (rand() - 0.5) * 0.55 * (1 - r / 1.35)
      positions[i * 3] = Math.cos(angle) * r
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(angle) * r

      const c = palette[i % palette.length]
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return geo
  }, [mobile])

  useEffect(() => {
    return () => {
      starGeo.dispose()
    }
  }, [starGeo])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.elapsedTime
    const s = scrollRef.current

    if (groupRef.current) {
      // Centered in Hero, gracefully drifts right-up and fades behind during middle chapters
      const targetX = s < 0.2 ? THREE.MathUtils.lerp(0, 2.2, s / 0.2) : 2.6 + Math.sin(s * Math.PI) * 1.2
      const targetY = Math.sin(t * 0.6) * 0.16 + s * 3.8 - 0.1
      const targetZ = THREE.MathUtils.lerp(-0.4, -5.5, Math.min(1, s * 1.6))
      const targetScale = Math.max(0.28, 1.0 - s * 1.15) * (mobile ? 0.76 : 1)

      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        targetX + pointerRef.current.x * 0.25,
        dt * 3
      )
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY - pointerRef.current.y * 0.18,
        dt * 3
      )
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, dt * 3)
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, dt * 3))
      groupRef.current.visible = s < 0.65
    }

    if (nebulaRef.current) {
      nebulaRef.current.rotation.y = t * 0.16
      nebulaRef.current.rotation.x = Math.sin(t * 0.22) * 0.18 + 0.35
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.14
      ring1Ref.current.rotation.x = 1.2 + Math.sin(t * 0.3) * 0.08
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.11
      ring2Ref.current.rotation.y = t * 0.09
    }
    if (coreRef.current) {
      const pulse = 1 + Math.sin(t * 1.8) * 0.12
      coreRef.current.scale.setScalar(pulse)
    }
  })

  return (
    <group ref={groupRef} position={[0, -0.1, -0.4]}>
      {/* Warm inner golden starlight core */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshBasicMaterial color="#fff3d2" />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshBasicMaterial
          color="#e8c987"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Swirling miniature galaxy inside the glass */}
      <points ref={nebulaRef} geometry={starGeo}>
        <pointsMaterial
          size={mobile ? 0.055 : 0.045}
          vertexColors
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Translucent refractive glass orb shell */}
      <mesh>
        <sphereGeometry args={[1.38, mobile ? 36 : 56, mobile ? 36 : 56]} />
        <meshPhysicalMaterial
          color="#ebe3f7"
          emissive="#4d416e"
          emissiveIntensity={0.22}
          transparent
          opacity={0.22}
          roughness={0.06}
          metalness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.04}
          reflectivity={1}
          iridescence={0.85}
          iridescenceIOR={1.42}
          depthWrite={false}
        />
      </mesh>
      {/* Subtle luminous outer aura */}
      <mesh>
        <sphereGeometry args={[1.45, mobile ? 24 : 36, mobile ? 24 : 36]} />
        <meshBasicMaterial
          color="#e8c987"
          transparent
          opacity={0.07}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Delicate champagne-gold orbiting rings */}
      <mesh ref={ring1Ref} rotation={[1.2, 0.3, 0]}>
        <torusGeometry args={[1.72, 0.008, 12, 96]} />
        <meshBasicMaterial color="#f0cf88" transparent opacity={0.46} />
      </mesh>
      <mesh ref={ring2Ref} rotation={[0.7, -0.5, 0.4]}>
        <torusGeometry args={[1.95, 0.006, 12, 96]} />
        <meshBasicMaterial color="#b7a7d9" transparent opacity={0.32} />
      </mesh>
      <pointLight color="#ffdca0" intensity={2.2} distance={9} decay={2} />
    </group>
  )
}

/** Delicate slowly rotating 3D Moon */
function RotatingMoon({ scrollRef }: { scrollRef: React.MutableRefObject<number> }) {
  const moonRef = useRef<THREE.Group>(null)
  const texture = useMemo(() => createMoonTexture(), [])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useFrame((_state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const s = scrollRef.current
    if (!moonRef.current) return
    moonRef.current.rotation.y += dt * 0.06
    // Drifts poetically across the upper sky as you scroll toward finale
    const targetX = THREE.MathUtils.lerp(4.6, 2.2, s)
    const targetY = THREE.MathUtils.lerp(2.7, 2.35, Math.sin(s * Math.PI))
    moonRef.current.position.x = THREE.MathUtils.lerp(moonRef.current.position.x, targetX, dt * 2)
    moonRef.current.position.y = THREE.MathUtils.lerp(moonRef.current.position.y, targetY, dt * 2)
  })

  return (
    <group ref={moonRef} position={[4.6, 2.7, -11]}>
      <mesh>
        <sphereGeometry args={[1.35, 36, 36]} />
        <meshStandardMaterial
          map={texture}
          emissive="#f5dfb0"
          emissiveIntensity={0.28}
          roughness={0.85}
          metalness={0.04}
        />
      </mesh>
      {/* Soft atmospheric halo */}
      <mesh>
        <sphereGeometry args={[1.88, 24, 24]} />
        <meshBasicMaterial
          color="#f6e4bc"
          transparent
          opacity={0.09}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  )
}

/** Magical 3D constellation that gradually forms as the user scrolls (Section 3) */
function ScrollConstellation({ scrollRef }: { scrollRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)
  const starsRef = useRef<THREE.Group>(null)

  // Poetic crescent & crown constellation nodes (subtle tribute to Chandra — moon)
  const { targetNodes, scatterOffsets, edges } = useMemo(() => {
    const nodes: THREE.Vector3[] = [
      // Graceful crescent arc
      new THREE.Vector3(-2.6, 1.35, 0),
      new THREE.Vector3(-3.05, 0.35, 0.2),
      new THREE.Vector3(-2.75, -0.75, -0.15),
      new THREE.Vector3(-1.85, -1.52, 0.1),
      new THREE.Vector3(-0.65, -1.78, -0.2),
      new THREE.Vector3(0.58, -1.45, 0.15),
      // Ascending path of wishes
      new THREE.Vector3(1.55, -0.58, 0.25),
      new THREE.Vector3(2.25, 0.48, -0.1),
      new THREE.Vector3(1.9, 1.52, 0.2),
      // Guiding north star beside the crescent
      new THREE.Vector3(0.15, 0.72, 0.45),
      new THREE.Vector3(0.75, 1.45, -0.2),
      new THREE.Vector3(-1.05, 1.55, 0.1),
    ]
    const offsets = nodes.map(
      (_, i) =>
        new THREE.Vector3(
          Math.sin(i * 2.1) * 4.5,
          Math.cos(i * 1.7) * 3.2,
          Math.sin(i * 3.3) * 3.5 - 2
        )
    )
    const links: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5],
      [5, 6], [6, 7], [7, 8],
      [9, 10], [9, 11], [9, 6], [9, 0],
      [8, 10], [0, 11],
    ]
    return { targetNodes: nodes, scatterOffsets: offsets, edges: links }
  }, [])

  const lineObjects = useMemo(() => {
    return edges.map(() => {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
      const mat = new THREE.LineBasicMaterial({
        color: '#f6e4bc',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      return new THREE.Line(geo, mat)
    })
  }, [edges])

  useEffect(() => {
    return () => {
      lineObjects.forEach((line) => {
        line.geometry.dispose()
        ;(line.material as THREE.Material).dispose()
      })
    }
  }, [lineObjects])

  const tempA = useMemo(() => new THREE.Vector3(), [])
  const tempB = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const s = scrollRef.current
    const t = state.clock.elapsedTime

    // Appears smoothly across Section 3 ("A universe of possibilities", s ~ 0.42..0.82)
    const enter = THREE.MathUtils.smoothstep(s, 0.4, 0.62)
    const exit = 1 - THREE.MathUtils.smoothstep(s, 0.78, 0.94)
    const visibility = enter * exit
    const formProgress = THREE.MathUtils.smoothstep(s, 0.44, 0.68)

    if (groupRef.current) {
      groupRef.current.visible = visibility > 0.01
      groupRef.current.rotation.y = Math.sin(t * 0.16) * 0.12
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.35 + Math.sin(t * 0.35) * 0.12, dt * 3)
    }

    if (starsRef.current) {
      starsRef.current.children.forEach((child, i) => {
        const target = targetNodes[i]
        const offset = scatterOffsets[i]
        child.position.set(
          THREE.MathUtils.lerp(target.x + offset.x, target.x, formProgress),
          THREE.MathUtils.lerp(target.y + offset.y, target.y, formProgress),
          THREE.MathUtils.lerp(target.z + offset.z, target.z, formProgress)
        )
        const pulse = 0.75 + Math.sin(t * 2.2 + i * 0.9) * 0.3
        child.scale.setScalar((0.6 + formProgress * 0.6) * pulse * visibility)
      })
    }

    edges.forEach(([a, b], idx) => {
      const line = lineObjects[idx]
      const mat = line.material as THREE.LineBasicMaterial
      const segProgress = THREE.MathUtils.clamp((formProgress - idx / (edges.length * 1.15)) * 2.4, 0, 1)
      mat.opacity = segProgress * visibility * 0.58

      if (starsRef.current && mat.opacity > 0.01) {
        tempA.copy(starsRef.current.children[a].position)
        tempB.copy(starsRef.current.children[b].position)
        tempB.lerpVectors(tempA, tempB, segProgress)
        const pos = line.geometry.attributes.position as THREE.BufferAttribute
        pos.setXYZ(0, tempA.x, tempA.y, tempA.z)
        pos.setXYZ(1, tempB.x, tempB.y, tempB.z)
        pos.needsUpdate = true
      }
    })
  })

  return (
    <group ref={groupRef} position={[0, 0.35, -3.5]}>
      <group ref={starsRef}>
        {targetNodes.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[i === 9 ? 0.14 : 0.09, 16, 16]} />
            <meshBasicMaterial
              color={i === 9 ? '#fffaf0' : i % 3 === 0 ? '#f6e4bc' : '#dfd2f0'}
              transparent
              opacity={0.95}
            />
          </mesh>
        ))}
      </group>
      {lineObjects.map((line, i) => (
        <primitive key={i} object={line} />
      ))}
    </group>
  )
}

/** Field of tiny golden lights illuminating progressively as the page scrolls */
function ProgressiveLightField({ scrollRef, mobile }: { scrollRef: React.MutableRefObject<number>; mobile: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = mobile ? 95 : 190

  const { dummy, items } = useMemo(() => {
    const rand = createSeededRandom(202702)
    const arr = Array.from({ length: count }, (_, i) => {
      const z = -2 - (i / count) * 26
      const spread = 8 + Math.abs(z) * 0.72
      const x = (rand() - 0.5) * spread * 2
      // Gentle rolling valley shape
      const y = -3.3 + Math.sin(x * 0.25) * 0.45 + Math.cos(z * 0.22) * 0.3
      const threshold = 0.04 + (i / count) * 0.65
      const phase = rand() * Math.PI * 2
      return { x, y, z, threshold, phase, baseScale: 0.045 + rand() * 0.05 }
    })
    return { dummy: new THREE.Object3D(), items: arr }
  }, [count])

  useFrame((state) => {
    if (!meshRef.current) return
    const s = scrollRef.current
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i++) {
      const item = items[i]
      // Smoothly ignite progressively as user scrolls
      const lit = THREE.MathUtils.smoothstep(s, item.threshold - 0.1, item.threshold + 0.16)
      const pulse = 0.8 + Math.sin(t * 1.9 + item.phase) * 0.25
      const scale = item.baseScale * (0.18 + lit * 1.15) * pulse
      dummy.position.set(item.x, item.y + Math.sin(t * 0.6 + item.phase) * 0.04, item.z)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial
        color="#f6d899"
        transparent
        opacity={0.78}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  )
}

/** Magical tree with softly glowing golden leaves */
function GoldenTree({ scrollRef, mobile }: { scrollRef: React.MutableRefObject<number>; mobile: boolean }) {
  const treeRef = useRef<THREE.Group>(null)
  const leavesRef = useRef<THREE.Points>(null)

  const leafGeo = useMemo(() => {
    const count = mobile ? 140 : 280
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const c1 = new THREE.Color('#fff2cf')
    const c2 = new THREE.Color('#e8c987')
    const c3 = new THREE.Color('#d9924c')
    const c4 = new THREE.Color('#d8a3ad')

    const rand = createSeededRandom(202703)
    for (let i = 0; i < count; i++) {
      const r = Math.pow(rand(), 0.6) * 2.1
      const theta = rand() * Math.PI * 2
      const phi = Math.acos(2 * rand() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta) * 1.15
      positions[i * 3 + 1] = 2.4 + r * Math.cos(phi) * 0.85
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) * 0.9

      const pick = [c1, c2, c3, c4][i % 4]
      colors[i * 3] = pick.r
      colors[i * 3 + 1] = pick.g
      colors[i * 3 + 2] = pick.b
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return geo
  }, [mobile])

  useEffect(() => {
    return () => {
      leafGeo.dispose()
    }
  }, [leafGeo])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.elapsedTime
    const s = scrollRef.current
    if (!treeRef.current) return
    // Gently frames the lower left horizon during wish / heartfelt chapters
    const show = THREE.MathUtils.smoothstep(s, 0.14, 0.34) * (1 - THREE.MathUtils.smoothstep(s, 0.84, 0.98))
    treeRef.current.visible = show > 0.02
    const targetY = THREE.MathUtils.lerp(-6.2, -3.5, show)
    treeRef.current.position.y = THREE.MathUtils.lerp(treeRef.current.position.y, targetY, dt * 2.5)
    if (leavesRef.current) {
      leavesRef.current.rotation.y = Math.sin(t * 0.22) * 0.08
    }
  })

  return (
    <group ref={treeRef} position={[-5.2, -5.5, -9.5]} scale={1.15}>
      {/* Graceful dark trunk */}
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.1, 0.28, 2.5, 10]} />
        <meshStandardMaterial color="#1a1c2e" roughness={0.9} />
      </mesh>
      <mesh position={[-0.45, 1.85, 0]} rotation={[0, 0, 0.52]}>
        <cylinderGeometry args={[0.04, 0.1, 1.4, 8]} />
        <meshStandardMaterial color="#1a1c2e" roughness={0.9} />
      </mesh>
      <mesh position={[0.42, 1.95, 0.1]} rotation={[0.1, 0, -0.48]}>
        <cylinderGeometry args={[0.04, 0.1, 1.35, 8]} />
        <meshStandardMaterial color="#1a1c2e" roughness={0.9} />
      </mesh>
      {/* Glowing golden canopy */}
      <points ref={leavesRef} geometry={leafGeo}>
        <pointsMaterial
          size={mobile ? 0.18 : 0.15}
          vertexColors
          transparent
          opacity={0.76}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <pointLight position={[0, 2.5, 0.6]} color="#f0c87e" intensity={1.8} distance={8} decay={2} />
    </group>
  )
}

/** Floating translucent glass particles */
function FloatingGlassParticles({ mobile }: { mobile: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const items = useMemo(
    () =>
      Array.from({ length: mobile ? 10 : 18 }, (_, i) => ({
        x: ((i * 7.3) % 16) - 8,
        y: ((i * 4.9) % 9) - 4.5,
        z: -2 - (i % 6) * 1.9,
        scale: 0.08 + (i % 4) * 0.045,
        speed: 0.25 + (i % 5) * 0.08,
        phase: i * 1.1,
      })),
    [mobile]
  )

  useFrame((state) => {
    if (!groupRef.current) return
    const t = state.clock.elapsedTime
    groupRef.current.children.forEach((child, i) => {
      const item = items[i]
      child.position.y = item.y + Math.sin(t * item.speed + item.phase) * 0.45
      child.rotation.x = t * item.speed * 0.4 + item.phase
      child.rotation.y = t * item.speed * 0.35
    })
  })

  return (
    <group ref={groupRef}>
      {items.map((item, i) => (
        <mesh key={i} position={[item.x, item.y, item.z]} scale={item.scale}>
          <octahedronGeometry args={[1, 0]} />
          <meshPhysicalMaterial
            color={i % 2 === 0 ? '#f6e4bc' : '#d2c4ea'}
            emissive={i % 2 === 0 ? '#c99a4d' : '#7b6ba3'}
            emissiveIntensity={0.28}
            transparent
            opacity={0.48}
            roughness={0.08}
            metalness={0.25}
            clearcoat={1}
            clearcoatRoughness={0.05}
            iridescence={0.65}
          />
        </mesh>
      ))}
    </group>
  )
}

/** Warm rising sky lanterns during heartfelt wish & transition to finale */
function SkyLanterns({ scrollRef, mobile }: { scrollRef: React.MutableRefObject<number>; mobile: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const lanterns = useMemo(
    () =>
      Array.from({ length: mobile ? 9 : 16 }, (_, i) => ({
        x: ((i * 3.9) % 14) - 7,
        baseY: -4 + (i % 5) * 1.6,
        z: -4 - (i % 6) * 2.1,
        speed: 0.28 + (i % 4) * 0.09,
        phase: i * 1.37,
        scale: 0.6 + (i % 3) * 0.2,
      })),
    [mobile]
  )

  useFrame((state) => {
    if (!groupRef.current) return
    const s = scrollRef.current
    const t = state.clock.elapsedTime
    const active = THREE.MathUtils.smoothstep(s, 0.56, 0.72)
    groupRef.current.visible = active > 0.02

    groupRef.current.children.forEach((child, i) => {
      const l = lanterns[i]
      const cycle = ((t * l.speed + l.phase) % 9.5) - 4.2
      child.position.set(l.x + Math.sin(t * 0.5 + l.phase) * 0.35, cycle, l.z)
      child.scale.setScalar(l.scale * (0.4 + active * 0.6))
    })
  })

  return (
    <group ref={groupRef} visible={false}>
      {lanterns.map((_, i) => (
        <group key={i}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.12, 0.34, 12]} />
            <meshStandardMaterial
              color="#ffdca0"
              emissive="#e39d52"
              emissiveIntensity={1.2}
              transparent
              opacity={0.72}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <sphereGeometry args={[0.06, 10, 10]} />
            <meshBasicMaterial color="#fff8e4" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function SceneContent({ scrollRef, pointerRef, mobile }: WorldSceneProps) {
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const s = scrollRef.current
    // Subtle dreamy camera parallax following scroll + pointer
    const targetX = pointerRef.current.x * 0.45
    const targetY = -pointerRef.current.y * 0.28 + Math.sin(s * Math.PI) * 0.45
    const targetZ = 6.2 - s * 0.85
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, dt * 1.8)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, dt * 1.8)
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, dt * 1.8)
    state.camera.lookAt(0, 0.1, -2.5)
  })

  return (
    <>
      <fogExp2 attach="fog" args={['#091022', 0.036]} />
      <ambientLight intensity={0.42} color="#9d90ba" />
      <directionalLight position={[5, 6, 4]} intensity={1.4} color="#ffeed2" />
      <directionalLight position={[-6, 2, -2]} intensity={0.75} color="#b7a7d9" />
      <pointLight position={[0, -4, -6]} intensity={1.2} color="#d9924c" distance={18} decay={2} />

      <Stars
        radius={45}
        depth={35}
        count={mobile ? 650 : 1400}
        factor={3.1}
        saturation={0.25}
        fade
        speed={0.45}
      />

      <RotatingMoon scrollRef={scrollRef} />
      <UniverseGlassOrb scrollRef={scrollRef} pointerRef={pointerRef} mobile={mobile} />
      <ScrollConstellation scrollRef={scrollRef} />
      <ProgressiveLightField scrollRef={scrollRef} mobile={mobile} />
      <GoldenTree scrollRef={scrollRef} mobile={mobile} />
      <FloatingGlassParticles mobile={mobile} />
      <SkyLanterns scrollRef={scrollRef} mobile={mobile} />
    </>
  )
}

export default function WorldCanvas({
  scrollRef,
  pointerRef,
}: {
  scrollRef: React.MutableRefObject<number>
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
}) {
  const mobile = useMemo(() => isMobileViewport(), [])

  return (
    <div className="pointer-events-none fixed inset-0 z-10" aria-hidden="true">
      <Canvas
        dpr={mobile ? [1, 1.4] : [1, 1.8]}
        camera={{ position: [0, 0, 6.2], fov: 46 }}
        gl={{
          alpha: true,
          antialias: !mobile,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <SceneContent scrollRef={scrollRef} pointerRef={pointerRef} mobile={mobile} />
      </Canvas>
    </div>
  )
}
