import { useEffect, useState, type CSSProperties } from 'react'
import { Canvas } from '@react-three/fiber'
import { Float, OrbitControls } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Compass,
  Eye,
  Heart,
  LayoutDashboard,
  Menu,
  Puzzle,
  Route,
  Sparkles,
  X,
} from 'lucide-react'

import './index.css'
import ExpressionExplorer from './ExpressionExplorer'
import LearningLibrary from './LearningLibrary'
import SocialPracticeTown from './SocialPracticeTown'
import ARDiscoveryLab from './ARDiscoveryLab'
import LearnerDashboard from './LearnerDashboard'
import AIAssistantWidget from './AIAssistantWidget'
import PathwayPlanner from './PathwayPlanner'

type Destination = {
  id: string
  title: string
  description: string
  icon: typeof Eye
  color: string
  number: string
}

const destinations: Destination[] = [
  {
    id: 'expressions',
    title: 'Expression Explorer',
    description:
      'Explore facial features and different ways people express themselves.',
    icon: Eye,
    color: '#a78bfa',
    number: '01',
  },
  {
    id: 'library',
    title: 'Learning Library',
    description:
      'Discover everyday routines, sensory needs, and communication choices.',
    icon: BookOpen,
    color: '#67cde5',
    number: '02',
  },
  {
    id: 'practice',
    title: 'Social Practice Town',
    description:
      'Try different responses in a cafÃ©, classroom, park, and shop.',
    icon: Puzzle,
    color: '#ec91c4',
    number: '03',
  },
  {
    id: 'ar',
    title: 'AR Discovery Lab',
    description:
      'Explore interactive 3D objects in a virtual or real-world setting.',
    icon: Compass,
    color: '#68cfa0',
    number: '04',
  },
  {
    id: 'dashboard',
    title: 'My Learning Dashboard',
    description:
      'See your completed lessons, saved activities, and expression quiz history.',
    icon: LayoutDashboard,
    color: '#b9a6e8',
    number: '05',
  },
  {
    id: 'pathways',
    title: 'My Pathway Planner',
    description:
      'Create personal learning goals and choose your own activity pathway.',
    icon: Route,
    color: '#9d8bd7',
    number: '06',
  },
]


function Tree({
  position,
  scale = 1,
  tint = '#63bd8d',
}: {
  position: [number, number, number]
  scale?: number
  tint?: string
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.34, 8]} />
        <meshStandardMaterial color="#986c50" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <coneGeometry args={[0.25, 0.48, 7]} />
        <meshStandardMaterial color={tint} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.64, 0]} castShadow>
        <coneGeometry args={[0.18, 0.36, 7]} />
        <meshStandardMaterial color="#a8e1a9" roughness={0.85} />
      </mesh>
    </group>
  )
}

function Cottage({
  position,
  roofColor,
  large = false,
}: {
  position: [number, number, number]
  roofColor: string
  large?: boolean
}) {
  const s = large ? 1.2 : 0.82
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.48, 0.48, 0.42]} />
        <meshStandardMaterial color="#fffaf0" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.57, 0]} castShadow>
        <coneGeometry args={[0.39, 0.38, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 0.18, 0.214]}>
        <boxGeometry args={[0.11, 0.25, 0.018]} />
        <meshStandardMaterial color="#b77f68" roughness={0.8} />
      </mesh>
      <mesh position={[-0.14, 0.32, 0.218]}>
        <boxGeometry args={[0.09, 0.11, 0.018]} />
        <meshStandardMaterial color="#80d9ee" emissive="#80d9ee" emissiveIntensity={0.22} />
      </mesh>
      <mesh position={[0.14, 0.32, 0.218]}>
        <boxGeometry args={[0.09, 0.11, 0.018]} />
        <meshStandardMaterial color="#80d9ee" emissive="#80d9ee" emissiveIntensity={0.22} />
      </mesh>
    </group>
  )
}

function Companion({
  position,
  color = '#f3c4a8',
}: {
  position: [number, number, number]
  color?: string
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[-0.052, 0.2, 0.132]}>
        <sphereGeometry args={[0.018, 12, 12]} />
        <meshBasicMaterial color="#342b49" />
      </mesh>
      <mesh position={[0.052, 0.2, 0.132]}>
        <sphereGeometry args={[0.018, 12, 12]} />
        <meshBasicMaterial color="#342b49" />
      </mesh>
      <mesh position={[0, 0.105, 0.137]}>
        <sphereGeometry args={[0.018, 10, 10]} />
        <meshBasicMaterial color="#a56f69" />
      </mesh>
    </group>
  )
}

function FloatingIsland({
  position,
  color,
  accent,
  scale = 1,
  destinationId,
  label,
  onSelect,
  onHover,
  kind = 'village',
}: {
  position: [number, number, number]
  color: string
  accent: string
  scale?: number
  destinationId: string
  label: string
  onSelect: (id: string) => void
  onHover: (label: string | null) => void
  kind?: 'village' | 'expressions' | 'books' | 'town' | 'ar'
}) {
  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    document.body.style.cursor = 'auto'
    onHover(null)
    onSelect(destinationId)
  }

  return (
    <group
      position={position}
      scale={scale}
      onClick={handleClick}
      onPointerOver={(event) => {
        event.stopPropagation()
        document.body.style.cursor = 'pointer'
        onHover(label)
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
        onHover(null)
      }}
    >
      {/* Faceted floating rock base */}
      <mesh position={[0, -0.35, 0]} rotation={[0, 0, 0]} castShadow>
        <coneGeometry args={[1.12, 0.92, 7, 1]} />
        <meshStandardMaterial color="#8773b5" roughness={0.94} flatShading />
      </mesh>
      <mesh position={[0, -0.13, 0]} castShadow>
        <cylinderGeometry args={[1.22, 1.08, 0.22, 9]} />
        <meshStandardMaterial color={accent} roughness={0.8} flatShading />
      </mesh>
      {/* Rich grass surface and inner ground */}
      <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.2, 0.12, 9]} />
        <meshStandardMaterial color="#72c98d" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[1.08, 1.08, 0.035, 9]} />
        <meshStandardMaterial color="#dff2d9" roughness={1} />
      </mesh>

      {/* Small stones and flowers around the island rim */}
      {[-0.78, -0.42, 0.42, 0.78].map((x, i) => (
        <group key={x} position={[x, 0.12, i % 2 === 0 ? 0.48 : -0.43]}>
          <mesh position={[0, 0.045, 0]} rotation={[0.2, 0.3, 0.1]}>
            <dodecahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color={i % 2 ? '#f5d6ec' : '#c9c1e9'} roughness={0.8} />
          </mesh>
          <mesh position={[0.09, 0.04, 0.03]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshStandardMaterial color={i % 2 ? '#ffd46b' : '#f7a8c8'} />
          </mesh>
        </group>
      ))}

      {kind === 'village' && (
        <>
          <Cottage position={[-0.12, 0.12, -0.08]} roofColor="#7959db" large />
          <Tree position={[-0.65, 0.12, 0.12]} scale={0.92} tint="#279b68" />
          <Tree position={[0.62, 0.12, 0.02]} scale={0.86} tint="#38a978" />
          <Tree position={[0.83, 0.12, -0.35]} scale={0.62} />
          <mesh position={[0.02, 0.13, 0.58]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.42, 0.045, 0.48]} />
            <meshStandardMaterial color="#d9a56e" roughness={0.9} />
          </mesh>
          <Companion position={[0.42, 0.12, 0.38]} />
          <mesh position={[0, 0.91, -0.08]}>
            <boxGeometry args={[0.035, 0.62, 0.035]} />
            <meshStandardMaterial color="#8b5de0" />
          </mesh>
          <mesh position={[0.14, 1.14, -0.08]} rotation={[0, 0, -0.1]}>
            <planeGeometry args={[0.34, 0.2]} />
            <meshStandardMaterial color="#ff6eb5" side={2} />
          </mesh>
        </>
      )}

      {kind === 'expressions' && (
        <>
          <Tree position={[-0.72, 0.12, -0.1]} scale={0.76} tint="#78c6a6" />
          <group position={[0.05, 0.56, 0.05]} rotation={[0, -0.2, 0]}>
            {/* Calm pastel face medallion */}
            <mesh castShadow>
              <cylinderGeometry args={[0.38, 0.38, 0.12, 28]} />
              <meshStandardMaterial color="#f6d1b8" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0, -0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.04, 12, 32]} />
              <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[-0.12, 0.06, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.03, 14]} />
              <meshBasicMaterial color="#3c2f54" />
            </mesh>
            <mesh position={[0.12, 0.06, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.03, 14]} />
              <meshBasicMaterial color="#3c2f54" />
            </mesh>
            <mesh position={[0, -0.11, 0.07]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.12, 0.025, 10, 20, Math.PI]} />
              <meshBasicMaterial color="#87505c" />
            </mesh>
          </group>
          <mesh position={[0.62, 0.65, -0.15]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial color="#c4b5fd" emissive="#a78bfa" emissiveIntensity={0.45} />
          </mesh>
        </>
      )}

      {kind === 'books' && (
        <>
          <Tree position={[-0.72, 0.12, -0.15]} scale={0.85} />
          <Cottage position={[0.48, 0.12, -0.12]} roofColor="#48b9d5" />
          <group position={[-0.05, 0.23, 0.34]} rotation={[0, -0.18, 0]}>
            {[0, 1, 2].map((n) => (
              <mesh key={n} position={[0, n * 0.085, 0]}>
                <boxGeometry args={[0.55, 0.075, 0.34]} />
                <meshStandardMaterial color={['#f6a4c7', '#6fcde4', '#a78bfa'][n]} roughness={0.6} />
              </mesh>
            ))}
          </group>
        </>
      )}

      {kind === 'town' && (
        <>
          <Cottage position={[-0.45, 0.12, -0.12]} roofColor="#f08caa" />
          <Cottage position={[0.35, 0.12, -0.16]} roofColor="#62b9df" />
          <Tree position={[0.78, 0.12, 0.18]} scale={0.72} />
          <mesh position={[0, 0.18, 0.45]}>
            <boxGeometry args={[0.42, 0.035, 0.42]} />
            <meshStandardMaterial color="#f6d9a5" />
          </mesh>
          <Companion position={[0.1, 0.12, 0.52]} color="#f3b3c9" />
        </>
      )}

      {kind === 'ar' && (
        <>
          <mesh position={[0, 0.45, 0.02]} rotation={[0.15, 0.3, 0]}>
            <torusGeometry args={[0.36, 0.065, 12, 36]} />
            <meshStandardMaterial color="#32b8ee" emissive="#32b8ee" emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0, 0.48, 0.02]}>
            <icosahedronGeometry args={[0.22, 1]} />
            <meshStandardMaterial color="#a6eaff" metalness={0.2} roughness={0.2} emissive="#55c9ff" emissiveIntensity={0.3} />
          </mesh>
          <Tree position={[-0.72, 0.12, -0.1]} scale={0.72} />
          <Tree position={[0.7, 0.12, -0.1]} scale={0.68} />
        </>
      )}


      <mesh position={[0.88, 0.18, 0.38]} rotation={[0.2, 0.5, 0.2]}>
        <dodecahedronGeometry args={[0.09, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.2} />
      </mesh>
    </group>
  )
}

function LearningWorld({
  onSelect,
  onHover,
  reducedMotion,
}: {
  onSelect: (id: string) => void
  onHover: (label: string | null) => void
  reducedMotion: boolean
}) {
  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  return (
    <Canvas
      camera={{ position: [0, 5.1, 10.5], fov: 39 }}
      dpr={[1, 1.5]}
      shadows
      gl={{ antialias: true, alpha: true }}
      fallback={
        <div style={{ padding: 24, color: '#34264f' }}>
          Your learning universe is ready to explore through the learning cards below.
        </div>
      }
    >
      <ambientLight intensity={1.55} />
      <hemisphereLight args={['#ffffff', '#b8acd8', 1.55]} />
      <directionalLight
        position={[4, 9, 7]}
        intensity={2.6}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-4, 3, 2]} intensity={5} color="#b99aff" />
      <pointLight position={[4, 2, -3]} intensity={4} color="#8be6f3" />

      <Float speed={reducedMotion ? 0 : 0.55} floatIntensity={reducedMotion ? 0 : 0.11}>
        <FloatingIsland
          position={[0, -0.35, 0]}
          color="#8d70e8"
          accent="#9b7bd7"
          scale={1.22}
          destinationId="dashboard"
          label="My Learning Dashboard"
          onSelect={onSelect}
          onHover={onHover}
          kind="village"
        />
      </Float>

      <Float speed={reducedMotion ? 0 : 0.75} floatIntensity={reducedMotion ? 0 : 0.15}>
        <FloatingIsland
          position={[-2.55, 1.25, -1.15]}
          color="#a67cf0"
          accent="#b49ae8"
          scale={0.76}
          destinationId="expressions"
          label="Expression Explorer"
          onSelect={onSelect}
          onHover={onHover}
          kind="expressions"
        />
      </Float>

      <Float speed={reducedMotion ? 0 : 0.68} floatIntensity={reducedMotion ? 0 : 0.14}>
        <FloatingIsland
          position={[2.55, 1.12, -1.25]}
          color="#f18db7"
          accent="#e8a9c8"
          scale={0.78}
          destinationId="practice"
          label="Social Practice Town"
          onSelect={onSelect}
          onHover={onHover}
          kind="town"
        />
      </Float>

      <Float speed={reducedMotion ? 0 : 0.82} floatIntensity={reducedMotion ? 0 : 0.14}>
        <FloatingIsland
          position={[-2.5, -1.35, 0.05]}
          color="#4fc3dc"
          accent="#7bcfdb"
          scale={0.74}
          destinationId="ar"
          label="AR Discovery Lab"
          onSelect={onSelect}
          onHover={onHover}
          kind="ar"
        />
      </Float>

      <Float speed={reducedMotion ? 0 : 0.72} floatIntensity={reducedMotion ? 0 : 0.14}>
        <FloatingIsland
          position={[2.55, -1.25, 0.05]}
          color="#32bfc0"
          accent="#83d8c4"
          scale={0.74}
          destinationId="library"
          label="Learning Library"
          onSelect={onSelect}
          onHover={onHover}
          kind="books"
        />
      </Float>

      {/* Soft clouds and distant floating fragments */}
      {[
        [-4.1, 0.2, -2.5],
        [4.1, -0.3, -2.7],
        [-3.8, -1.7, -1.8],
        [3.9, 1.8, -2.6],
      ].map((position, index) => (
        <Float key={index} speed={reducedMotion ? 0 : 0.45 + index * 0.08} floatIntensity={reducedMotion ? 0 : 0.12}>
          <mesh position={position as [number, number, number]}>
            <icosahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial color={index % 2 ? '#b9d8fa' : '#d5c4ff'} roughness={0.7} />
          </mesh>
        </Float>
      ))}

      <OrbitControls
        enablePan={false}
        enableZoom
        enableDamping={!reducedMotion}
        dampingFactor={0.08}
        minDistance={8.5}
        maxDistance={12}
        minPolarAngle={Math.PI / 3.1}
        maxPolarAngle={Math.PI / 2.15}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.18}
      />
    </Canvas>
  )
}

function readInitialReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const saved = localStorage.getItem('autism-superpower-reduced-motion')
    if (saved === 'true') return true
    if (saved === 'false') return false
  } catch {
    // Ignore storage access errors.
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function App() {
  const [activeModule, setActiveModule] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hoveredIsland, setHoveredIsland] = useState<string | null>(null)
  const [reducedMotion, setReducedMotion] = useState<boolean>(readInitialReducedMotion)

  const selected = destinations.find(
    (destination) => destination.id === activeModule,
  )

  useEffect(() => {
    try {
      localStorage.setItem('autism-superpower-reduced-motion', String(reducedMotion))
    } catch {
      // Ignore storage access errors.
    }
  }, [reducedMotion])

  useEffect(() => {
    if (!activeModule) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setActiveModule(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeModule])

  function exploreWorld() {
    document.getElementById('learning-world')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    })
  }

  function selectModule(id: string) {
    setActiveModule(id)
    setMenuOpen(false)
  }

  return (
    <main className={reducedMotion ? 'app reduced-motion' : 'app'}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="navbar">
        <a
          className="brand"
          href="#home"
          aria-label="Autism Superpower home"
        >
          <span className="brand-mark">
            <Sparkles size={22} />
          </span>

          <span className="brand-name">
            autism<span>superpower</span>
            <small>YOUR WORLD. YOUR PACE.</small>
          </span>
        </a>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? 'nav-links nav-open' : 'nav-links'}>
          <a href="#learning-world" onClick={() => setMenuOpen(false)}>
            Explore
          </a>
          <a href="#modules" onClick={() => setMenuOpen(false)}>
            Learning zones
          </a>
          <a href="#about" onClick={() => setMenuOpen(false)}>
            Our purpose
          </a>

          <button
            className="accessibility-toggle"
            onClick={() => setReducedMotion((current) => !current)}
            aria-pressed={reducedMotion}
          >
            <Sparkles size={16} />
            {reducedMotion ? 'Reduced motion on' : 'Accessibility'}
          </button>
        </nav>

        <a className="nav-cta" href="#modules">
          Start exploring <ArrowRight size={16} />
        </a>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="status-dot" />
            A SPACE MADE FOR EVERY KIND OF MIND
          </div>

          <h1>
            Your mind.
            <br />
            Your <span className="gradient-text">superpower.</span>
          </h1>

          <p className="hero-description">
            Discover a world where learning feels like an adventure.
            Explore expressions, practice everyday situations, and discover
            what works for you â€” one small step at a time.
          </p>

          <div className="hero-actions">
            <button className="primary-button" onClick={exploreWorld}>
              Enter your world <ArrowRight size={18} />
            </button>

            <a className="secondary-button" href="#about">
              <Heart size={17} /> Discover our purpose
            </a>
          </div>

          <div className="hero-note">
            <span className="note-icon">
              <Check size={16} />
            </span>
            No pressure. No perfect answers. Just exploration.
          </div>
        </div>

        <div className="hero-visual hero-visual-universe" id="learning-world">
          <div className="universe-heading">
            <span>YOUR LEARNING</span>
            <strong>UNIVERSE</strong>
            <small>Explore Â· Learn Â· Grow</small>
          </div>
          <div className="scene-label scene-label-top">
            <span className="scene-label-icon">
              <Sparkles size={17} />
            </span>
            <span>
              <strong>A little world of wonder</strong>
              <small>Made for curious minds</small>
            </span>
          </div>

          <div className="scene-canvas">
            <LearningWorld
              onSelect={selectModule}
              onHover={setHoveredIsland}
              reducedMotion={reducedMotion}
            />
          </div>

          {hoveredIsland ? (
            <div className="island-hover-tooltip" role="status">
              Click to open: {hoveredIsland}
            </div>
          ) : (
            <div className="scene-label scene-label-bottom">
              <span className="live-dot" />
              CLICK AN ISLAND TO EXPLORE
              <ArrowDown size={15} />
            </div>
          )}

          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
        </div>
      </section>

      <section className="principles" aria-label="Our learning principles">
        <div>
          <Heart size={19} />
          <span>Learn at your own pace</span>
        </div>
        <div>
          <Sparkles size={19} />
          <span>Explore without pressure</span>
        </div>
        <div>
          <Brain size={19} />
          <span>Every mind is different</span>
        </div>
      </section>

      <section className="modules-section" id="modules">
        <div className="section-heading">
          <div>
            <div className="eyebrow">PICK YOUR ADVENTURE</div>
            <h2>
              Six spaces.{' '}
              <span className="gradient-text">Endless discovery.</span>
            </h2>
            <p>
              Choose whatever interests you today. You can always change
              your mind.
            </p>
          </div>
          <span className="section-count">01 â€” 06</span>
        </div>

        <div className="module-grid">
          {destinations.map((destination) => {
            const Icon = destination.icon

            return (
              <button
                className="module-card"
                key={destination.id}
                onClick={() => selectModule(destination.id)}
                style={
                  { '--module-color': destination.color } as CSSProperties
                }
              >
                <span className="module-top">
                  <span className="module-icon">
                    <Icon size={23} />
                  </span>
                  <span className="module-number">
                    {destination.number}
                  </span>
                </span>

                <span className="module-title">{destination.title}</span>
                <span className="module-description">
                  {destination.description}
                </span>
                <span className="module-link">
                  Explore this world <ArrowRight size={16} />
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="about-symbol">
          <Heart size={28} />
        </div>

        <div>
          <div className="eyebrow">A DIFFERENT WAY TO LEARN</div>
          <h2>There is no single way to be human.</h2>
          <p>
            This is a space for curiosity, self-discovery, and practical
            learning. Expressions are not proof of feelings, and everyone
            communicates differently. Your comfort and choices come first.
          </p>
        </div>
      </section>

      <footer className="footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">
            <Sparkles size={19} />
          </span>
          <span className="brand-name">
            autism<span>superpower</span>
          </span>
        </a>

        <p>Built for exploration. Designed with care.</p>
        <span>Â© 2026 Autism Superpower</span>
      </footer>

      {/* Expression Explorer */}
      {selected?.id === 'expressions' && (
        <div className="expression-overlay">
          <ExpressionExplorer onBack={() => setActiveModule(null)} />
        </div>
      )}

      {/* Learning Library */}
      {selected?.id === 'library' && (
        <div className="library-overlay">
          <LearningLibrary onBack={() => setActiveModule(null)} />
        </div>
      )}

      {/* Social Practice Town */}
      {selected?.id === 'practice' && (
        <div className="town-overlay">
          <SocialPracticeTown onBack={() => setActiveModule(null)} />
        </div>
      )}

      {/* AR Discovery Lab */}
      {selected?.id === 'ar' && (
        <div className="ar-discovery-overlay">
          <ARDiscoveryLab onBack={() => setActiveModule(null)} />
        </div>
      )}

      {/* Learner Dashboard */}
      {selected?.id === 'dashboard' && (
        <LearnerDashboard
          onBack={() => setActiveModule(null)}
          onOpenModule={selectModule}
        />
      )}

      {/* Learner-Governed Pathway Planner */}
      {selected?.id === 'pathways' && (
        <PathwayPlanner onBack={() => setActiveModule(null)} />
      )}

      {/* Floating Superpower AI assistant */}
      <AIAssistantWidget reducedMotion={reducedMotion} />
    </main>
  )
}

export default App

