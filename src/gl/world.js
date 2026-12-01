import * as THREE from 'three'
import { buildDog } from './dog.js'

const PALETTE = {
  bg: 0x0c120f,
  ground: 0x16211b,
  path: 0xc08b57,
  houses: [0xc08b57, 0x2c8a78, 0xe8dcc7, 0x8a6a4f, 0x9fb3a4],
  foliage: [0x2c8a78, 0x376b52, 0x4f8f6a],
  trunk: 0x6b5137,
}

/* ---------- geometry helpers ---------- */

/** A flat ribbon that follows a curve — the walking path. */
function ribbonGeometry(curve, width = 3.4, segments = 260) {
  const pts = curve.getSpacedPoints(segments)
  const positions = []
  const uvs = []
  const indices = []
  const up = new THREE.Vector3(0, 1, 0)

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const next = pts[Math.min(i + 1, pts.length - 1)]
    const prev = pts[Math.max(i - 1, 0)]
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize()
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize().multiplyScalar(width / 2)
    positions.push(p.x - side.x, 0.02, p.z - side.z)
    positions.push(p.x + side.x, 0.02, p.z + side.z)
    uvs.push(0, i / segments, 1, i / segments)
    if (i < pts.length - 1) {
      const a = i * 2
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

/** Paw print drawn to a canvas texture. */
function pawTexture() {
  const s = 128
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, s, s)
  ctx.fillStyle = '#f4efe6'
  // main pad
  ctx.beginPath()
  ctx.ellipse(s / 2, s * 0.62, s * 0.16, s * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
  // toes
  const toes = [
    [-0.26, -0.06, 0.075],
    [-0.09, -0.18, 0.08],
    [0.09, -0.18, 0.08],
    [0.26, -0.06, 0.075],
  ]
  for (const [dx, dy, r] of toes) {
    ctx.beginPath()
    ctx.ellipse(s / 2 + dx * s, s / 2 + dy * s, r * s, r * s * 1.15, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createWorld(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const dprCap = window.innerWidth < 700 ? 1.4 : 1.8
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap))
  renderer.setSize(window.innerWidth, window.innerHeight, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.shadowMap.enabled = !reduced && window.innerWidth > 700
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(PALETTE.bg)
  scene.fog = new THREE.Fog(PALETTE.bg, 28, 100)

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 220)
  camera.position.set(0, 5, 14)

  /* ---------- path ---------- */
  const path = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 10),
      new THREE.Vector3(2.4, 0, -2),
      new THREE.Vector3(-3.2, 0, -16),
      new THREE.Vector3(1.6, 0, -30),
      new THREE.Vector3(5.4, 0, -44),
      new THREE.Vector3(-1.2, 0, -58),
      new THREE.Vector3(-4.6, 0, -72),
      new THREE.Vector3(0.6, 0, -86),
    ],
    false,
    'catmullrom',
    0.4
  )

  /* ---------- ground ---------- */
  const groundGeo = new THREE.PlaneGeometry(240, 240, 90, 90)
  const pos = groundGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const d = Math.hypot(x, y)
    const falloff = Math.min(1, Math.max(0, (d - 8) / 40))
    const n = Math.sin(x * 0.18) * Math.cos(y * 0.21) * 0.5 + Math.sin(x * 0.07 + y * 0.05) * 0.8
    pos.setZ(i, n * falloff * 0.9)
  }
  groundGeo.computeVertexNormals()

  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.MeshStandardMaterial({ color: PALETTE.ground, roughness: 0.96, metalness: 0.02, flatShading: true })
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  /* ---------- path ribbon ---------- */
  const pathMesh = new THREE.Mesh(
    ribbonGeometry(path, 3.6),
    new THREE.MeshStandardMaterial({ color: PALETTE.path, roughness: 0.88, metalness: 0.0 })
  )
  pathMesh.receiveShadow = true
  scene.add(pathMesh)

  /* ---------- paw prints ---------- */
  const pawTex = pawTexture()
  const pawGeo = new THREE.PlaneGeometry(0.52, 0.52)
  const pawMat = new THREE.MeshBasicMaterial({
    map: pawTex,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    color: 0xf4efe6,
  })
  const pawCount = 120
  const paws = new THREE.InstancedMesh(pawGeo, pawMat, pawCount)
  paws.instanceMatrix.setUsage(THREE.StaticDrawUsage)
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const eul = new THREE.Euler()
  for (let i = 0; i < pawCount; i++) {
    const t = i / pawCount
    const p = path.getPointAt(t)
    const tangent = path.getTangentAt(t)
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
    const offset = (i % 2 === 0 ? 1 : -1) * 0.55
    p.addScaledVector(side, offset)
    eul.set(-Math.PI / 2, Math.atan2(tangent.x, tangent.z) + (i % 2 === 0 ? 0.12 : -0.12), 0)
    q.setFromEuler(eul)
    m4.compose(new THREE.Vector3(p.x, 0.035, p.z), q, new THREE.Vector3(1, 1, 1))
    paws.setMatrixAt(i, m4)
  }
  paws.instanceMatrix.needsUpdate = true
  scene.add(paws)

  /* ---------- houses ---------- */
  const houseGroup = new THREE.Group()
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd9a8,
    emissive: 0xffb765,
    emissiveIntensity: 1.6,
    roughness: 0.4,
  })

  function makeHouse(color, scale = 1) {
    const g = new THREE.Group()
    const w = 3.4 * scale
    const h = 2.9 * scale
    const d = 3.4 * scale

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true })
    )
    body.position.y = h / 2
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(w * 0.82, h * 0.62, 4),
      new THREE.MeshStandardMaterial({ color: 0x3a2b21, roughness: 0.9, flatShading: true })
    )
    roof.position.y = h + h * 0.3
    roof.rotation.y = Math.PI / 4
    roof.castShadow = true
    g.add(roof)

    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.24, h * 0.26), windowMat)
    win.position.set(w * 0.22, h * 0.55, d / 2 + 0.01)
    g.add(win)

    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.2, h * 0.42),
      new THREE.MeshStandardMaterial({ color: 0x241a13, roughness: 0.9 })
    )
    door.position.set(-w * 0.22, h * 0.21, d / 2 + 0.01)
    g.add(door)

    return g
  }

  const houseCount = 14
  for (let i = 0; i < houseCount; i++) {
    const t = 0.06 + (i / houseCount) * 0.9
    const p = path.getPointAt(t)
    const tangent = path.getTangentAt(t)
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
    const dir = i % 2 === 0 ? 1 : -1
    const dist = 7 + Math.random() * 6
    const color = PALETTE.houses[i % PALETTE.houses.length]
    const h = makeHouse(color, 0.85 + Math.random() * 0.5)
    h.position.set(p.x + side.x * dist * dir, 0, p.z + side.z * dist * dir)
    h.rotation.y = Math.atan2(-side.x * dir, -side.z * dir) + (Math.random() - 0.5) * 0.3
    houseGroup.add(h)
  }
  scene.add(houseGroup)

  /* ---------- trees ---------- */
  const treeGroup = new THREE.Group()
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 2.1, 6)
  const trunkMat = new THREE.MeshStandardMaterial({ color: PALETTE.trunk, roughness: 0.95, flatShading: true })
  const leafGeos = [
    new THREE.ConeGeometry(1.15, 2.4, 6),
    new THREE.IcosahedronGeometry(1.05, 0),
  ]

  for (let i = 0; i < 30; i++) {
    const t = Math.random()
    const p = path.getPointAt(t)
    const tangent = path.getTangentAt(t)
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
    const dir = Math.random() > 0.5 ? 1 : -1
    const dist = 4.2 + Math.random() * 9
    const g = new THREE.Group()
    const trunk = new THREE.Mesh(trunkGeo, trunkMat)
    trunk.position.y = 1.05
    trunk.castShadow = true
    g.add(trunk)
    const leafMat = new THREE.MeshStandardMaterial({
      color: PALETTE.foliage[i % PALETTE.foliage.length],
      roughness: 0.9,
      flatShading: true,
    })
    const leaf = new THREE.Mesh(leafGeos[i % 2], leafMat)
    leaf.position.y = 2.9
    leaf.castShadow = true
    g.add(leaf)
    const s = 0.75 + Math.random() * 0.7
    g.scale.setScalar(s)
    g.position.set(p.x + side.x * dist * dir, 0, p.z + side.z * dist * dir)
    g.rotation.y = Math.random() * Math.PI * 2
    treeGroup.add(g)
  }
  scene.add(treeGroup)

  /* ---------- lamps (emissive only, cheap) ---------- */
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffe0b0,
    emissive: 0xffb765,
    emissiveIntensity: 2.4,
  })
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9 })
  for (let i = 0; i < 7; i++) {
    const t = 0.1 + (i / 7) * 0.8
    const p = path.getPointAt(t)
    const tangent = path.getTangentAt(t)
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
    const dir = i % 2 === 0 ? 1 : -1
    const g = new THREE.Group()
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 6), postMat)
    post.position.y = 1.3
    g.add(post)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), lampMat)
    bulb.position.y = 2.66
    g.add(bulb)
    g.position.set(p.x + side.x * 2.5 * dir, 0, p.z + side.z * 2.5 * dir)
    scene.add(g)
  }

  /* ---------- dog ---------- */
  const dog = buildDog()
  dog.root.position.copy(path.getPointAt(0))
  scene.add(dog.root)

  // soft blob shadow: the mascot must sit on the ground, not float above it
  const blobShadow = (() => {
    const s = 128
    const c = document.createElement('canvas')
    c.width = c.height = s
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    g.addColorStop(0, 'rgba(0,0,0,0.62)')
    g.addColorStop(0.5, 'rgba(0,0,0,0.28)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.035
    scene.add(mesh)
    return mesh
  })()

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xf4efe6, 0x2a3a30, 0.95)
  scene.add(hemi)

  const key = new THREE.DirectionalLight(0xfff1dd, 3.2)
  key.position.set(16, 22, 10)
  key.castShadow = renderer.shadowMap.enabled
  if (key.castShadow) {
    key.shadow.mapSize.set(2048, 2048)
    const d = 55
    key.shadow.camera.left = -d
    key.shadow.camera.right = d
    key.shadow.camera.top = d
    key.shadow.camera.bottom = -d
    key.shadow.camera.near = 1
    key.shadow.camera.far = 140
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.03
  }
  scene.add(key)

  // warm pool of light that travels with the dog — this is what makes it read
  const spot = new THREE.SpotLight(0xffe9c9, 110, 34, 0.7, 0.9, 1.2)
  spot.position.set(0, 9, 4)
  spot.castShadow = false
  scene.add(spot)
  const spotTarget = new THREE.Object3D()
  scene.add(spotTarget)
  spot.target = spotTarget

  const rim = new THREE.PointLight(0xf26e21, 42, 26, 2)
  rim.position.set(0, 2.4, 0)
  scene.add(rim)

  // cool-teal kicker from behind separates the dog from the dark ground
  const backLight = new THREE.PointLight(0x7fe3c8, 34, 22, 2)
  backLight.position.set(0, 2.6, 0)
  scene.add(backLight)

  /* ---------- camera rig ---------- */
  const camTarget = new THREE.Vector3()
  const camBase = new THREE.Vector3()
  const tmpDir = new THREE.Vector3()
  const mouse = { x: 0, y: 0 }
  const smoothMouse = { x: 0, y: 0 }
  let progress = 0
  let smoothProgress = 0

  function applyProgress(p) {
    const t = THREE.MathUtils.clamp(p, 0, 1)
    const dogPos = path.getPointAt(t)
    const tangent = path.getTangentAt(Math.min(t + 0.001, 1)).normalize()

    dog.root.position.lerp(new THREE.Vector3(dogPos.x, 0, dogPos.z), 1)
    dog.root.rotation.y = Math.atan2(tangent.x, tangent.z)

    // camera behind and above, slightly offset to the side for a cinematic feel
    tmpDir.copy(tangent).multiplyScalar(-1)
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize()
    // deterministic framing: put the camera straight ahead of the dog, look at
    // it, then truck sideways in CAMERA space. Using local X avoids the sign
    // flips that happen when the path curves.
    const portrait = window.innerWidth < 760
    const camDist = portrait ? 7.4 : 6.2
    const desired = new THREE.Vector3(
      dogPos.x + tangent.x * camDist,
      portrait ? 2.2 : 2.5,
      dogPos.z + tangent.z * camDist
    )
    camBase.lerp(desired, reduced ? 1 : 0.12)
    camera.position.copy(camBase)

    // portrait: aim higher so the dog drops into the lower half, clear of the copy
    const aimY = portrait ? 2.5 : 1.65
    camTarget.lerp(new THREE.Vector3(dogPos.x, aimY, dogPos.z), reduced ? 1 : 0.14)
    camera.lookAt(camTarget)

    // Truck must come from the frustum, not a constant: the same world-space
    // shift throws the subject off screen as the viewport narrows.
    const targetNdcX = portrait ? 0 : 0.42
    const vFov = THREE.MathUtils.degToRad(camera.fov)
    const truck = targetNdcX * camDist * Math.tan(vFov / 2) * camera.aspect
    camera.translateX(-truck)

    rim.position.set(dogPos.x, 2.2, dogPos.z)
    blobShadow.position.set(dogPos.x, 0.035, dogPos.z)
    blobShadow.rotation.z = dog.root.rotation.y
    // key light from the camera's side so the face gets a catchlight
    spot.position.set(dogPos.x + tangent.x * 2.6, 6.2, dogPos.z + tangent.z * 2.6)
    spotTarget.position.set(dogPos.x, 0.7, dogPos.z)
    backLight.position.set(dogPos.x - tangent.x * 2.4, 2.6, dogPos.z - tangent.z * 2.4)
  }

  // initial framing
  applyProgress(0)

  /* ---------- resize ---------- */
  function resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    camera.aspect = w / h
    camera.fov = w < 700 ? 56 : 42
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 700 ? 1.4 : 1.8))
    renderer.setSize(w, h, false)
  }
  window.addEventListener('resize', resize)

  /* ---------- frame ---------- */
  let raf = 0
  let last = performance.now()
  let elapsed = 0

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    elapsed += dt

    smoothProgress += (progress - smoothProgress) * (reduced ? 1 : 0.09)
    smoothMouse.x += (mouse.x - smoothMouse.x) * 0.06
    smoothMouse.y += (mouse.y - smoothMouse.y) * 0.06

    applyProgress(smoothProgress)

    // subtle parallax on the look target
    camera.position.x += smoothMouse.x * 0.9
    camera.position.y += -smoothMouse.y * 0.5

    dog.animate(elapsed, Math.abs(progress - smoothProgress) * 12 + 0.35)

    // slow ambient motion in foliage
    treeGroup.rotation.y = Math.sin(elapsed * 0.06) * 0.012

    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  function dispose() {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
    renderer.dispose()
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        mats.forEach((m) => m.dispose())
      }
    })
  }

  return {
    setProgress: (p) => {
      progress = p
    },
    setMouse: (x, y) => {
      mouse.x = x
      mouse.y = y
    },
    resize,
    dispose,
    renderer,
    scene,
    camera,
    dog,
    path,
  }
}
