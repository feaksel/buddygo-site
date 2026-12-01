import * as THREE from 'three'

/**
 * BuddyGo mascot — v2.
 * Smooth-shaded, cute proportions (big head, short back, two-segment legs),
 * tan fur with a cream chest, a darker ear and saddle patch, orange collar.
 * Still zero assets: primitives only. Reads as a dog at 60px and at 600px.
 */
export function buildDog() {
  const root = new THREE.Group()

  const fur = new THREE.MeshStandardMaterial({ color: 0xe0aa72, roughness: 0.62, metalness: 0.02 })
  const furDark = new THREE.MeshStandardMaterial({ color: 0xa9713f, roughness: 0.66 })
  const cream = new THREE.MeshStandardMaterial({ color: 0xf7eddb, roughness: 0.7 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d1512, roughness: 0.35 })
  const glint = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  })
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xf26e21, roughness: 0.45, metalness: 0.25 })

  const sphere = (r, seg = 22) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.72))

  /* ---------------- torso ---------------- */
  const back = new THREE.Mesh(sphere(0.5), fur)
  back.scale.set(0.88, 0.8, 1.5)
  back.position.set(0, 0.62, -0.06)
  back.castShadow = true
  root.add(back)

  const chest = new THREE.Mesh(sphere(0.42), cream)
  chest.scale.set(0.86, 0.9, 0.95)
  chest.position.set(0, 0.56, 0.46)
  chest.castShadow = true
  root.add(chest)

  const rump = new THREE.Mesh(sphere(0.42), fur)
  rump.scale.set(0.92, 0.9, 0.85)
  rump.position.set(0, 0.6, -0.58)
  rump.castShadow = true
  root.add(rump)

  const saddle = new THREE.Mesh(sphere(0.42), furDark)
  saddle.scale.set(0.8, 0.46, 1.12)
  saddle.position.set(0, 0.83, -0.14)
  root.add(saddle)

  /* ---------------- neck + head ---------------- */
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.26, 6, 18), fur)
  neck.position.set(0, 0.82, 0.6)
  neck.rotation.x = 0.5
  neck.castShadow = true
  root.add(neck)

  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.05, 0.86)
  root.add(headGroup)

  const skull = new THREE.Mesh(sphere(0.33), fur)
  skull.scale.set(1.0, 0.96, 1.02)
  skull.castShadow = true
  headGroup.add(skull)

  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.132, 0.16, 6, 16), cream)
  muzzle.rotation.x = Math.PI / 2
  muzzle.position.set(0, -0.11, 0.29)
  muzzle.castShadow = true
  headGroup.add(muzzle)

  const nose = new THREE.Mesh(sphere(0.066, 16), dark)
  nose.scale.set(1.15, 0.85, 0.9)
  nose.position.set(0, -0.07, 0.43)
  headGroup.add(nose)

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(sphere(0.064, 18), dark)
    eye.position.set(sx * 0.138, 0.06, 0.272)
    headGroup.add(eye)

    const dot = new THREE.Mesh(sphere(0.022, 12), glint)
    dot.position.set(sx * 0.138 + 0.02, 0.088, 0.32)
    headGroup.add(dot)
  }

  // a tongue does a lot of the "happy dog" work at zero cost
  const tongue = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.045, 5, 10),
    new THREE.MeshStandardMaterial({ color: 0xe9738a, roughness: 0.55 })
  )
  tongue.position.set(0, -0.2, 0.452)
  tongue.rotation.x = 0.35
  headGroup.add(tongue)

  // smile: half-torus flipped into a U so the mouth corners turn up
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.013, 8, 20, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x2a1c15, roughness: 0.5 })
  )
  smile.rotation.z = Math.PI
  smile.position.set(0, -0.152, 0.462)
  headGroup.add(smile)

  // ears: one tan, one dark — a patch, not a mistake
  const earGeo = new THREE.CapsuleGeometry(0.083, 0.3, 6, 14)
  const earL = new THREE.Mesh(earGeo, furDark)
  earL.position.set(-0.29, 0.02, 0.02)
  earL.rotation.set(0.16, 0, 0.36)
  earL.scale.set(1, 1, 0.55)
  earL.castShadow = true
  headGroup.add(earL)

  const earR = new THREE.Mesh(earGeo, fur)
  earR.position.set(0.29, 0.02, 0.02)
  earR.rotation.set(0.16, 0, -0.36)
  earR.scale.set(1, 1, 0.55)
  earR.castShadow = true
  headGroup.add(earR)

  /* ---------------- collar ---------------- */
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.046, 10, 26), collarMat)
  collar.position.set(0, 0.87, 0.66)
  collar.rotation.x = Math.PI / 2 - 0.42
  root.add(collar)

  /* ---------------- legs ---------------- */
  const legs = []
  const legDefs = [
    [-0.23, 0.6, 0.42, 1],
    [0.23, 0.6, 0.42, 2],
    [-0.23, 0.6, -0.46, 3],
    [0.23, 0.6, -0.46, 4],
  ]
  const upperGeo = new THREE.CapsuleGeometry(0.098, 0.24, 6, 12)
  const lowerGeo = new THREE.CapsuleGeometry(0.073, 0.22, 6, 12)

  for (const [x, y, z, phase] of legDefs) {
    const hip = new THREE.Group()
    hip.position.set(x, y, z)

    const upper = new THREE.Mesh(upperGeo, fur)
    upper.position.y = -0.16
    upper.castShadow = true
    hip.add(upper)

    const knee = new THREE.Group()
    knee.position.y = -0.3
    hip.add(knee)

    const lower = new THREE.Mesh(lowerGeo, fur)
    lower.position.y = -0.14
    lower.castShadow = true
    knee.add(lower)

    const paw = new THREE.Mesh(sphere(0.1, 16), cream)
    paw.scale.set(1, 0.68, 1.25)
    paw.position.set(0, -0.28, 0.02)
    knee.add(paw)

    root.add(hip)
    legs.push({ hip, knee, phase })
  }

  /* ---------------- tail ---------------- */
  const tailPivot = new THREE.Group()
  tailPivot.position.set(0, 0.78, -0.9)
  root.add(tailPivot)

  const tailA = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 6, 12), fur)
  tailA.position.set(0, 0.14, -0.12)
  tailA.rotation.x = -0.85
  tailA.castShadow = true
  tailPivot.add(tailA)

  const tailB = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.2, 6, 12), cream)
  tailB.position.set(0, 0.34, -0.28)
  tailB.rotation.x = -0.55
  tailPivot.add(tailB)

  root.scale.setScalar(1.16)

  /* ---------------- walk cycle ---------------- */
  function animate(t, intensity = 1) {
    const drive = Math.min(1.4, 0.45 + intensity)
    const speed = 6.6 * drive

    for (const l of legs) {
      const phase = l.phase % 2 === 0 ? 0 : Math.PI
      const swing = Math.sin(t * speed + phase)
      l.hip.rotation.x = swing * 0.5 * drive
      l.knee.rotation.x = Math.max(0, -swing) * 0.5 * drive
    }

    const bob = Math.abs(Math.sin(t * speed))
    back.position.y = 0.62 + bob * 0.03
    rump.position.y = 0.6 + bob * 0.028
    chest.position.y = 0.56 + bob * 0.026
    saddle.position.y = 0.83 + bob * 0.03
    headGroup.position.y = 1.05 + bob * 0.028
    headGroup.rotation.z = Math.sin(t * 1.9) * 0.035
    headGroup.rotation.x = -0.06 + Math.sin(t * 1.3) * 0.04

    tailPivot.rotation.y = Math.sin(t * 8.5) * 0.55
    tailPivot.rotation.x = Math.sin(t * 4.2) * 0.12 - 0.1

    earL.rotation.x = 0.16 + Math.sin(t * 5.8) * 0.07
    earR.rotation.x = 0.16 + Math.sin(t * 5.8 + 0.7) * 0.07
  }

  return { root, animate }
}
