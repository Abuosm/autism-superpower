
import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { Float, OrbitControls, Text } from '@react-three/drei'
import {
  ArrowLeft,
  Camera,
  CircleHelp,
  Ear,
  Eye,
  Hand,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import ARExperience from './ARExperience'
import './ARDiscoveryLab.css'

type Discovery = {
  id: string
  name: string
  category: string
  color: string
  description: string
  fact: string
  shape:
    | 'sphere'
    | 'box'
    | 'torus'
    | 'cone'
    | 'octahedron'
    | 'icosahedron'
    | 'dodecahedron'
}

const discoveries: Discovery[] = [
  {
    id: 'earth',
    name: 'Planet Earth',
    category: 'Space',
    color: '#4e9bff',
    description:
      'Earth is our home planet. It has land, oceans, and an atmosphere.',
    fact: 'About 71% of Earth’s surface is covered by water.',
    shape: 'sphere',
  },
  {
    id: 'sun',
    name: 'The Sun',
    category: 'Space',
    color: '#ffc45c',
    description:
      'The Sun is a star that provides light and heat to our planet.',
    fact: 'Light from the Sun takes about 8 minutes to reach Earth.',
    shape: 'sphere',
  },
  {
    id: 'crystal',
    name: 'Crystal Octahedron',
    category: 'Shapes',
    color: '#b99aff',
    description:
      'An octahedron is a 3D shape with eight triangular faces.',
    fact:
      'Diamonds and fluorite naturally crystallize into octahedrons.',
    shape: 'octahedron',
  },
  {
    id: 'cube',
    name: 'Learning Cube',
    category: 'Shapes',
    color: '#65d6b0',
    description: 'A cube has six equal square faces.',
    fact: 'A cube has 6 faces, 12 edges, and 8 vertices.',
    shape: 'box',
  },
  {
    id: 'ring',
    name: 'Orbit Ring',
    category: 'Space',
    color: '#ff9fc8',
    description:
      'A torus is a ring-shaped 3D object, similar to a doughnut.',
    fact:
      'The path a planet follows around a star is called an orbit.',
    shape: 'torus',
  },
  {
    id: 'cone',
    name: 'Everyday Cone',
    category: 'Objects',
    color: '#ff987a',
    description:
      'A cone has a circular base and a pointed top.',
    fact:
      'Traffic cones use a bright shape to help people notice them.',
    shape: 'cone',
  },
  {
    id: 'gem',
    name: 'Curiosity Icosahedron',
    category: 'Shapes',
    color: '#d68aff',
    description:
      'An icosahedron is a geometric wonder with 20 equilateral triangular faces.',
    fact:
      'Viruses and geodesic domes can have icosahedral symmetry.',
    shape: 'icosahedron',
  },
  {
    id: 'prism',
    name: 'Golden Dodecahedron',
    category: 'Shapes',
    color: '#f6be56',
    description:
      'A dodecahedron has 12 regular pentagon faces and 20 vertices.',
    fact:
      'The dodecahedron is one of the five regular Platonic solids.',
    shape: 'dodecahedron',
  },
]

const objectPositions: [number, number, number][] = [
  [-2.4, 1.15, 0],
  [-0.8, 1.15, -0.15],
  [0.8, 1.15, -0.15],
  [2.4, 1.15, 0],
  [-2.4, -1.15, -0.1],
  [-0.8, -1.15, 0.1],
  [0.8, -1.15, 0.1],
  [2.4, -1.15, -0.1],
]

function DiscoveryObject({
  item,
  position,
  selected,
  focused,
  onSelect,
  reducedMotion,
}: {
  item: Discovery
  position: [number, number, number]
  selected: boolean
  focused: boolean
  onSelect: () => void
  reducedMotion: boolean
}) {
  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    onSelect()
  }

  const materialProps = {
    color: item.color,
    roughness: 0.3,
    metalness: 0.12,
  }

  const objectScale = focused ? 1.45 : selected ? 1.12 : 1.04

  return (
    <group position={position}>
      <Float
        speed={reducedMotion ? 0 : 0.8}
        rotationIntensity={reducedMotion ? 0 : 0.12}
        floatIntensity={reducedMotion ? 0 : 0.12}
      >
        <group scale={objectScale}>
          {item.shape === 'sphere' && (
            <mesh onClick={handleClick} castShadow>
              <sphereGeometry args={[0.62, 48, 48]} />
              <meshStandardMaterial {...materialProps} />
            </mesh>
          )}

          {item.shape === 'box' && (
            <mesh onClick={handleClick} castShadow>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial {...materialProps} />
            </mesh>
          )}

          {item.shape === 'torus' && (
            <mesh
              onClick={handleClick}
              castShadow
              rotation={[Math.PI / 2.8, 0, 0]}
            >
              <torusGeometry args={[0.48, 0.17, 24, 64]} />
              <meshStandardMaterial {...materialProps} />
            </mesh>
          )}

          {item.shape === 'cone' && (
            <mesh onClick={handleClick} castShadow>
              <coneGeometry args={[0.56, 1.05, 48]} />
              <meshStandardMaterial {...materialProps} />
            </mesh>
          )}

          {item.shape === 'octahedron' && (
            <mesh onClick={handleClick} castShadow>
              <octahedronGeometry args={[0.72, 0]} />
              <meshStandardMaterial
                {...materialProps}
                flatShading
              />
            </mesh>
          )}

          {item.shape === 'icosahedron' && (
            <mesh onClick={handleClick} castShadow>
              <icosahedronGeometry args={[0.7, 0]} />
              <meshStandardMaterial
                {...materialProps}
                roughness={0.2}
                metalness={0.25}
                flatShading
              />
            </mesh>
          )}

          {item.shape === 'dodecahedron' && (
            <mesh onClick={handleClick} castShadow>
              <dodecahedronGeometry args={[0.66, 0]} />
              <meshStandardMaterial
                {...materialProps}
                roughness={0.25}
                metalness={0.15}
                flatShading
              />
            </mesh>
          )}
        </group>
      </Float>

      {selected && (
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, 0, -0.08]}
        >
          <torusGeometry args={[focused ? 1.05 : 0.88, 0.025, 12, 64]} />
          <meshBasicMaterial
            color={item.color}
            transparent
            opacity={0.65}
          />
        </mesh>
      )}

      <Text
        position={[
          0,
          focused ? -1.45 : position[1] > 0 ? -0.94 : -0.96,
          0,
        ]}
        fontSize={focused ? 0.24 : 0.135}
        color="#35294f"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
        maxWidth={focused ? 4.2 : 1.42}
        lineHeight={1.15}
        outlineWidth={0.008}
        outlineColor="#ffffff"
      >
        {item.name}
      </Text>
    </group>
  )
}

function DiscoveryScene({
  items,
  selectedId,
  onSelect,
  reducedMotion,
  zoomLevel,
  focusMode,
}: {
  items: Discovery[]
  selectedId: string
  onSelect: (id: string) => void
  reducedMotion: boolean
  zoomLevel: number
  focusMode: boolean
}) {
  const sceneItems = focusMode
    ? items.filter((item) => item.id === selectedId)
    : items

  return (
    <>
      <ambientLight intensity={1.7} />
      <directionalLight position={[3, 5, 5]} intensity={2.2} />
      <directionalLight
        position={[-4, -2, 3]}
        intensity={0.6}
        color="#d9ccff"
      />

      <group scale={[zoomLevel, zoomLevel, zoomLevel]}>
        {sceneItems.map((item) => {
          const originalIndex = discoveries.findIndex(
            (discovery) => discovery.id === item.id,
          )

          const position: [number, number, number] = focusMode
            ? [0, 0, 0]
            : objectPositions[originalIndex] ?? [0, 0, 0]

          return (
            <DiscoveryObject
              key={item.id}
              item={item}
              position={position}
              selected={selectedId === item.id}
              focused={focusMode}
              onSelect={() => onSelect(item.id)}
              reducedMotion={reducedMotion}
            />
          )
        })}
      </group>

      <OrbitControls
        makeDefault
        enableRotate
        enablePan={!focusMode}
        enableZoom
        minDistance={3}
        maxDistance={16}
        enableDamping={!reducedMotion}
        dampingFactor={0.08}
        rotateSpeed={0.7}
        zoomSpeed={0.8}
      />
    </>
  )
}

export default function ARDiscoveryLab({
  onBack,
}: {
  onBack: () => void
}) {
  const [selectedId, setSelectedId] = useState('earth')
  const [category, setCategory] = useState('All')
  const [showFact, setShowFact] = useState(true)
  const [focusMode, setFocusMode] = useState(false)
  const [showAR, setShowAR] = useState(false)

  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const [audioEnabled, setAudioEnabled] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [viewResetKey, setViewResetKey] = useState(0)

  const selected =
    discoveries.find((item) => item.id === selectedId) ?? discoveries[0]

  const categories = [
    'All',
    ...new Set(discoveries.map((item) => item.category)),
  ]

  const visibleItems =
    category === 'All'
      ? discoveries
      : discoveries.filter((item) => item.category === category)

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory)

    const nextItems =
      nextCategory === 'All'
        ? discoveries
        : discoveries.filter((item) => item.category === nextCategory)

    if (!nextItems.some((item) => item.id === selectedId)) {
      setSelectedId(nextItems[0].id)
    }

    setStatusMessage('')
  }

  async function playSoftChime() {
    if (!audioEnabled || typeof window === 'undefined') return

    try {
      const AudioContextConstructor =
        window.AudioContext ??
        (
          window as Window & {
            webkitAudioContext?: typeof AudioContext
          }
        ).webkitAudioContext

      if (!AudioContextConstructor) return

      const audioContext = new AudioContextConstructor()
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(
        523.25,
        audioContext.currentTime,
      )
      oscillator.frequency.exponentialRampToValueAtTime(
        783.99,
        audioContext.currentTime + 0.15,
      )

      gain.gain.setValueAtTime(0.035, audioContext.currentTime)
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioContext.currentTime + 0.35,
      )

      oscillator.connect(gain)
      gain.connect(audioContext.destination)

      oscillator.start()
      oscillator.stop(audioContext.currentTime + 0.35)

      oscillator.onended = () => {
        void audioContext.close()
      }
    } catch {
      // Sound is optional.
    }
  }

  function selectDiscovery(id: string) {
    setSelectedId(id)
    setStatusMessage('')
    void playSoftChime()
  }

  function handleZoomIn() {
    setZoomLevel((previous) =>
      Math.min(1.8, Number((previous + 0.15).toFixed(2))),
    )
  }

  function handleZoomOut() {
    setZoomLevel((previous) =>
      Math.max(0.65, Number((previous - 0.15).toFixed(2))),
    )
  }

  function toggleFocusMode() {
    setFocusMode((previous) => !previous)
    setZoomLevel(1)
  }

  function readDescription() {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      setStatusMessage(
        'Voice explanations are not available in this browser.',
      )
      return
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }

    const description = [
      selected.name,
      selected.description,
      showFact ? selected.fact : '',
    ]
      .filter(Boolean)
      .join('. ')

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(description)

    utterance.rate = 0.85
    utterance.pitch = 1

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)

    window.speechSynthesis.speak(utterance)
  }

  function toggleAudio() {
    setAudioEnabled((previous) => !previous)
  }

  function resetView() {
    setSelectedId('earth')
    setCategory('All')
    setShowFact(true)
    setFocusMode(false)
    setZoomLevel(1)
    setViewResetKey((value) => value + 1)
    setStatusMessage('')
    setIsSpeaking(false)

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }

  // Launch the actual camera-based AR experience.
  // The selected object's properties are passed directly to it.
  if (showAR) {
    return (
      <ARExperience
        objectName={selected.name}
        color={selected.color}
        shape={selected.shape}
        onExit={() => setShowAR(false)}
      />
    )
  }

  return (
    <div className="ar-lab">
      <header className="ar-lab-header">
        <button
          className="ar-icon-button"
          onClick={onBack}
          aria-label="Go back"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="ar-lab-brand">
          <span className="ar-brand-icon">
            <Sparkles size={20} />
          </span>

          <div>
            <h1>AR Discovery Lab</h1>
            <p>Explore at your own pace</p>
          </div>
        </div>

        <span className="ar-mode-label">3D Explorer</span>
      </header>

      <main className="ar-lab-content">
        <section className="ar-welcome">
          <div>
            <span className="ar-eyebrow">
              YOUR DISCOVERY SPACE
            </span>

            <h2>A world you can explore.</h2>

            <p>
              Choose an object, bring it into focus, and explore it
              from different angles. There is no timer and no pressure.
            </p>
          </div>

          <div className="ar-welcome-art" aria-hidden="true">
            <span>✦</span>
            <span>◉</span>
            <span>✧</span>
          </div>
        </section>

        <section className="ar-lab-layout">
          <div className="ar-viewer-column">
            <div className="ar-viewer-toolbar">
              <div className="ar-viewer-status">
                <span className="ar-live-dot" />
                <span>
                  {focusMode
                    ? 'Focused object view'
                    : 'Interactive 3D space'}
                </span>
              </div>

              <div className="ar-toolbar-controls">
                <button
                  className={`ar-small-button ${
                    focusMode ? 'active' : ''
                  }`}
                  onClick={toggleFocusMode}
                  aria-pressed={focusMode}
                  title={
                    focusMode
                      ? 'Show all objects'
                      : 'Focus on selected object'
                  }
                >
                  {focusMode ? (
                    <Minimize2 size={15} />
                  ) : (
                    <Maximize2 size={15} />
                  )}
                  <span>{focusMode ? 'Show All' : 'Focus'}</span>
                </button>

                <button
                  className="ar-small-button"
                  onClick={handleZoomIn}
                  title="Zoom in"
                  aria-label="Zoom in"
                >
                  <ZoomIn size={15} />
                  <span>Zoom In</span>
                </button>

                <button
                  className="ar-small-button"
                  onClick={handleZoomOut}
                  title="Zoom out"
                  aria-label="Zoom out"
                >
                  <ZoomOut size={15} />
                  <span>Zoom Out</span>
                </button>

                <button
                  className="ar-small-button"
                  onClick={resetView}
                  title="Reset view"
                  aria-label="Reset view"
                >
                  <RotateCcw size={15} />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div
              className={`ar-canvas-wrap ${
                focusMode ? 'focus-active' : ''
              }`}
            >
              <Canvas
                key={viewResetKey}
                camera={{
                  position: [0, 0.15, 9.2],
                  fov: 42,
                }}
                dpr={[1, 1.5]}
                gl={{
                  antialias: true,
                  alpha: true,
                }}
              >
                <color
                  attach="background"
                  args={['#f4f0ff']}
                />

                <DiscoveryScene
                  items={visibleItems}
                  selectedId={selectedId}
                  onSelect={selectDiscovery}
                  reducedMotion={reducedMotion}
                  zoomLevel={zoomLevel}
                  focusMode={focusMode}
                />
              </Canvas>

              <div className="ar-canvas-hint">
                <Hand size={15} />
                <span>
                  {focusMode
                    ? 'Focus mode · Drag to rotate · Scroll to zoom'
                    : 'Drag to rotate · Scroll to zoom · Select an object'}
                </span>
              </div>
            </div>

            <div className="ar-viewer-actions">
              <button
                className="ar-primary-button"
                onClick={() => setShowAR(true)}
                type="button"
              >
                <Camera size={18} />
                Enter Real AR
              </button>

              <p>
                Bring {selected.name} into your real surroundings
                using your phone camera.
              </p>
            </div>

            {statusMessage && (
              <div className="ar-message" role="status">
                <Info size={18} />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>

          <aside className="ar-detail-panel">
            <div className="ar-panel-heading">
              <div>
                <span className="ar-eyebrow">
                  DISCOVERY GUIDE
                </span>
                <h3>Choose what to explore</h3>
              </div>

              <Eye size={21} />
            </div>

            <div
              className="ar-category-list"
              aria-label="Filter objects"
            >
              {categories.map((item) => (
                <button
                  key={item}
                  className={`ar-category-chip ${
                    category === item ? 'active' : ''
                  }`}
                  onClick={() => handleCategoryChange(item)}
                  aria-pressed={category === item}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="ar-object-list">
              {visibleItems.map((item) => (
                <button
                  key={item.id}
                  className={`ar-object-item ${
                    selectedId === item.id ? 'selected' : ''
                  }`}
                  onClick={() => selectDiscovery(item.id)}
                  aria-pressed={selectedId === item.id}
                >
                  <span
                    className="ar-object-swatch"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="ar-object-labels">
                    <strong>{item.name}</strong>
                    <small>{item.category}</small>
                  </span>
                </button>
              ))}
            </div>

            <div className="ar-detail-divider" />

            <div className="ar-selected-detail">
              <div className="ar-selected-title">
                <span
                  className="ar-selected-dot"
                  style={{ backgroundColor: selected.color }}
                />

                <div>
                  <span className="ar-eyebrow">
                    NOW EXPLORING
                  </span>
                  <h3>{selected.name}</h3>
                </div>
              </div>

              <p>{selected.description}</p>

              <button
                className="ar-fact-toggle"
                onClick={() => setShowFact((value) => !value)}
                aria-expanded={showFact}
              >
                <CircleHelp size={17} />
                {showFact ? 'Hide fun fact' : 'Show fun fact'}
              </button>

              {showFact && (
                <div className="ar-fact-card">
                  <Sparkles size={17} />
                  <p>{selected.fact}</p>
                </div>
              )}

              <button
                className="ar-speech-button"
                onClick={readDescription}
                aria-pressed={isSpeaking}
              >
                <Volume2 size={17} />
                {isSpeaking ? 'Stop reading' : 'Read this aloud'}
              </button>
            </div>
          </aside>
        </section>

        <section className="ar-accessibility-panel">
          <div className="ar-accessibility-intro">
            <span className="ar-accessibility-icon">
              <Ear size={21} />
            </span>

            <div>
              <h3>Make this space comfortable</h3>
              <p>
                Adjust the experience to suit your preferences.
              </p>
            </div>
          </div>

          <div className="ar-preference-controls">
            <button
              className={`ar-preference-button ${
                reducedMotion ? 'enabled' : ''
              }`}
              onClick={() =>
                setReducedMotion((value) => !value)
              }
              aria-pressed={reducedMotion}
            >
              <RotateCcw size={17} />

              <span>
                <strong>Reduce motion</strong>
                <small>
                  {reducedMotion ? 'Enabled' : 'Disabled'}
                </small>
              </span>
            </button>

            <button
              className={`ar-preference-button ${
                audioEnabled ? 'enabled' : ''
              }`}
              onClick={toggleAudio}
              aria-pressed={audioEnabled}
            >
              {audioEnabled ? (
                <Volume2 size={17} />
              ) : (
                <VolumeX size={17} />
              )}

              <span>
                <strong>Sound effects</strong>
                <small>
                  {audioEnabled ? 'Sound enabled' : 'Sound off'}
                </small>
              </span>
            </button>
          </div>
        </section>

        <footer className="ar-lab-footer">
          <div>
            <Sparkles size={17} />
            <span>
              Explore freely. Take your time. Nothing is saved.
            </span>
          </div>
        </footer>
      </main>
    </div>
  )
}
