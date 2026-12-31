import { Float, Sparkles } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { isMobileViewport } from '../utils/webgl'

interface EnvelopeMeshProps {
  opening: boolean
  pointer: React.MutableRefObject<{ x: number; y: number }>
}

function GoldEdgeFrame({
  points,
  color = '#f0d290',
}: {
  points: [number, number, number][]
  color?: string
}) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      false,
      'catmullrom',
      0.01
    )
    return new THREE.TubeGeometry(curve, Math.max(12, points.length * 6), 0.014, 8, false)
  }, [points])

  useEffect(() => {
    return () => {
      geometry.dispose()
    }
  }, [geometry])

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        metalness={0.92}
        roughness={0.22}
        emissive="#c99a4d"
        emissiveIntensity={0.28}
      />
    </mesh>
  )
}

function EnvelopeModel({ opening, pointer }: EnvelopeMeshProps) {
  const groupRef = useRef<THREE.Group>(null)
  const flapRef = useRef<THREE.Group>(null)
  const letterRef = useRef<THREE.Group>(null)
  const sealRef = useRef<THREE.Group>(null)
  const lightRef = useRef<THREE.PointLight>(null)
  const glowRef = useRef<THREE.Mesh>(null)
  const openProgress = useRef(0)

  // Dimensions of the refined glass envelope
  const W = 2.75
  const H = 1.78
  const D = 0.09
  const halfW = W / 2
  const halfH = H / 2

  // Triangular top flap geometry anchored at hinge line (y = 0)
  const flapGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-halfW, 0)
    shape.lineTo(halfW, 0)
    shape.lineTo(0, -1.04)
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
    })
    geo.translate(0, 0, -0.014)
    return geo
  }, [halfW])

  // Inner triangular fold lines for frosted envelope back pocket realism
  const frontPocketGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-halfW, -halfH)
    shape.lineTo(halfW, -halfH)
    shape.lineTo(halfW, halfH)
    shape.lineTo(0, -0.08)
    shape.lineTo(-halfW, halfH)
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
    geo.translate(0, 0, -0.011)
    return geo
  }, [halfW, halfH])

  useEffect(() => {
    return () => {
      flapGeo.dispose()
      frontPocketGeo.dispose()
    }
  }, [flapGeo, frontPocketGeo])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.elapsedTime

    if (opening) {
      openProgress.current = Math.min(1, openProgress.current + dt * 0.62)
    }
    const p = openProgress.current
    // Smooth eased curves for choreographed opening
    const flapEase = Math.min(1, Math.max(0, (p - 0.04) / 0.45))
    const smoothFlap = 1 - Math.pow(1 - flapEase, 3)

    const letterEase = Math.min(1, Math.max(0, (p - 0.28) / 0.62))
    const smoothLetter = 1 - Math.pow(1 - letterEase, 3)

    const sealEase = Math.min(1, Math.max(0, p / 0.26))

    if (groupRef.current) {
      // Gentle pointer-reactive tilt before opening, settles forward during reveal
      const targetRotY = opening
        ? Math.sin(t * 0.4) * 0.03
        : pointer.current.x * 0.26 + Math.sin(t * 0.55) * 0.05
      const targetRotX = opening
        ? -0.08 * smoothFlap + 0.04
        : -pointer.current.y * 0.16 + Math.cos(t * 0.42) * 0.03
      const targetScale = 1 + smoothLetter * 0.16
      const targetZ = smoothLetter * 0.85

      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, dt * 4)
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, dt * 4)
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, dt * 3))
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, dt * 2.5)
    }

    if (flapRef.current) {
      // Swing upward/back around top hinge line
      flapRef.current.rotation.x = -smoothFlap * (Math.PI * 0.92)
    }

    if (letterRef.current) {
      letterRef.current.position.y = THREE.MathUtils.lerp(0.0, 1.36, smoothLetter)
      letterRef.current.position.z = THREE.MathUtils.lerp(-0.015, 0.24, smoothLetter)
      letterRef.current.rotation.x = -smoothLetter * 0.1
    }

    if (sealRef.current) {
      sealRef.current.scale.setScalar(Math.max(0.001, 1 - sealEase * 0.95))
      sealRef.current.position.z = 0.095 + sealEase * 0.35
      sealRef.current.rotation.z = sealEase * 0.8
      sealRef.current.visible = sealEase < 0.98
    }

    if (lightRef.current) {
      lightRef.current.intensity = 1.1 + smoothFlap * 4.5 + smoothLetter * 6.0
    }

    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.12 + smoothFlap * 0.38 + smoothLetter * 0.42
      glowRef.current.scale.setScalar(0.85 + smoothFlap * 0.65 + smoothLetter * 1.1)
    }
  })

  return (
    <Float
      speed={opening ? 0.5 : 1.5}
      rotationIntensity={opening ? 0.04 : 0.12}
      floatIntensity={opening ? 0.08 : 0.32}
    >
      <group ref={groupRef} position={[0, -0.04, 0]}>
        {/* Back frosted glass plate */}
        <mesh position={[0, 0, -D / 2]}>
          <boxGeometry args={[W, H, 0.036]} />
          <meshPhysicalMaterial
            color="#d8d4ec"
            emissive="#2b2f52"
            emissiveIntensity={0.35}
            transparent
            opacity={0.36}
            roughness={0.18}
            metalness={0.15}
            clearcoat={1}
            clearcoatRoughness={0.08}
            reflectivity={0.95}
            iridescence={0.65}
            iridescenceIOR={1.38}
          />
        </mesh>

        {/* Subtle warm ivory glow plane rising inside envelope */}
        <mesh ref={glowRef} position={[0, 0.25, 0.02]}>
          <planeGeometry args={[2.5, 1.8]} />
          <meshBasicMaterial
            color="#f6dda4"
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Rising luminous letter card inside envelope */}
        <group ref={letterRef} position={[0, 0, -0.015]}>
          <mesh>
            <boxGeometry args={[W - 0.3, H - 0.24, 0.026]} />
            <meshStandardMaterial
              color="#f8f1e2"
              roughness={0.48}
              metalness={0.04}
              emissive="#f4d596"
              emissiveIntensity={opening ? 0.95 : 0.22}
            />
          </mesh>
          {/* Delicate gold shimmer lines suggesting a handwritten wish */}
          <mesh position={[0, 0.22, 0.016]}>
            <planeGeometry args={[1.3, 0.022]} />
            <meshBasicMaterial color="#c99a4d" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0, 0.06, 0.016]}>
            <planeGeometry args={[1.65, 0.016]} />
            <meshBasicMaterial color="#c99a4d" transparent opacity={0.4} />
          </mesh>
          <mesh position={[0, -0.08, 0.016]}>
            <planeGeometry args={[1.1, 0.016]} />
            <meshBasicMaterial color="#c99a4d" transparent opacity={0.38} />
          </mesh>
          <mesh position={[0, -0.28, 0.016]}>
            <circleGeometry args={[0.075, 24]} />
            <meshBasicMaterial color="#e8c987" transparent opacity={0.75} />
          </mesh>
        </group>

        {/* Front glass pocket with diagonal folds */}
        <mesh geometry={frontPocketGeo} position={[0, 0, D / 2]}>
          <meshPhysicalMaterial
            color="#ede6f6"
            emissive="#3b3559"
            emissiveIntensity={0.28}
            transparent
            opacity={0.38}
            roughness={0.14}
            metalness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.06}
            reflectivity={1}
            iridescence={0.55}
            iridescenceIOR={1.36}
          />
        </mesh>

        {/* Champagne gold outer border trim */}
        <GoldEdgeFrame
          points={[
            [-halfW, -halfH, D / 2 + 0.012],
            [halfW, -halfH, D / 2 + 0.012],
            [halfW, halfH, D / 2 + 0.012],
            [-halfW, halfH, D / 2 + 0.012],
            [-halfW, -halfH, D / 2 + 0.012],
          ]}
        />

        {/* Delicate inner diagonal gold seams */}
        <GoldEdgeFrame
          points={[
            [-halfW, -halfH, D / 2 + 0.016],
            [0, -0.08, D / 2 + 0.016],
            [halfW, -halfH, D / 2 + 0.016],
          ]}
          color="#d9b775"
        />

        {/* Hinged 3D top flap */}
        <group ref={flapRef} position={[0, halfH, D / 2 + 0.018]}>
          <mesh geometry={flapGeo}>
            <meshPhysicalMaterial
              color="#f4eef9"
              emissive="#4a3e63"
              emissiveIntensity={0.28}
              transparent
              opacity={0.44}
              roughness={0.12}
              metalness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.06}
              reflectivity={1}
              iridescence={0.6}
              iridescenceIOR={1.4}
            />
          </mesh>
          <GoldEdgeFrame
            points={[
              [-halfW, 0, 0.02],
              [0, -1.04, 0.02],
              [halfW, 0, 0.02],
            ]}
          />
        </group>

        {/* Embossed champagne-gold crescent wax seal */}
        <group ref={sealRef} position={[0, -0.14, D / 2 + 0.055]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.21, 0.23, 0.042, 32]} />
            <meshStandardMaterial
              color="#e6c37a"
              metalness={0.86}
              roughness={0.22}
              emissive="#c48f3e"
              emissiveIntensity={0.42}
            />
          </mesh>
          <mesh position={[0, 0, 0.024]}>
            <torusGeometry args={[0.14, 0.012, 12, 32]} />
            <meshStandardMaterial
              color="#fff0c8"
              metalness={0.95}
              roughness={0.18}
              emissive="#f5d896"
              emissiveIntensity={0.55}
            />
          </mesh>
          {/* Tiny glowing star dot at seal center */}
          <mesh position={[0, 0, 0.028]}>
            <octahedronGeometry args={[0.045, 0]} />
            <meshStandardMaterial
              color="#fffaf0"
              emissive="#f6e4bc"
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>

        {/* Warm point light blossoming from inside the envelope */}
        <pointLight
          ref={lightRef}
          position={[0, 0.15, 0.28]}
          color="#ffdca0"
          intensity={1.1}
          distance={7}
          decay={1.8}
        />

        {/* Delicate floating gold sparkles around the envelope */}
        <Sparkles
          count={opening ? 64 : 28}
          scale={opening ? [5.2, 3.8, 3.2] : [4.4, 2.8, 2.2]}
          size={opening ? 3.2 : 2.1}
          speed={opening ? 1.4 : 0.35}
          opacity={opening ? 0.95 : 0.7}
          color="#f6e4bc"
        />
      </group>
    </Float>
  )
}

export default function Envelope3D({
  opening,
  pointer,
}: {
  opening: boolean
  pointer: React.MutableRefObject<{ x: number; y: number }>
}) {
  const mobile = isMobileViewport()

  return (
    <Canvas
      dpr={mobile ? [1, 1.5] : [1, 2]}
      camera={{ position: [0, 0.05, 5.2], fov: 38 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.48} color="#b7a7d9" />
      <directionalLight position={[4, 5, 6]} intensity={1.85} color="#fff1d8" />
      <directionalLight position={[-5, 2, 3]} intensity={0.9} color="#b7a7d9" />
      <pointLight position={[0, -2.5, 2]} intensity={0.75} color="#d8a3ad" />
      <EnvelopeModel opening={opening} pointer={pointer} />
    </Canvas>
  )
}
