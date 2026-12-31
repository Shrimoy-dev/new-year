import { Float, Sparkles } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { isMobileViewport } from '../utils/webgl'

export type LittleThingKey = 'laughter' | 'places' | 'conversations' | 'food' | 'days'

interface LittleThings3DProps {
  active: LittleThingKey
}

/** 1. Unexpected laughter — radiant golden starlight prism with joyful orbiting sparkles */
function LaughterSculpture() {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.55
    ref.current.rotation.z = Math.sin(t * 0.8) * 0.16
  })
  return (
    <group ref={ref}>
      <mesh>
        <octahedronGeometry args={[0.78, 0]} />
        <meshPhysicalMaterial
          color="#ffe6b0"
          emissive="#e8b85c"
          emissiveIntensity={0.46}
          transparent
          opacity={0.82}
          roughness={0.1}
          metalness={0.28}
          clearcoat={1}
          clearcoatRoughness={0.05}
          iridescence={0.75}
        />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          rotation={[i * 0.9, i * 1.1, 0]}
        >
          <torusGeometry args={[1.15 + i * 0.16, 0.015, 10, 64]} />
          <meshStandardMaterial color="#f6e4bc" metalness={0.9} roughness={0.2} emissive="#c99a4d" emissiveIntensity={0.35} />
        </mesh>
      ))}
    </group>
  )
}

/** 2. Familiar places — cozy glowing cottage lantern with warm amber windows */
function PlacesSculpture() {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.38
  })
  return (
    <group ref={ref} position={[0, -0.15, 0]}>
      {/* Base */}
      <mesh position={[0, -0.58, 0]}>
        <cylinderGeometry args={[0.78, 0.86, 0.14, 24]} />
        <meshStandardMaterial color="#1f2740" roughness={0.6} metalness={0.3} />
      </mesh>
      {/* Cottage walls */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.05, 0.92, 0.95]} />
        <meshStandardMaterial color="#2a2f48" roughness={0.65} metalness={0.15} />
      </mesh>
      {/* Warm glowing arched window */}
      <mesh position={[0, -0.02, 0.49]}>
        <planeGeometry args={[0.38, 0.48]} />
        <meshBasicMaterial color="#ffe4a8" />
      </mesh>
      {/* Side glowing window */}
      <mesh position={[0.535, 0.04, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.3, 0.32]} />
        <meshBasicMaterial color="#f5cc82" />
      </mesh>
      {/* Pitched roof */}
      <mesh position={[0, 0.72, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.96, 0.78, 4]} />
        <meshStandardMaterial color="#1b2238" roughness={0.45} metalness={0.35} />
      </mesh>
      {/* Tiny chimney */}
      <mesh position={[0.32, 0.85, -0.18]}>
        <boxGeometry args={[0.16, 0.38, 0.16]} />
        <meshStandardMaterial color="#242c44" roughness={0.7} />
      </mesh>
      <pointLight position={[0, 0, 0.9]} color="#ffd588" intensity={3.2} distance={5} decay={2} />
    </group>
  )
}

/** 3. Lovely conversations — twin softly intertwined glowing glass spheres */
function ConversationsSculpture() {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current) return
    const t = state.clock.elapsedTime
    ref.current.rotation.y = t * 0.48
    ref.current.children[0].position.y = Math.sin(t * 1.1) * 0.12
    ref.current.children[1].position.y = -Math.sin(t * 1.1) * 0.12
  })
  return (
    <group ref={ref}>
      <mesh position={[-0.58, 0, 0.15]}>
        <sphereGeometry args={[0.56, 36, 36]} />
        <meshPhysicalMaterial
          color="#f6e4bc"
          emissive="#e8b85c"
          emissiveIntensity={0.42}
          transparent
          opacity={0.78}
          roughness={0.1}
          metalness={0.22}
          clearcoat={1}
          clearcoatRoughness={0.06}
          iridescence={0.7}
        />
      </mesh>
      <mesh position={[0.58, 0, -0.15]}>
        <sphereGeometry args={[0.52, 36, 36]} />
        <meshPhysicalMaterial
          color="#dccce8"
          emissive="#b7a7d9"
          emissiveIntensity={0.45}
          transparent
          opacity={0.78}
          roughness={0.1}
          metalness={0.22}
          clearcoat={1}
          clearcoatRoughness={0.06}
          iridescence={0.7}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0.25, 0]}>
        <torusGeometry args={[1.08, 0.016, 12, 64]} />
        <meshStandardMaterial color="#f6e4bc" metalness={0.92} roughness={0.2} />
      </mesh>
    </group>
  )
}

/** 4. Favourite food — warm ceramic teacup/bowl with rising golden steam */
function FoodSculpture() {
  const steamRef = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!steamRef.current) return
    const t = state.clock.elapsedTime
    steamRef.current.children.forEach((p, i) => {
      const cycle = (t * 0.65 + i * 0.45) % 1.4
      p.position.y = 0.25 + cycle * 0.95
      p.position.x = Math.sin(t * 1.4 + i * 2.1) * 0.16
      p.scale.setScalar((1 - cycle / 1.4) * 0.16 + 0.05)
    })
  })
  return (
    <group position={[0, -0.35, 0]}>
      {/* Saucer */}
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.98, 0.72, 0.09, 36]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.3} metalness={0.1} />
      </mesh>
      {/* Porcelain cup */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.66, 0.44, 0.74, 36]} />
        <meshStandardMaterial color="#f7f2e8" roughness={0.26} metalness={0.08} />
      </mesh>
      {/* Champagne rim */}
      <mesh position={[0, 0.64, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.65, 0.022, 12, 48]} />
        <meshStandardMaterial color="#e8c987" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* Warm golden tea surface */}
      <mesh position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.58, 32]} />
        <meshStandardMaterial color="#d9924c" emissive="#c47e36" emissiveIntensity={0.45} roughness={0.12} />
      </mesh>
      {/* Delicate handle */}
      <mesh position={[0.66, 0.3, 0]} rotation={[0, 0, -0.15]}>
        <torusGeometry args={[0.24, 0.042, 12, 24, Math.PI * 1.15]} />
        <meshStandardMaterial color="#e8c987" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Rising luminous steam motes */}
      <group ref={steamRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[1, 14, 14]} />
            <meshBasicMaterial color="#fff3d8" transparent opacity={0.48} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** 5. Days better than expected — blooming translucent glass lotus */
function BetterDaysSculpture() {
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!ref.current) return
    ref.current.rotation.y = state.clock.elapsedTime * 0.32
  })
  return (
    <group ref={ref} position={[0, -0.12, 0]}>
      {/* Warm golden center core */}
      <mesh position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.26, 24, 24]} />
        <meshStandardMaterial color="#fff2cf" emissive="#f0c878" emissiveIntensity={0.95} />
      </mesh>
      {/* Inner & outer glass petals */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i * Math.PI * 2) / 6
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.1, 0.42]} rotation={[0.58, 0, 0]} scale={[0.55, 1.05, 0.18]}>
              <sphereGeometry args={[0.45, 20, 20]} />
              <meshPhysicalMaterial
                color={i % 2 === 0 ? '#f6e4bc' : '#e6bac2'}
                emissive={i % 2 === 0 ? '#b88c42' : '#9c6874'}
                emissiveIntensity={0.28}
                transparent
                opacity={0.74}
                roughness={0.12}
                metalness={0.2}
                clearcoat={1}
                clearcoatRoughness={0.06}
                iridescence={0.6}
              />
            </mesh>
            <mesh position={[0, -0.04, 0.66]} rotation={[1.05, 0, 0]} scale={[0.58, 1.15, 0.16]}>
              <sphereGeometry args={[0.46, 20, 20]} />
              <meshPhysicalMaterial
                color="#d8cae8"
                emissive="#726094"
                emissiveIntensity={0.26}
                transparent
                opacity={0.66}
                roughness={0.14}
                metalness={0.18}
                clearcoat={1}
                clearcoatRoughness={0.06}
                iridescence={0.55}
              />
            </mesh>
          </group>
        )
      })}
      <pointLight position={[0, 0.25, 0]} color="#ffd89c" intensity={2.6} distance={4.5} decay={2} />
    </group>
  )
}

export default function LittleThings3D({ active }: LittleThings3DProps) {
  const mobile = isMobileViewport()

  return (
    <Canvas
      dpr={mobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0.35, 3.8], fov: 40 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.6} color="#cfc3e6" />
      <directionalLight position={[4, 5, 4]} intensity={1.9} color="#fff1d8" />
      <directionalLight position={[-4, 1, 2]} intensity={0.95} color="#d8a3ad" />

      <Float speed={1.6} rotationIntensity={0.15} floatIntensity={0.32}>
        {active === 'laughter' && <LaughterSculpture />}
        {active === 'places' && <PlacesSculpture />}
        {active === 'conversations' && <ConversationsSculpture />}
        {active === 'food' && <FoodSculpture />}
        {active === 'days' && <BetterDaysSculpture />}
      </Float>

      <Sparkles count={22} scale={[3.4, 2.8, 2.2]} size={1.8} speed={0.38} opacity={0.65} color="#f6e4bc" />
    </Canvas>
  )
}
