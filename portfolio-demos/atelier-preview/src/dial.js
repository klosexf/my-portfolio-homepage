import * as T from 'three'

// The laptop's brass dial is a small, separate 3D object over the painting.
export function laptopDial() {
  const group = new T.Group()
  const gold = new T.MeshStandardMaterial({
    color: 0xffd592,
    roughness: 0.3,
    metalness: 0.36,
    emissive: 0x66380e,
    emissiveIntensity: 0.35,
  })
  const bright = new T.MeshBasicMaterial({ color: 0xffdb92, transparent: true, opacity: 0.78 })
  function hoop(radius, width, material) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, width, 8, 96), material)
    group.add(ring)
    return ring
  }
  hoop(0.92, 0.012, gold)
  hoop(1, 0.008, bright)
  const moving = hoop(0.63, 0.017, gold)
  const inner = hoop(0.67, 0.01, bright)
  const dial = new T.Group()
  const ticks = []
  for (let i = 0; i < 72; i++) {
    const t = (i * Math.PI) / 36,
      r = i % 6 ? 0.95 : 0.87
    ticks.push(r * Math.cos(t), r * Math.sin(t), 0, Math.cos(t), Math.sin(t), 0)
  }
  const lines = new T.BufferGeometry()
  lines.setAttribute('position', new T.Float32BufferAttribute(ticks, 3))
  dial.add(
    new T.LineSegments(
      lines,
      new T.LineBasicMaterial({ color: 0xffedbd, transparent: true, opacity: 0.72 }),
    ),
  )
  for (let i = 0; i < 4; i++) {
    const t = i * Math.PI * 0.5
    const orb = new T.Mesh(new T.SphereGeometry(i === 0 ? 0.092 : 0.049, 12, 8), gold)
    orb.position.set(Math.cos(t), Math.sin(t), 0)
    dial.add(orb)
  }
  group.add(dial)
  const sun = new T.DirectionalLight(0xffeed5, 3.3)
  sun.position.set(2.4, 6, 3)
  group.add(sun, new T.AmbientLight(0xffddba, 1.35))
  group.userData.spin = (t, angle, mouse) => {
    dial.rotation.z = t * 0.24 + angle
    moving.rotation.set(t * 0.45 + angle, 0.58, t * 0.1 + angle)
    inner.rotation.set(0.66, t * 0.33 + angle, angle * 0.5)
    group.rotation.set(-0.07 + mouse.y * 0.22, -0.28 + mouse.x * 0.22, -0.05)
  }
  return group
}
