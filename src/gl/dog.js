import * as THREE from 'three'

/**
 * Procedural, low-poly dog. No external assets — everything is primitives,
 * so it loads instantly and stays crisp at any resolution.
 */
export function buildDog() {
  const root = new THREE.Group()

  const fur = new THREE.MeshStandardMaterial({ color: 0xdda56d, roughness: 0.7, flatShading: true })
  const cream = new THREE.MeshStandardMaterial({ color: 0xf0e4d2, roughness: 0.85, flatShading: true })
  const dark = new THREE.MeshStandardMaterial({ color: 0x241a13, roughness: 0.6 })
  const collar = new THREE.MeshStandardMaterial({ color: 0xf26e21, roughness: 0.5, metalness: 0.1 })

  /* ---- torso ---- */
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.05, 4, 12), fur)
  body.rotation.z = Math.PI / 2
  body.position.set(0, 0.78, 0)
  body.castShadow = true
  root.add(body)

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), cream)
  chest.position.set(0, 0.8, 0.42)
  chest.scale.set(1, 0.98, 0.9)
  chest.castShadow = true
  root.add(chest)

  /* ---- neck + head ---- */
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.0, 0.72)
  root.add(headGroup)

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), fur)
  skull.scale.set(1, 0.98, 1.06)
  skull.castShadow = true
  headGroup.add(skull)

  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 4, 10), cream)
  muzzle.rotation.x = Math.PI / 2
  muzzle.position.set(0, -0.08, 0.34)
  muzzle.castShadow = true
  headGroup.add(muzzle)

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), dark)
  nose.position.set(0, -0.05, 0.52)
  headGroup.add(nose)

  const eyeGeo = new THREE.SphereGeometry(0.052, 10, 8)
  const eyeL = new THREE.Mesh(eyeGeo, dark)
  eyeL.position.set(-0.15, 0.09, 0.29)
  headGroup.add(eyeL)
  const eyeR = eyeL.clone()
  eyeR.position.x = 0.15
  headGroup.add(eyeR)

  // floppy ears
  const earGeo = new THREE.CapsuleGeometry(0.09, 0.26, 3, 8)
  const earL = new THREE.Mesh(earGeo, fur)
  earL.position.set(-0.3, 0.02, 0.02)
  earL.rotation.z = 0.42
  earL.rotation.x = 0.12
  earL.castShadow = true
  headGroup.add(earL)
  const earR = earL.clone()
  earR.position.x = 0.3
  earR.rotation.z = -0.42
  headGroup.add(earR)

  // collar
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 20), collar)
  ring.position.set(0, 0.9, 0.5)
  ring.rotation.x = Math.PI / 2 - 0.18
  root.add(ring)

  /* ---- legs ---- */
  const legGeo = new THREE.CapsuleGeometry(0.115, 0.5, 3, 8)
  const pawGeo = new THREE.SphereGeometry(0.13, 10, 8)

  const legs = []
  const legDefs = [
    [-0.26, 0.5, 0.42, 1],
    [0.26, 0.5, 0.42, 2],
    [-0.26, 0.5, -0.42, 3],
    [0.26, 0.5, -0.42, 4],
  ]
  for (const [x, y, z, phase] of legDefs) {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, z)
    const leg = new THREE.Mesh(legGeo, fur)
    leg.position.y = -0.3
    leg.castShadow = true
    pivot.add(leg)
    const paw = new THREE.Mesh(pawGeo, cream)
    paw.position.y = -0.6
    paw.scale.set(1, 0.7, 1.2)
    pivot.add(paw)
    root.add(pivot)
    legs.push({ pivot, phase })
  }

  /* ---- tail ---- */
  const tailPivot = new THREE.Group()
  tailPivot.position.set(0, 0.95, -0.62)
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 3, 8), fur)
  tail.position.set(0, 0.16, -0.16)
  tail.rotation.x = -0.7
  tail.castShadow = true
  tailPivot.add(tail)
  root.add(tailPivot)

  root.scale.setScalar(1.5)

  function animate(t, intensity = 1) {
    const speed = 7.2 * Math.min(1.6, 0.5 + intensity)
    const step = Math.sin(t * speed)

    // legs swing in diagonal pairs
    for (const l of legs) {
      const s = Math.sin(t * speed + (l.phase % 2 === 0 ? 0 : Math.PI))
      l.pivot.rotation.x = s * 0.55 * Math.min(1, 0.35 + intensity)
    }

    // body bob + slight roll
    body.position.y = 0.78 + Math.abs(step) * 0.035
    chest.position.y = 0.8 + Math.abs(step) * 0.03
    headGroup.position.y = 1.0 + Math.abs(step) * 0.03
    headGroup.rotation.z = Math.sin(t * 2.1) * 0.03
    headGroup.rotation.x = -0.05 + Math.sin(t * 1.4) * 0.03

    // tail wag
    tailPivot.rotation.y = Math.sin(t * 9) * 0.5
    tailPivot.rotation.x = Math.sin(t * 4.5) * 0.1

    // ears follow gently
    earL.rotation.x = 0.12 + Math.sin(t * 6.2) * 0.06
    earR.rotation.x = 0.12 + Math.sin(t * 6.2 + 0.6) * 0.06
  }

  return { root, animate }
}
