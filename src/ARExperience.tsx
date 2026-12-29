
import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import {
  XR,
  XRDomOverlay,
  createXRStore,
  useXRHitTest,
} from '@react-three/xr'
import type { Group } from 'three'
import { Matrix4, Quaternion, Vector3 } from 'three'
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Minus,
  Move3D,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react'
import './ARExperience.css'

export type ARShape =
  | 'sphere'
  | 'box'
  | 'torus'
  | 'cone'
  | 'octahedron'
  | 'icosahedron'
  | 'dodecahedron'

type ARExperienceProps = {
  objectName: string
  color: string
  shape: ARShape
  onExit: () => void
}

type PlacedTransform = {
  position: [number, number, number]
  quaternion: [number, number, number, number]
}

type HitStatus = 'searching' | 'detected' | 'matrix-error'

type XRNavigator = Navigator & {
  xr?: {
    isSessionSupported: (
      mode: 'immersive-ar',
    ) => Promise<boolean>
  }
}

function ARObject({
  shape,
  color,
}: {
  shape: ARShape
  color: string
}) {
  const material = {
    color,
    roughness: 0.3,
    metalness: 0.12,
  }

  switch (shape) {
    case 'sphere':
      return (
        <mesh castShadow>
          <sphereGeometry args={[0.62, 40, 40]} />
          <meshStandardMaterial {...material} />
        </mesh>
      )

    case 'box':
      return (
        <mesh castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial {...material} />
        </mesh>
      )

    case 'torus':
      return (
        <mesh castShadow rotation={[Math.PI / 2.8, 0, 0]}>
          <torusGeometry args={[0.48, 0.17, 24, 48]} />
          <meshStandardMaterial {...material} />
        </mesh>
      )

    case 'cone':
      return (
        <mesh castShadow>
          <coneGeometry args={[0.56, 1.05, 40]} />
          <meshStandardMaterial {...material} />
        </mesh>
      )

    case 'octahedron':
      return (
        <mesh castShadow>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial {...material} flatShading />
        </mesh>
      )

    case 'icosahedron':
      return (
        <mesh castShadow>
          <icosahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial
            {...material}
            roughness={0.2}
            metalness={0.25}
            flatShading
          />
        </mesh>
      )

    case 'dodecahedron':
      return (
        <mesh castShadow>
          <dodecahedronGeometry args={[0.66, 0]} />
          <meshStandardMaterial
            {...material}
            roughness={0.25}
            metalness={0.15}
            flatShading
          />
        </mesh>
      )
  }
}

function ARPlacementScene({
  shape,
  color,
  placed,
  scale,
  rotation,
  onHitTransform,
}: {
  shape: ARShape
  color: string
  placed: PlacedTransform | null
  scale: number
  rotation: number
  onHitTransform: (
    transform: PlacedTransform | null,
    status: HitStatus,
  ) => void
}) {
  const reticleRef = useRef<Group>(null)
  const currentHit = useRef(false)
  const previousStatus = useRef<HitStatus | null>(null)

  const hitMatrix = useRef(new Matrix4())
  const hitPosition = useRef(new Vector3())
  const hitQuaternion = useRef(new Quaternion())
  const hitScale = useRef(new Vector3())

  useXRHitTest(
    (results, getWorldMatrix) => {
      if (results.length === 0) {
        currentHit.current = false

        if (previousStatus.current !== 'searching') {
          previousStatus.current = 'searching'
          onHitTransform(null, 'searching')
        }

        return
      }

      // The matrix helper returns false if the transform
      // could not be calculated. Never use an invalid matrix.
      const matrixValid = getWorldMatrix(
        hitMatrix.current,
        results[0],
      )

      if (!matrixValid) {
        currentHit.current = false

        if (previousStatus.current !== 'matrix-error') {
          previousStatus.current = 'matrix-error'
          onHitTransform(null, 'matrix-error')
        }

        return
      }

      hitMatrix.current.decompose(
        hitPosition.current,
        hitQuaternion.current,
        hitScale.current,
      )

      currentHit.current = true

      if (previousStatus.current !== 'detected') {
        previousStatus.current = 'detected'
      }

      // Send the latest position continuously without
      // updating React state on every animation frame.
      onHitTransform(
        {
          position: [
            hitPosition.current.x,
            hitPosition.current.y,
            hitPosition.current.z,
          ],
          quaternion: [
            hitQuaternion.current.x,
            hitQuaternion.current.y,
            hitQuaternion.current.z,
            hitQuaternion.current.w,
          ],
        },
        'detected',
      )
    },
    'viewer',
    ['plane', 'point'],
  )

  useFrame(() => {
    if (!reticleRef.current) return

    reticleRef.current.visible = currentHit.current

    if (currentHit.current) {
      reticleRef.current.position.copy(hitPosition.current)
      reticleRef.current.quaternion.copy(hitQuaternion.current)
    }
  })

  return (
    <>
      <ambientLight intensity={1.6} />

      <directionalLight
        position={[3, 5, 4]}
        intensity={2}
      />

      <directionalLight
        position={[-3, 2, -4]}
        intensity={0.8}
        color="#d9ccff"
      />

      {/* Real-world surface indicator */}
      <group ref={reticleRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.13, 0.19, 48]} />
          <meshBasicMaterial
            color="#8e75ff"
            side={2}
            transparent
            opacity={0.95}
            depthTest={false}
          />
        </mesh>

        <mesh position={[0, 0.005, 0]}>
          <circleGeometry args={[0.045, 32]} />
          <meshBasicMaterial
            color="#ffffff"
            depthTest={false}
          />
        </mesh>
      </group>

      {/* Placed 3D object */}
      {placed && (
        <group
          position={placed.position}
          quaternion={placed.quaternion}
        >
          <group
            position={[0, 0.62 * scale, 0]}
            rotation={[0, rotation, 0]}
            scale={scale}
          >
            <ARObject shape={shape} color={color} />
          </group>
        </group>
      )}
    </>
  )
}

export default function ARExperience({
  objectName,
  color,
  shape,
  onExit,
}: ARExperienceProps) {
  const [store] = useState(() =>
    createXRStore({
      hitTest: true,
      planeDetection: true,
      domOverlay: true,
      anchors: false,
      handTracking: false,
      depthSensing: false,
      offerSession: false,
      emulate: false,
    }),
  )

  const [supportStatus, setSupportStatus] = useState<
    'checking' | 'supported' | 'unsupported'
  >('checking')

  const [isStarting, setIsStarting] = useState(false)
  const [isArActive, setIsArActive] = useState(false)
  const [hasSurface, setHasSurface] = useState(false)
  const [placed, setPlaced] = useState<PlacedTransform | null>(null)
  const [scale, setScale] = useState(1)
  const [rotation, setRotation] = useState(0)

  const [message, setMessage] = useState(
    'Move your phone slowly towards a textured floor or table.',
  )

  const latestTransformRef = useRef<PlacedTransform | null>(null)
  const surfaceFoundRef = useRef(false)
  const lastStatusRef = useRef<HitStatus | null>(null)

  useEffect(() => {
    let cancelled = false

    async function checkSupport() {
      try {
        const xr = (navigator as XRNavigator).xr

        if (!window.isSecureContext || !xr) {
          if (!cancelled) {
            setSupportStatus('unsupported')
          }
          return
        }

        const supported =
          await xr.isSessionSupported('immersive-ar')

        if (!cancelled) {
          setSupportStatus(
            supported ? 'supported' : 'unsupported',
          )
        }
      } catch {
        if (!cancelled) {
          setSupportStatus('unsupported')
        }
      }
    }

    void checkSupport()

    const unsubscribe = store.onSessionEnd(() => {
      setIsStarting(false)
      setIsArActive(false)
      setHasSurface(false)
      setPlaced(null)

      latestTransformRef.current = null
      surfaceFoundRef.current = false
      lastStatusRef.current = null

      setMessage(
        'AR session ended. You can return to the 3D viewer.',
      )
    })

    return () => {
      cancelled = true
      unsubscribe()
      void store.getState().session?.end()
    }
  }, [store])

  const handleHitTransform = useCallback(
    (
      transform: PlacedTransform | null,
      status: HitStatus,
    ) => {
      latestTransformRef.current = transform

      if (status === 'detected' && transform) {
        if (!surfaceFoundRef.current) {
          surfaceFoundRef.current = true
          setHasSurface(true)
          setMessage(
            'Surface found! Tap Place Object when you are ready.',
          )
        }
      } else {
        if (surfaceFoundRef.current) {
          surfaceFoundRef.current = false
          setHasSurface(false)
        }

        if (lastStatusRef.current !== status) {
          if (status === 'matrix-error') {
            setMessage(
              'A surface result was received, but its position could not be calculated. Move your phone slowly and try again.',
            )
          } else if (!placed) {
            setMessage(
              'Searching for a surface. Slowly scan a textured floor or table in good lighting.',
            )
          }
        }
      }

      lastStatusRef.current = status
    },
    [placed],
  )

  async function enterAR() {
    if (isStarting || supportStatus !== 'supported') return

    if (!window.isSecureContext) {
      setMessage(
        'AR needs a secure HTTPS connection or localhost.',
      )
      return
    }

    setIsStarting(true)
    setMessage('Starting your AR experience...')

    try {
      const session = await store.enterAR()

      if (!session) {
        setMessage(
          'The browser could not start AR. Check device support and Google Play Services for AR.',
        )
        setIsStarting(false)
        return
      }

      setIsArActive(true)
      setIsStarting(false)
      setHasSurface(false)
      setPlaced(null)

      latestTransformRef.current = null
      surfaceFoundRef.current = false
      lastStatusRef.current = null

      setMessage(
        'Camera active. Slowly scan a textured floor or table.',
      )
    } catch (error) {
      console.error('Unable to start AR:', error)

      setMessage(
        'Could not start AR. Check camera permission, HTTPS and browser support.',
      )

      setIsStarting(false)
      setIsArActive(false)
    }
  }

  function placeObject() {
    const latestTransform = latestTransformRef.current

    if (!latestTransform) {
      setMessage(
        'No surface detected yet. Slowly move your phone around.',
      )
      return
    }

    setPlaced({
      position: [...latestTransform.position],
      quaternion: [...latestTransform.quaternion],
    })

    setMessage(
      'Object placed! Resize, rotate or move it whenever you like.',
    )
  }

  function moveObject() {
    setPlaced(null)
    setMessage(
      'Move your phone to choose a new placement position.',
    )
  }

  function removeObject() {
    setPlaced(null)
    setScale(1)
    setRotation(0)
    setMessage(
      'Object removed. Find a surface to place it again.',
    )
  }

  function exitAR() {
    void store.getState().session?.end()
  }

  return (
    <div className="ar-experience">
      <div className="ar-experience-canvas">
        <Canvas
          camera={{
            position: [0, 0, 0],
            near: 0.01,
            far: 100,
          }}
          dpr={[1, 1.5]}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
          }}
        >
          <XR store={store}>
            <ARPlacementScene
              shape={shape}
              color={color}
              placed={placed}
              scale={scale}
              rotation={rotation}
              onHitTransform={handleHitTransform}
            />

            <XRDomOverlay
              className="ar-xr-overlay"
              style={{
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
              }}
            >
              <div className="ar-xr-controls">
                <div className="ar-xr-topbar">
                  <div>
                    <strong>{objectName}</strong>
                    <small>Real-world AR exploration</small>
                  </div>

                  <button
                    className="ar-xr-exit"
                    onClick={exitAR}
                    type="button"
                  >
                    <ArrowLeft size={17} />
                    Exit
                  </button>
                </div>

                <div className="ar-xr-bottom">
                  <div className="ar-xr-instruction">
                    {hasSurface ? (
                      <CheckCircle2 size={17} />
                    ) : (
                      <Camera size={17} />
                    )}

                    <span>{message}</span>
                  </div>

                  {!placed ? (
                    <button
                      className="ar-xr-primary"
                      onClick={placeObject}
                      disabled={!hasSurface}
                      type="button"
                    >
                      <CheckCircle2 size={18} />
                      Place Object
                    </button>
                  ) : (
                    <div className="ar-xr-tools">
                      <button
                        onClick={() =>
                          setScale((value) =>
                            Math.max(
                              0.4,
                              Number((value - 0.15).toFixed(2)),
                            ),
                          )
                        }
                        type="button"
                        aria-label="Make object smaller"
                      >
                        <Minus size={18} />
                      </button>

                      <button
                        onClick={() =>
                          setScale((value) =>
                            Math.min(
                              2.5,
                              Number((value + 0.15).toFixed(2)),
                            ),
                          )
                        }
                        type="button"
                        aria-label="Make object bigger"
                      >
                        <Plus size={18} />
                      </button>

                      <button
                        onClick={() =>
                          setRotation((value) => value + Math.PI / 6)
                        }
                        type="button"
                        aria-label="Rotate object"
                      >
                        <RotateCw size={18} />
                      </button>

                      <button
                        onClick={moveObject}
                        type="button"
                        aria-label="Move object"
                      >
                        <Move3D size={18} />
                      </button>

                      <button
                        onClick={removeObject}
                        type="button"
                        aria-label="Remove object"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </XRDomOverlay>
          </XR>
        </Canvas>
      </div>

      {!isArActive && (
        <div className="ar-experience-launch">
          <div className="ar-launch-card">
            <span className="ar-launch-icon">
              <Camera size={25} />
            </span>

            <span className="ar-launch-eyebrow">
              REAL AUGMENTED REALITY
            </span>

            <h2>Bring {objectName} into your world.</h2>

            <p>
              Point your phone towards a floor or table.
              Find a surface and place your selected 3D object.
            </p>

            {supportStatus === 'checking' && (
              <div className="ar-support-message">
                Checking AR support on this device...
              </div>
            )}

            {supportStatus === 'unsupported' && (
              <div className="ar-support-error">
                <AlertCircle size={18} />
                <span>
                  This browser cannot currently start WebXR AR.
                  Use Android Chrome over HTTPS and check Google
                  Play Services for AR.
                </span>
              </div>
            )}

            {message && (
              <div className="ar-launch-status" role="status">
                {message}
              </div>
            )}

            <button
              className="ar-launch-button"
              onClick={enterAR}
              disabled={
                supportStatus !== 'supported' || isStarting
              }
              type="button"
            >
              <Camera size={19} />
              {isStarting ? 'Starting AR...' : 'Start AR Experience'}
            </button>

            <button
              className="ar-launch-back"
              onClick={onExit}
              type="button"
            >
              <ArrowLeft size={16} />
              Return to 3D Explorer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
