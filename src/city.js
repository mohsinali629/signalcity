import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const V = (x, y, z) => new T.Vector3(x, y, z)
export const anchors = {
  A: [-89, 7, 35],
  B: [79, 13, -32],
  WEST: [-35, 20, 11],
  EAST: [35, 20, 11],
  MME: [-59, 6, -21],
  SGW: [-58, 6, -19],
  PGW: [-56, 6, -18],
  IMS: [-62, 6, -22],
  HSS: [-63, 6, -23],
  AMF: [-58, 6, -22],
  SMF: [-57, 6, -22],
  UPF: [-56, 6, -19],
  MEDIA: [54, 7, -16],
  SENSOR: [-30, 3.9, 9],
  BUS: [-27, 4, 7.2],
  BOOTH: [-77, 1.7, 8.8],
  IP1: [-90.3, 6.98, 35],
  TEL: [84, 12.4, -27.8],
  EX: [-75, 3, 2],
  TERM: [54, 7, -16],
  CTRL: [-59, 5, -21],
  MG: [-62, 5, -23],
  R4: [-32, 5, -118],
  PR: [-94, 7, 34],
  PC: [-92, 7, 35],
  AP: [-91, 6.5, 33.4],
  SW: [-90, 6.5, 33.4],
  GW: [-89, 6.5, 33.4],
  ONT: [-88, 6.5, 33.4],
  R1: [-59, 5, -21],
  DNS: [-64, 5, -24],
  R2: [-30, 2.1, -4.75],
  R3: [54, 7, -16],
  WEB: [79, 13, -32],
}
const home = [-91, 35],
  bridgeZ = 6,
  river = 26
export function createCity(host, labels, select, manual, reduced) {
  const scene = new T.Scene()
  scene.background = new T.Color(0xc8d2d0)
  scene.fog = new T.FogExp2(0xc8cfc9, 0.0023)
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  let fullRatio = Math.min(devicePixelRatio, 1.6)
  renderer.setPixelRatio(fullRatio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.97
  host.prepend(renderer.domElement)
  const camera = new T.PerspectiveCamera(39, 1, 0.15, 1700)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.maxPolarAngle = Math.PI * 0.475
  controls.minDistance = 4
  controls.maxDistance = 430
  controls.enableDamping = false
  controls.target.set(-2, 3, -5)
  camera.position.set(63, 74, 125)
  controls.update()
  const wide = { pos: camera.position.clone(), target: controls.target.clone() }
  controls.addEventListener('start', () => {
    target = null
    tracked = false
    manual()
  })
  scene.add(new T.HemisphereLight(0xe2eeff, 0x8c8b76, 1.75))
  const sun = new T.DirectionalLight(0xffe2b7, 2.65)
  sun.position.set(-170, 147, 75)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -195,
    right: 195,
    top: 160,
    bottom: -160,
    near: 1,
    far: 530,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00032
  sun.shadow.normalBias = 0.025
  scene.add(sun)
  const mats = {},
    batches = new Map(),
    cube = new T.BoxGeometry(),
    ball = new T.IcosahedronGeometry(1, 1),
    cone = new T.ConeGeometry(1, 1, 10),
    cyl = new T.CylinderGeometry(1, 1, 1, 10)
  function mat(key, color, extra = {}) {
    return (mats[key] ??= new T.MeshLambertMaterial({
      color,
      ...extra,
    }))
  }
  const dummy = new T.Object3D(),
    col = new T.Color()
  function put(geo, m, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0, tint = null) {
    const key =
      geo.uuid + m.uuid + ':' + Math.floor(x / 64) + ':' + Math.floor(z / 64)
    let batch = batches.get(key)
    if (!batch) {
      batch = { geo, m, trans: [], colors: [] }
      batches.set(key, batch)
    }
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, ry, rz)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    batch.trans.push(dummy.matrix.clone())
    batch.colors.push(tint)
  }
  function box(x, y, z, w, h, d, color, ry = 0, rz = 0, rx = 0) {
    put(cube, mat('solid', 0xffffff), x, y, z, w, h, d, ry, rz, rx, color)
  }
  function rod(a, b, r, color) {
    const v = b.clone().sub(a),
      mid = a.clone().addScaledVector(v, 0.5)
    const m = new T.Matrix4().compose(
      mid,
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize()),
      V(r, v.length(), r),
    )
    const material = mat('solid', 0xffffff),
      key = cyl.uuid + material.uuid
    if (!batches.has(key))
      batches.set(key, { geo: cyl, m: material, trans: [], colors: [] })
    batches.get(key).trans.push(m)
    batches.get(key).colors.push(color)
  }
  let seed = 517
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = (a) => a[Math.floor(rand() * a.length)]
  function texture(draw, w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const t = new T.CanvasTexture(c)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    return t
  }
  function facade(wall, cols, rows, style) {
    const tex = texture(
      (g, w, h) => {
        g.fillStyle = wall
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 6000; i++) {
          g.fillStyle = rand() < 0.5 ? '#301c1210' : '#ffffed18'
          g.fillRect(rand() * w, rand() * h, rand() * 5 + 1, 1)
        }
        let dx = w / cols,
          dy = h / rows
        for (let j = 0; j < rows; j++) {
          g.fillStyle = '#483c3238'
          g.fillRect(0, j * dy + 1, w, 2)
          for (let i = 0; i < cols; i++) {
            let x = (i + 0.16) * dx,
              y = (j + 0.18) * dy,
              ww = dx * (style === 'office' ? 0.79 : 0.59),
              hh = dy * 0.6
            g.fillStyle = '#392f27'
            g.fillRect(x - 1, y - 1, ww + 3, hh + 4)
            const grad = g.createLinearGradient(0, y, 0, y + hh)
            grad.addColorStop(
              0,
              pick(['#59666a', '#465960', '#506370', '#6e7875']),
            )
            grad.addColorStop(
              1,
              pick(['#3d4646', '#43443d', '#9d947b', '#c1a27b']),
            )
            g.fillStyle = grad
            g.fillRect(x, y, ww, hh)
            g.fillStyle = '#d9c6a7'
            g.fillRect(x + ww * 0.48, y, 2, hh)
            g.fillRect(x, y + hh * 0.44, ww, 1.6)
            g.fillStyle = '#d2c0a8'
            g.fillRect(x - 3, y + hh, ww + 7, 3)
            if (style === 'brick') {
              g.fillStyle = '#746153'
              g.fillRect(x - 3, y - 4, ww + 7, 3)
            }
          }
        }
      },
      256,
      256,
    )
    return new T.MeshLambertMaterial({ map: tex })
  }
  const styles = [
    facade('#ad735a', 4, 3, 'brick'),
    facade('#c9ad86', 4, 3, 'stucco'),
    facade('#d6c8aa', 5, 4, 'stucco'),
    facade('#a59783', 5, 4, 'office'),
    facade('#9b6752', 3, 2, 'brick'),
    facade('#b7b7a6', 5, 5, 'office'),
    facade('#aaa18d', 6, 7, 'office'),
  ]
  function tree(x, z, size = 1) {
    const h = (3.2 + rand() * 1.7) * size
    box(x, h * 0.46, z, 0.26 * size, h * 0.9, 0.29 * size, 0x685443)
    const base = pick([
      0x758456, 0x64774d, 0x8d985b, 0x829467, 0x596f52, 0x92925c,
    ])
    for (let n = 0; n < 5; n++) {
      let a = n * 2.4,
        r = n === 0 ? 0 : h * 0.24
      put(
        ball,
        mat('leaves', 0xffffff, { flatShading: true }),
        x + Math.cos(a) * r,
        h * (n === 0 ? 1.17 : 0.95),
        z + Math.sin(a) * r,
        h * 0.43,
        h * (0.43 + rand() * 0.19),
        h * 0.41,
        rand() * 3,
        0,
        0,
        col
          .setHex(base)
          .offsetHSL(0, 0, rand() * 0.05)
          .getHex(),
      )
    }
  }
  const gable = new T.BufferGeometry()
  gable.setAttribute('position',new T.Float32BufferAttribute([
    -.5,0,-.5, -.5,0,.5, -.5,1,0, .5,0,.5, .5,0,-.5, .5,1,0
  ],3))
  gable.computeVertexNormals()
  function building(x, z, w, d, h, kind = 0, pitched = false) {
    const wall = styles[kind % styles.length]
    put(cube, wall, x, h / 2 + 0.23, z, w, h, d)
    box(x, 0.35, z, w + 0.3, 0.42, d + 0.3, 0x897e6d)
    const roof = pick([0xa3967f, 0x998d78, 0xb3a994, 0xa59d8f])
    box(x, h + 0.38, z, w + 0.33, 0.35, d + 0.33, 0xcebea5)
    if (pitched) {
      const pitch = 0.48,
        half = d / 2 + 0.31,
        slant = half / Math.cos(pitch)
      put(gable,mats.solid,x,h+.46,z,w,half*Math.tan(pitch),2*half,0,0,0,0xc3ae90)
      box(x,h+.65+half*Math.tan(pitch),z,w+.7,.16,.29,0x755446)
      const color = pick([0xa45b40, 0x8c5039, 0xb06c47, 0x805344, 0x75665b])
      for (const s of [-1, 1])
        box(
          x,
          h + 0.45 + (half * Math.tan(pitch)) / 2,
          z + (s * half) / 2,
          w + 0.75,
          0.28,
          slant,
          color,
          0,
          0,
          s * pitch,
        )
      box(x - w * 0.24, h + 2, z - d * 0.24, 0.75, 2, 0.8, 0x976e53)
    } else {
      box(x, h + 0.57, z, w - 0.1, 0.2, d - 0.1, roof)
      for (const s of [-1, 1]) {
        box(x + (s * w) / 2, h + 0.8, z, 0.2, 0.7, d + 0.1, 0xc9baa4)
        box(x, h + 0.8, z + (s * d) / 2, w, 0.7, 0.22, 0xc9baa4)
      }
      box(x + w * 0.17, h + 1, z - d * 0.14, w * 0.26, 0.95, d * 0.23, 0x8c8c7e)
      if (h>9 && kind%2===0 && Math.abs(z)<95 && Math.abs(x)<130) {
        for (let i=-1;i<=1;i++){
          const px=x+i*1.23
          box(px,h+.94,z+d*.31,1.22,.1,1.74,0x99aaa9,0,0,.23)
          box(px,h+1,z+d*.31,1.13,.06,1.64,0x364d61,0,0,.23)
        }
      }
      if (h > 9) {
        box(
          x - w * 0.22,
          h + 1.23,
          z + d * 0.2,
          w * 0.23,
          1.3,
          d * 0.19,
          0xb5aa95,
        )
        for (let j = 0; j < 3; j++)
          box(
            x - w * 0.22 + j * 0.32,
            h + 1.91,
            z + d * 0.2,
            0.1,
            0.05,
            d * 0.15,
            0x777b74,
          )
      }
    }
    if (h < 15 && rand() < 0.45) {
      let aw = pick([0x986046, 0x6e827b, 0xbda279])
      box(x, 2.4, z + d / 2 + 0.38, w * 0.85, 0.16, 0.95, aw, 0, 0, 0.13)
    }
    if (h > 10 && h < 16 && kind === 2) {
      for (let floor = 1; floor <= 3; floor++) {
        const y = (h * floor) / 4,
          face = z + d / 2
        box(x, y, face + 0.5, w * 0.68, 0.22, 1.05, 0xb9b3a0)
        box(x, y + 0.87, face + 0.99, w * 0.68, 0.095, 0.09, 0x606c63)
        for (let rail = -3; rail <= 3; rail++)
          box(
            x + rail * w * 0.105,
            y + 0.42,
            face + 0.99,
            0.07,
            0.86,
            0.07,
            0x606c63,
          )
      }
    }
  }
  // Street grid, quays, and buildings continue into the atmospheric distance.
  box(-238, -2.5, -100, 424, 5, 790, 0x939174)
  box(238, -2.5, -100, 424, 5, 790, 0x939174)
  const roads = 0x656762,
    walk = 0xb5ac96
  for (const side of [-1, 1]) {
    box(side * (river + 0.8), -0.65, -100, 1.7, 3.7, 790, 0x9f9986)
    box(side * (river + 2.6), 0.23, -100, 4.4, 0.46, 790, walk)
    for (let i = 0; i < 8; i++) {
      const x = side * (35 + i * 26)
      box(x, 0.05, -85, 5.6, 0.11, 600, roads)
      for (const s of [-1, 1])
        box(x + s * 3.35, 0.14, -85, 1.15, 0.28, 600, walk)
      for (let z = -275; z < 155; z += 9)
        box(x, 0.13, z, 0.13, 0.02, 3, 0xd6cdb0)
    }
    for (let j = -9; j <= 6; j++) {
      const z = bridgeZ + j * 24
      box(side * 141, 0.065, z, 224, 0.13, 5.6, roads)
      for (const s of [-1, 1])
        box(side * 144, 0.16, z + s * 3.32, 218, 0.32, 1.1, walk)
      for (let i = 0; i < 21; i++)
        box(side * (38 + i * 9), 0.15, z, 3, 0.018, 0.12, 0xcac3a7)
      for (let i = 0; i < 7; i++) {
        const x = side * (48 + i * 26),
          bz = z + 12
        if (
          (side < 0 && Math.abs(x + 92) < 14 && Math.abs(bz - 35) < 17) ||
          (side > 0 && Math.abs(x - 79) < 15 && Math.abs(bz + 32) < 16) ||
          (side < 0 && Math.abs(x + 59) < 15 && Math.abs(bz + 21) < 14)
        )
          continue
        if(side>0 && x===48 && bz===66) continue
        if (rand() < 0.14) {
          for (let k = 0; k < 6; k++)
            tree(x - 7 + rand() * 14, bz - 6 + rand() * 12, 0.9 + rand() * 0.37)
          continue
        }
        for (let k of [-1, 1]) {
          const w = 7 + rand() * 2,
            d = 10 + rand() * 4,
            h = (z < -90 ? 7 : 4) + rand() * (side > 0 || z < -60 ? 16 : 8)
          building(
            x + k * 5.5,
            bz + (rand() - 0.5) * 2,
            w,
            d,
            h,
            h > 17 ? 6 : Math.floor(rand() * 6),
            h < 11 && rand() < 0.69,
          )
        }
        tree(x + 7, z + 4.7, 0.8)
      }
    }
    for (let z = -209; z < 145; z += 8) {
      if (Math.abs(z - 6) > 5 && !(side < 0 && Math.abs(z + 5) < 9))
        tree(side * 29.3, z, 0.8 + rand() * 0.24)
    }
  }
  // Bring the road surface through intersections. Painted crossings stop at the kerb.
  for(const side of [-1,1]) for(let i=0;i<6;i++){
    const x=side*(35+i*26)
    for(let j=-6;j<5;j++){
      const z=bridgeZ+j*24
      box(x,.225,z,7.9,.22,5.6,roads)
      box(x,.218,z,5.6,.25,7.9,roads)
      if(i<3 && Math.abs(j)<=2 && (i!==0 || j!==0)) {
        for(let stripe=-3;stripe<=3;stripe++)
          for(const s of [-1,1]) box(x+stripe*.72,.351,z+3.33*s,.37,.015,.98,0xdedac6)
        for(const s of [-1,1]) {
          const px=x+4.2*s,pz=z+3.4*s
          box(px,1.68,pz,.087,3,.087,0x434746)
          box(px,3,pz,.3,.8,.27,0x272e30)
          for(let k=0;k<3;k++) box(px,3.24-k*.24,pz+.15,.155,.15,.04,k===2?0x51ceb4:0x454e4c)
        }
      }
    }
  }
  // River Park. The pitch uses a compressed footprint like the adjacent city blocks.
  box(48,.17,66,17.7,.34,15,0xb7b39e)
  for(let i=0;i<10;i++) box(41.7+1.4*i,.37,66,1.4,.06,8,i%2?0x5f8955:0x67975c)
  box(48,.42,66,.06,.025,8,0xe9edd8)
  for(const s of [-1,1]){
    box(48,.42,66+s*4,14,.025,.07,0xe9edd8)
    box(48+s*7,.42,66,.07,.025,8,0xe9edd8)
    box(48+s*7,1.15,66,.1,.08,2,0xffffff)
    for(const end of [-1,1]){
      box(48+s*7,.76,66+end,.08,.74,.08,0xffffff)
      box(48+8*s,3.4,66+6*end,.14,6.8,.14,0x697779)
      box(48+8*s,6.9,66+6*end,1.35,.68,.2,0xefe6c6)
    }
    for(let i=0;i<5;i++)
      box(48,.57+i*.29,66+s*(4.55+i*.45),14.7,.44,.45,i%2?0x466878:0x577f8b)
    box(48,2,66+s*6.9,15,3.5,.25,0xa49884)
    box(48,3.8,66+s*6.2,15.5,.23,2.45,0xe0dbce,0,0,-s*.13)
  }
  // Bridge approach sign and camera housing.
  box(-30,3,9,.14,2,.14,0x737c77)
  box(-30,4,9,2.25,.88,.18,0x263c3f)
  for(let i=0;i<3;i++) box(-30.8+i*.55,4,9.105,.4,.16,.04,0xf4b852)
  box(-30,4.61,9,.33,.24,.37,0xcfcebe)
  // A recessed apartment interior opens as the learner approaches the source.
  const hx = home[0],
    hz = home[1]
  box(hx, 2.7, hz, 12, 5.4, 10, 0xba8e6f)
  put(cube, styles[1], hx, 2.75, hz, 12.05, 5.4, 10.05)
  box(hx, 5.5, hz, 12.6, 0.4, 10.6, 0xcbbda0)
  box(hx, 7.4, hz - 4.8, 12, 3.6, 0.32, 0xd4bc94)
  box(hx - 5.8, 7.35, hz, 0.32, 3.5, 9.7, 0xc2ab8e)
  box(hx - 0.7, 6.6, hz, 3.1, 0.18, 1.55, 0x9b6846)
  for (const k of [-1, 1])
    box(hx - 0.7 + k * 1.3, 6.05, hz, 0.15, 1.1, 1.15, 0x685845)
  box(hx - 1, 6.77, hz, 0.93, 0.07, 0.64, 0x3e4848)
  box(hx - 1, 7.02, hz - 0.3, 0.95, 0.54, 0.06, 0x343d3c)
  box(hx - 1, 7.04, hz - 0.26, 0.82, 0.42, 0.015, 0x81c8bb)
  const screenTex = texture(
    (g, w, h) => {
      g.fillStyle = '#172b30'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#75dfb9'
      g.fillRect(0, 0, w, 13)
      g.font = 'bold 28px sans-serif'
      g.fillText('River Search', 20, 60)
      g.font = '17px sans-serif'
      g.fillStyle = '#e1e9df'
      g.fillText('Search the city', 20, 94)
      g.fillStyle = '#375452'
      g.fillRect(18, 110, 212, 21)
    },
    256,
    144,
  )
  const display = new T.Mesh(
    new T.PlaneGeometry(0.82, 0.43),
    new T.MeshBasicMaterial({ map: screenTex }),
  )
  display.position.set(hx - 1, 7.035, hz - 0.248)
  scene.add(display)
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 10; k++)
      box(
        hx - 1.36 + k * 0.075,
        6.811,
        hz - 0.1 + j * 0.076,
        0.057,
        0.014,
        0.048,
        0x252f30,
      )
  box(hx - 1, 6.3, hz + 1.14, 0.9, 0.15, 0.76, 0x676a61)
  put(
    ball,
    mat('solid', 0xffffff),
    hx - 1,
    6.85,
    hz + 1,
    0.35,
    0.53,
    0.29,
    0,
    0,
    0,
    0x37716c,
  )
  put(
    ball,
    mats.solid,
    hx - 1,
    7.45,
    hz + 1,
    0.26,
    0.32,
    0.26,
    0,
    0,
    0,
    0xa46e4e,
  )
  put(
    ball,
    mats.solid,
    hx - 1,
    7.59,
    hz + 1.06,
    0.28,
    0.23,
    0.26,
    0,
    0,
    0,
    0x40332e,
  )
  for (const k of [-1, 1])
    rod(
      V(hx - 1 + k * 0.28, 7.03, hz + 0.97),
      V(hx - 1 + k * 0.24, 6.85, hz + 0.2),
      0.09,
      0xa46e4e,
    )
  for (let i = 0; i < 4; i++) {
    box(hx + i, 6.3, hz - 1.6, 1.05, 0.38, 0.74, 0x505d5b)
    for (let j = 0; j < 4; j++)
      box(hx + i - 0.35 + j * 0.19, 6.31, hz - 1.22, 0.09, 0.08, 0.02, 0x88dfa7)
  }
  const roof = new T.Mesh(cube, mat('home roof', 0xa07556))
  roof.scale.set(12.65, 0.5, 10.65)
  roof.position.set(hx, 9.5, hz)
  roof.castShadow = true
  scene.add(roof)
  const rackRoofs = []
  function rackRoom(id, x, z, w, d, floor) {
    put(cube, styles[id === 'WEB' ? 5 : 3], x, floor / 2, z, w, floor, d)
    box(x, floor + 0.1, z, w + 0.25, 0.2, d + 0.25, 0xa9a798)
    box(x, floor + 1.8, z - d * 0.49, w, 3.5, 0.18, 0xabae9f)
    box(x - w * 0.49, floor + 1.8, z, 0.18, 3.5, d, 0xb8b7a5)
    const top = new T.Group()
    for (const [sx, sy, sz, px, py, pz, c] of [
      [w + 0.6, 0.35, d + 0.6, 0, 3.7, 0, 0xa69e8a],
      [w, 3.5, 0.19, 0, 1.8, d * 0.49, 0x9f9c8e],
      [0.19, 3.5, d, w * 0.49, 1.8, 0, 0x9f9c8e],
      [w * 0.3, 0.85, d * 0.2, -w * 0.19, 4.3, -d * 0.18, 0x878b81],
    ]) {
      const part = new T.Mesh(cube, mat('room' + c, c))
      part.scale.set(sx, sy, sz)
      part.position.set(px, py, pz)
      part.castShadow = true
      top.add(part)
    }
    top.position.set(x, floor, z)
    scene.add(top)
    rackRoofs.push({ id, top })
    for (const row of [-1, 0, 1])
      for (const k of [-1, 0, 1]) {
        const rx = x + k * 1.5,
          rz = z + row * 2.1
        box(rx, floor + 1.5, rz, 1.15, 2.9, 0.9, 0x384347)
        for (let slot = 0; slot < 7; slot++) {
          const y = floor + 0.39 + slot * 0.36
          box(rx, y, rz + 0.48, 1.03, 0.27, 0.07, 0x53605d)
          box(rx - 0.13, y, rz + 0.526, 0.56, 0.08, 0.015, 0x253133)
          box(rx + 0.36, y, rz + 0.53, 0.07, 0.04, 0.014, 0x83ddb0)
        }
      }
  }
  rackRoom('R1', -59, -21, 13, 11, 3.5)
  building(-70, -22, 6, 8, 4, 5)
  rackRoom('WEB', 79, -32, 19, 13, 11)
  building(80, -49, 20, 11, 8, 3)
  // Campus clock tower and the rooftop sector mast are fixed orientation landmarks.
  put(cube, styles[0], 94, 14, -48, 4.8, 28, 4.8)
  box(94, 27.5, -48, 5.7, 0.55, 5.7, 0xc2b395)
  box(94, 29.3, -48, 4.9, 3.2, 4.9, 0xb8aa8e)
  put(cone, mat('patina', 0x637d70), 94, 33.3, -48, 3.8, 5, 3.8, Math.PI / 4)
  const clockFace = texture(
    (g, w, h) => {
      g.fillStyle = '#646956'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#e7dbc2'
      g.beginPath()
      g.arc(64, 64, 58, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#4a5147'
      g.lineWidth = 5
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        g.beginPath()
        g.moveTo(64 + 48 * Math.sin(a), 64 + 48 * Math.cos(a))
        g.lineTo(64 + 54 * Math.sin(a), 64 + 54 * Math.cos(a))
        g.stroke()
      }
      g.beginPath()
      g.moveTo(46, 47)
      g.lineTo(64, 64)
      g.lineTo(94, 48)
      g.stroke()
    },
    128,
    128,
  )
  const dial = new T.Mesh(
    new T.PlaneGeometry(2.55, 2.55),
    new T.MeshBasicMaterial({ map: clockFace }),
  )
  dial.position.set(94, 29.3, -45.53)
  scene.add(dial)
  for (let t = 0; t < 3; t++) {
    let a = (t * Math.PI * 2) / 3
    rod(
      V(-70 + Math.cos(a) * 1.15, 4, -22 + Math.sin(a) * 1.15),
      V(-70, 19, -22),
      0.085,
      0x7a7b73,
    )
    box(
      -70 + Math.cos(a) * 0.5,
      17,
      -22 + Math.sin(a) * 0.5,
      0.44,
      2.4,
      0.4,
      0xc4c5b8,
      a,
    )
  }
  for (let y = 6; y < 17; y += 2)
    rod(
      V(-70 - (0.85 * (19 - y)) / 14, y, -22 + 0.5),
      V(-70 + (0.85 * (17 - y)) / 14, y + 2, -22 + 0.5),
      0.065,
      0x6e716b,
    )
  // Bridge-side equipment shelter with a removable roof and an accessible rack face.
  const hutZ = -5
  const bridgeLED=new T.Mesh(cube,new T.MeshBasicMaterial({color:0x77ffc4}))
  bridgeLED.scale.set(.056,.032,.019)
  bridgeLED.position.set(-30.358,1.976,hutZ+.205)
  scene.add(bridgeLED)
  box(-30, 0.19, hutZ, 4.6, 0.38, 4.2, 0xa29b89)
  box(-30, 2.1, hutZ - 1.95, 4.6, 3.8, 0.19, 0x959581)
  box(-32.2, 2.1, hutZ, 0.18, 3.8, 4, 0xa39c88)
  const hutRoof = new T.Mesh(cube, mat('hut roof', 0x717d77))
  hutRoof.position.set(-30, 4.1, hutZ)
  hutRoof.scale.set(4.9, 0.23, 4.6)
  scene.add(hutRoof)
  box(-30, 1.74, hutZ - 0.42, 1.45, 2.86, 0.98, 0x303839)
  for (const s of [-1, 1])
    box(-30 + s * 0.72, 1.74, hutZ + 0.12, 0.08, 2.86, 0.11, 0x878d83)
  for (let i = 0; i < 6; i++) {
    const y = 0.59 + i * 0.43
    box(-30, y, hutZ + 0.11, 1.29, 0.35, 0.13, i === 3 ? 0x657267 : 0x455153)
    for (let p = 0; p < 6; p++) {
      box(-30.47 + p * 0.142, y, hutZ + 0.183, 0.112, 0.105, 0.02, 0x182325)
      box(
        -30.5 + p * 0.142,
        y + 0.096,
        hutZ + 0.19,
        0.029,
        0.021,
        0.012,
        0x74e4a0,
      )
    }
    if (i === 3)
      for (let p = 0; p < 2; p++)
        rod(
          V(-30.46 + p * 0.143, y, hutZ + 0.22),
          V(-30.61 + p * 0.09, y - 0.34, hutZ + 0.37),
          0.024,
          p === 0 ? 0x61b6b2 : 0xe2bb7a,
        )
  }
  const plate = texture(
    (g, w, h) => {
      g.fillStyle = '#253334'
      g.fillRect(0, 0, w, h)
      g.font = 'bold 37px sans-serif'
      g.fillStyle = '#93edbe'
      g.fillText('R2   /   BR-4', 12, 42)
      g.font = '18px monospace'
      g.fillStyle = '#d1d8d3'
      g.fillText('BRIDGE ROUTER', 12, 70)
    },
    256,
    80,
  )
  const badge = new T.Mesh(
    new T.PlaneGeometry(1.33, 0.416),
    new T.MeshBasicMaterial({ map: plate }),
  )
  badge.position.set(-30, 2.96, hutZ + 0.19)
  scene.add(badge)
  // Desk sets share the endpoint coordinates used by the call trace.
  for (const id of ['IP1', 'TEL']) {
    const [x, y, z] = anchors[id]
    if (id === 'TEL') box(x, y - 0.65, z, 1.55, 1, 0.95, 0x9e846a)
    box(x, y - 0.09, z, 0.66, 0.16, 0.46, 0x333f40)
    box(x + 0.07, y + 0.016, z - 0.1, 0.33, 0.04, 0.13, 0x9cb9a6)
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 3; col++)
        box(
          x - 0.01 + col * 0.075,
          y + 0.01,
          z + 0.02 + row * 0.052,
          0.055,
          0.035,
          0.035,
          0xc4c2ae,
        )
    box(x - 0.22, y + 0.08, z, 0.11, 0.08, 0.34, 0x252d30)
    for (const side of [-1, 1])
      box(x - 0.22, y + 0.07, z + side * 0.16, 0.15, 0.11, 0.105, 0x252d30)
  }
  // Glazed cast-iron kiosk on the market pavement.
  const bx = -77,
    bz = 8.8
  box(bx, 0.19, bz, 1.72, 0.38, 1.72, 0x544d43)
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      box(bx + side * 0.73, 1.63, bz + end * 0.73, 0.13, 2.78, 0.13, 0x9b3028)
    for (const level of [0.5, 1.15, 1.78, 2.4, 2.89]) {
      box(bx + side * 0.73, level, bz, 0.09, 0.075, 1.4, 0xb33a2c)
      if (side === -1) box(bx, level, bz - 0.73, 1.42, 0.075, 0.09, 0xb33a2c)
    }
    box(bx + side * 0.73, 1.58, bz, 0.055, 2.3, 0.06, 0xac3328)
    const glass = new T.Mesh(
      new T.PlaneGeometry(1.38, 2.35),
      new T.MeshStandardMaterial({
        color: 0xacc8c1,
        transparent: true,
        opacity: 0.22,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    glass.position.set(bx + side * 0.72, 1.65, bz)
    glass.rotation.y = Math.PI / 2
    scene.add(glass)
  }
  box(bx, 3.07, bz, 1.68, 0.36, 1.68, 0xae3429)
  box(bx, 3.32, bz, 1.47, 0.17, 1.47, 0x923128)
  const sign = texture(
    (g) => {
      g.fillStyle = '#f1dfb6'
      g.fillRect(0, 0, 384, 64)
      g.fillStyle = '#373a32'
      g.font = 'bold 46px serif'
      g.fillText('TELEPHONE', 49, 48)
    },
    384,
    64,
  )
  const fascia = new T.Mesh(
    new T.PlaneGeometry(1.4, 0.23),
    new T.MeshBasicMaterial({ map: sign }),
  )
  fascia.position.set(bx, 3.08, bz + 0.846)
  scene.add(fascia)
  box(bx, 1.7, bz - 0.51, 0.68, 0.93, 0.25, 0x5f6861)
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 3; k++)
      box(
        bx + 0.015 + k * 0.078,
        1.83 - row * 0.092,
        bz - 0.37,
        0.059,
        0.061,
        0.04,
        0xcebf9f,
      )
  const receiver = new T.Group()
  for (const [w, h, d, y] of [
    [0.095, 0.5, 0.09, 0],
    [0.16, 0.13, 0.17, 0.24],
    [0.16, 0.13, 0.17, -0.24],
  ]) {
    const part = new T.Mesh(cube, mat('Bakelite', 0x242b29))
    part.scale.set(w, h, d)
    part.position.y = y
    receiver.add(part)
  }
  receiver.position.set(bx - 0.21, 1.73, bz - 0.32)
  scene.add(receiver)
  const patron = new T.Group()
  function limb(x, y, z, w, h, d, color) {
    const m = new T.Mesh(
      new T.SphereGeometry(1, 10, 8),
      mat('person' + color, color),
    )
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    patron.add(m)
    return m
  }
  limb(-0.43, 1.1, 0.16, 0.21, 0.38, 0.15, 0x365e61)
  limb(-0.43, 1.65, 0.16, 0.15, 0.19, 0.14, 0xa97656)
  limb(-0.43, 1.78, 0.17, 0.156, 0.11, 0.145, 0x443831)
  for (const x of [-0.54, -0.33])
    limb(x, 0.58, 0.16, 0.085, 0.33, 0.09, 0x404b50)
  const hand = limb(-0.21, 1.46, -0.09, 0.074, 0.085, 0.07, 0xa97656)
  const arm = limb(-0.32, 1.31, 0.02, 0.074, 0.19, 0.08, 0x365e61)
  arm.rotation.z = -0.48
  patron.position.set(bx, 0, bz)
  patron.visible = false
  scene.add(patron)
  building(-32, -118, 5, 5, 4, 3)
  box(-94, 7, 34, 0.7, 0.32, 0.5, 0xb8bab0)
  building(52, -16, 6, 6, 5, 3)
  // Twin steel suspension portals, hangers, deck joints and piers.
  function bridge(z, scale = 1) {
    box(0, 0.98, z, 66, 1.85, 5.8, 0x868b84)
    box(0, 1.97, z, 66, 0.14, 5.4, roads)
    for (const s of [-1, 1]) {
      box(0, 2.2, z + s * 2.85, 66, 0.38, 0.54, 0xc2bba2)
      box(0, 2.9, z + s * 3, 66, 0.13, 0.12, 0x657e79)
    }
    for (let x = -31; x <= 31; x += 5)
      box(x, 2.06, z, 2.6, 0.025, 0.13, 0xd1c59e)
    for (const x of [-17, 17]) {
      box(x, -0.25, z, 2.5, 4.2, 8, 0xb3ada0)
      for (const s of [-1, 1])
        box(x, 10 * scale, z + s * 3.4, 1, 20 * scale, 0.94, 0x677d78)
      for (const y of [13, 17, 19]) box(x, y * scale, z, 1, 0.63, 7.7, 0x7d9087)
      for (const s of [-1, 1])
        rod(
          V(x, 13 * scale, z + s * 3),
          V(x, 17 * scale, z - s * 3),
          0.21,
          0x637a74,
        )
    }
    for (const s of [-1, 1]) {
      const Z = z + s * 3.4
      const height = (x) =>
        Math.abs(x) <= 17
          ? (6.3 + 13 * (x / 17) ** 2) * scale
          : (19.3 - (Math.abs(x) - 17) * 1.05) * scale
      for (let x = -32; x < 32; x += 1) {
        rod(V(x, height(x), Z), V(x + 1, height(x + 1), Z), 0.13, 0x4d6965)
        if (x % 2 === 0) rod(V(x, 2.5, Z), V(x, height(x), Z), 0.055, 0x6a7e76)
      }
    }
  }
  bridge(bridgeZ)
  bridge(-120, 0.68)
  // Small vehicles, crossings and street furniture establish human scale.
  for (let i = 0; i < 245; i++) {
    const x = (rand() < 0.5 ? -1 : 1) * (39 + rand() * 145),
      z =
        bridgeZ +
        (Math.floor(rand() * 14) - 8) * 24 +
        (rand() < 0.5 ? -1.45 : 1.45)
    const color = pick([
      0xacc2ba, 0x935443, 0xd7cbb5, 0xc0ac77, 0x687e88, 0xd2d2c8,
    ])
    if(Math.abs((Math.abs(x)-35+13)%26-13)<4.4) continue
    if(Math.abs(x)<105 && Math.abs(z)<66) {
      for(const s of [-1,1]){
        for(const t of [-1,1]) {
          box(x+.7*s,.355,z+t*.495,.39,.39,.13,0x313635)
          box(x+1.05*s,.60,z+t*.33,.045,.135,.23,s>0?0xebe6c8:0xab4332)
        }
      }
      box(x,.18,z,2.25,.035,1.16,0x454946)
      box(x+.03,1.25,z,1.16,.07,.88,color)
    }
    box(x, 0.54, z, 2.08, 0.7, 1.02, color)
    box(x + 0.03, 1.03, z, 1.14, 0.4, 0.86, 0x697779)
  }
  // A westbound car in the opposite lane to the lesson bus.
  const car = new T.Group()
  for(const [x,y,z,w,h,d,c] of [
    [0,.47,0,2.7,.62,1.26,0x905348],[0,.91,0,1.56,.43,1.17,0x374b50],
    [.04,1.15,0,1.47,.08,1.18,0xba7152],
    ...[-1,1].flatMap(s=>[[-1.36,.5,s*.39,.04,.16,.24,0xffedbc],
      ...[-1,1].map(t=>[t*.86,.27,s*.59,.53,.50,.18,0x262f34])])
  ]){
    const part = new T.Mesh(cube, mat('car'+c,c))
    part.position.set(x,y,z);part.scale.set(w,h,d);car.add(part)
  }
  car.position.set(26,2.05,bridgeZ-1.23)
  scene.add(car)
  const bus = new T.Group()
  function busPart(w, h, d, x, y, z, c) {
    const m = new T.Mesh(cube, mat('bus' + c, c))
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    bus.add(m)
  }
  busPart(4.9, 1.45, 1.55, 0, 1, 0, 0xb78247)
  busPart(4.35, 0.56, 1.58, 0, 1.2, 0, 0x455d60)
  busPart(4.96, 0.15, 1.59, 0, 1.78, 0, 0xd3cbb0)
  bus.position.set(10, 2.1, bridgeZ + 1.2)
  for (const side of [-1, 1]) {
    for (const x of [-1.55, 1.55]) {
      const wheel = new T.Mesh(
        new T.CylinderGeometry(0.38, 0.38, 0.19, 16),
        mat('busTyre', 0x222b2d),
      )
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(x, 0.38, side * 0.76)
      bus.add(wheel)
    }
    for (let x = -2; x < 2.1; x += 0.8)
      busPart(0.065, 0.57, 0.05, x, 1.21, side * 0.8, 0xc5ad80)
    busPart(0.36, 0.22, 0.05, 1.56, 1.01, side * 0.81, 0x38776e)
    const rider = new T.Mesh(
      new T.SphereGeometry(0.135, 10, 8),
      mat('Bilal', 0xac7354),
    )
    rider.position.set(1.56, 1.28, side * 0.81)
    bus.add(rider)
  }
  let mobileState = null,
    previousX = -27
  const cells = []
  for (const side of [-1, 1]) {
    const x = side * 35
    rod(V(x, 0, 11), V(x, 21, 11), 0.24, 0x536463)
    for (let n = 0; n < 3; n++) {
      const angle = (n * 2 * Math.PI) / 3
      box(
        x + Math.cos(angle) * 0.7,
        19,
        11 + Math.sin(angle) * 0.7,
        0.42,
        3,
        0.66,
        0xbac1bb,
        angle,
      )
      rod(
        V(x, 18, 11),
        V(x + Math.cos(angle) * 0.7, 19, 11 + Math.sin(angle) * 0.7),
        0.08,
        0x5b6567,
      )
    }
    const cell = new T.Mesh(
      new T.CircleGeometry(41, 64),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.15,
        color: side < 0 ? 0x49e9b5 : 0xffbe54,
        depthWrite: false,
        depthTest: false,
      }),
    )
    cell.rotation.x = -Math.PI / 2
    cell.position.set(x, 2.25, 11)
    cell.visible = false
    scene.add(cell)
    cells.push(cell)
  }
  const barrier = new T.Mesh(cube, mat('concrete', 0x96948b))
  barrier.scale.set(3, 9, 2)
  barrier.position.set(-16, 4.5, 10)
  barrier.visible = false
  scene.add(barrier)
  scene.add(bus)
  for (let x = -98; x <= 100; x += 11) {
    for (let s of [-1, 1]) {
      box(
        x,
        2.2 + (Math.abs(x) < 34 ? 1.9 : 0),
        bridgeZ + s * 3.32,
        0.12,
        4,
        0.12,
        0x575e56,
      )
      box(
        x + 0.27,
        4.16 + (Math.abs(x) < 34 ? 1.9 : 0),
        bridgeZ + s * 3.32,
        0.72,
        0.14,
        0.24,
        0xb7b39b,
      )
    }
  }
  // Benches, parked skiffs, and people along the stone embankment.
  for (const side of [-1, 1])
    for (let z = -83; z < 92; z += 12) {
      if (Math.abs(z - bridgeZ) < 6) continue
      box(side * 27.7, 0.72, z, 0.61, 0.19, 1.9, 0x916d4d)
      box(side * 28, 0.99, z, 0.12, 0.51, 1.9, 0x967252)
      for (const s of [-1, 1])
        box(side * 27.7, 0.43, z + s * 0.61, 0.19, 0.42, 0.18, 0x5a645e)
      const px = side * (28.5 + rand() * 0.75),
        pz = z + rand() * 4
      box(px, 0.72, pz, 0.32, 0.64, 0.26, 0x566369)
      put(
        ball,
        mats.solid,
        px,
        1.22,
        pz,
        0.245,
        0.37,
        0.18,
        0,
        0,
        0,
        pick([0x965d4a, 0x687e87, 0xb38c62, 0x547768]),
      )
      put(ball, mats.solid, px, 1.7, pz, 0.14, 0.17, 0.14, 0, 0, 0, 0xae8467)
    }
  for (const z of [36, 62, -48]) {
    box(24.3, -0.45, z, 3.2, 0.3, 1.2, 0x83735c)
    for (const s of [-1, 1])
      rod(
        V(22.9, -1.6, z + s * 0.5),
        V(22.9, 0.03, z + s * 0.5),
        0.12,
        0x6a6255,
      )
    put(ball, mats.solid, 21.9, -0.88, z, 1.04, 0.44, 3.1, 0, 0, 0, 0xd0cbb7)
    box(21.9, -0.49, z, 1.52, 0.24, 3.45, 0x8d7964)
    box(21.9, -0.21, z + 0.34, 1.34, 0.43, 1.47, 0xcbbda2)
    rod(V(21.9, -0.4, z - 0.24), V(21.9, 4.7, z - 0.24), 0.047, 0x9c9985)
  }
  // Fade the ends of the grid into wooded ridges instead of bare terrain.
  for(const s of [-1,1]) for(let i=0;i<12;i++){
    put(ball,mat('hill',0xffffff),s*(264+12*Math.sin(i)), -9, -204+i*34,
      46, 20+10*Math.cos(1.5*i),45, 0,0,0,i%2?0x7b9073:0x708770)
    put(ball,mat('hill',0xffffff),s*(52+i*15), -7,-251+8*Math.sin(i),
      35, 16+13*Math.sin(.4*i),36, 0,0,0,0x72886e)
  }
  // Hill silhouettes and the distant skyline.
  for (let i = 0; i < 44; i++) {
    const x = (rand() < 0.5 ? -1 : 1) * (70 + rand() * 345),
      z = -285 - rand() * 175
    put(
      ball,
      mat('hill', 0xffffff),
      x,
      -11,
      z,
      42 + rand() * 62,
      17 + rand() * 36,
      38 + rand() * 35,
      0,
      0,
      0,
      pick([0x748f7d, 0x83967f, 0x7b9280]),
    )
  }
  for (let i = 0; i < 39; i++) {
    let x = (rand() < 0.5 ? -1 : 1) * (42 + rand() * 222)
    building(
      x,
      -165 - rand() * 80,
      7 + rand() * 8,
      7 + rand() * 8,
      15 + rand() * 32,
      6,
    )
  }
  // Water pattern is generated locally. Fine directional ripples break up reflected light.
  const waterTex = texture(
    (g, w, h) => {
      g.fillStyle = '#457875'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 9000; i++) {
        g.strokeStyle =
          rand() < 0.5 ? 'rgba(198,212,182,.19)' : 'rgba(29,68,67,.20)'
        let x = rand() * w,
          y = rand() * h
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + rand() * 17 + 1, y + rand() * 1.6)
        g.stroke()
      }
    },
    512,
    512,
  )
  waterTex.wrapS = waterTex.wrapT = T.RepeatWrapping
  waterTex.repeat.set(1.7, 12)
  const water = new T.Mesh(
    new T.PlaneGeometry(53, 800),
    new T.MeshStandardMaterial({
      map: waterTex,
      roughness: 0.37,
      metalness: 0.15,
      color: 0x95bbcd,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.set(0, -1.08, -100)
  water.receiveShadow = true
  scene.add(water)
  for (let i = 0; i < 60; i++) {
    let z = -145 + rand() * 275,
      x = (rand() - 0.5) * 48
    box(x, -1.04, z, 0.8 + rand() * 1.9, 0.014, 0.05, 0x92aaa0)
  }
  const foliageTiles = []
  const distantCrown = new T.IcosahedronGeometry(1, 0)
  for (const { geo, m, trans, colors } of batches.values()) {
    const mesh = new T.InstancedMesh(geo, m, trans.length)
    trans.forEach((t, i) => {
      mesh.setMatrixAt(i, t)
      if (colors[i] !== null) mesh.setColorAt(i, col.setHex(colors[i]))
    })
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    mesh.matrixWorldAutoUpdate = false
    if (m === mats.leaves) {
      mesh.computeBoundingSphere()
      foliageTiles.push(mesh)
    }
    scene.add(mesh)
  }
  // The route is a schematic overlay above the physical equipment.
  const routePoints = [
    V(...anchors.PC),
    V(...anchors.AP),
    V(...anchors.SW),
    V(...anchors.GW),
    V(...anchors.ONT),
    V(-84, 6, 33.4),
    V(-84, 3, 6),
    V(-60, 3, 6),
    V(...anchors.R1),
    V(-56, 6, -21),
    V(-56, 3, 6),
    V(...anchors.R2),
    V(-27, 4, 6),
    V(29, 4, 6),
    V(52, 4, 6),
    V(...anchors.R3),
    V(...anchors.WEB),
  ]
  const path = new T.CurvePath()
  for (let i = 1; i < routePoints.length; i++)
    path.add(new T.LineCurve3(routePoints[i - 1], routePoints[i]))
  const routeIndex = {
    PC: 0,
    AP: 1,
    SW: 2,
    GW: 3,
    ONT: 4,
    R1: 8,
    R2: 11,
    R3: 15,
    WEB: 16,
    DNS: 8,
  }
  function linkPath(a, b, backup = false) {

    const direct = (ids) => {
      const path = new T.CurvePath()
      const pts = ids.map(id=>typeof id==='string'?V(...anchors[id]):id)
      for (let i=1; i<pts.length; i++)
        if (!pts[i-1].equals(pts[i])) path.add(new T.LineCurve3(pts[i-1],pts[i]))
      return path.curves.length ? path : new T.LineCurve3(pts[0],pts.at(-1))
    }
    if ([a,b].includes('R4')) {
      const peer = a==='R4'?b:a
      const ids = anchors[peer][0]>0 ? ['R4',V(31,4,-120),V(52,4,-120),peer] :
        ['R4',V(-58,4,-118),peer]
      return direct(a==='R4'?ids:ids.reverse())
    }
    if ([a,b].includes('SENSOR') && ![a,b].includes('WEST')) {
      const ids=['SENSOR','WEST','UPF',a==='SENSOR'?b:a]
      return direct(a==='SENSOR'?ids:ids.reverse())
    }
    if ([a,b].includes('BOOTH') && [a,b].includes('TEL')) {
      const ids=['BOOTH','EX','TERM','TEL']
      return direct(a==='BOOTH'?ids:ids.reverse())
    }

    if ([a, b].some((id) => routeIndex[id] === undefined))
      return new T.LineCurve3(V(...anchors[a]), V(...anchors[b]))
    const start = routeIndex[a],
      end = routeIndex[b],
      lo = Math.min(start, end),
      hi = Math.max(start, end)
    const pts = routePoints.slice(lo, hi + 1)
    if (backup && lo <= routeIndex.R1 && hi >= routeIndex.R3) {
      pts.splice(
        routeIndex.R1 - lo + 1,
        routeIndex.R3 - routeIndex.R1 - 1,
        ...hillBends,
      )
    }
    if (start > end) pts.reverse()
    if (a === 'DNS') pts.unshift(V(...anchors.DNS))
    if (b === 'DNS') pts.push(V(...anchors.DNS))
    const link = new T.CurvePath()
    for (let i = 1; i < pts.length; i++)
      link.add(new T.LineCurve3(pts[i - 1], pts[i]))
    return link.curves.length ? link : null
  }
  // Peel back the surface along the service corridor with a depth-independent
  // sectional overlay. Keep the buried infrastructure separate from packet paths.
  const ducts=new T.Group()
  function conduit(points,color,radius){
    const path=new T.CurvePath()
    points.slice(1).forEach((p,i)=>path.add(new T.LineCurve3(points[i],p)))
    const pipe=new T.Mesh(new T.TubeGeometry(path,320,radius,6,false),
      new T.MeshBasicMaterial({color,transparent:true,opacity:.92,depthWrite:false,depthTest:false}))
    pipe.renderOrder=1
    ducts.add(pipe)
  }
  const fibre=[V(-88,.1,33.4),V(-84,-.9,33.4),V(-84,-.9,6),V(-59,-.9,6),
    V(-59,-.9,-21),V(-56,-.9,-21),V(-56,-.9,6),V(-30,-.9,6),
    V(-30,-.9,-4.75),V(-28,-.9,6),V(-26,-3.5,6),V(26,-3.5,6),
    V(32,-.9,6),V(52,-.9,6),V(52,-.9,-16),V(79,-.9,-16),V(79,-.9,-32)]
  conduit(fibre,0x11252d,.36)
  conduit(fibre,0x64d8fe,.17)
  conduit([V(-77,.1,8.8),V(-77,-.9,8.8),V(-77,-.9,2),V(-75,-.9,2)],0xfaa15b,.17)
  ducts.visible=false
  scene.add(ducts)
  const routeMat = new T.MeshBasicMaterial({
    color: 0x8cf3ff,
    transparent: true,
    opacity: 0.58,
    depthTest: false,
  })
  const routeMesh = new T.Mesh(
    new T.TubeGeometry(path, 240, 0.16, 5, false),
    routeMat,
  )
  let bridgeAvailable = true,
    showBackup = false
  const hillPath = new T.CurvePath()
  const hillBends = [V(-58,4,-118),V(...anchors.R4),V(31,4,-120),V(52,4,-120)]
  const hillPoints = [
    ...routePoints.slice(0, routeIndex.R1 + 1),
    ...hillBends,
    ...routePoints.slice(routeIndex.R3),
  ]
  for (let i = 1; i < hillPoints.length; i++)
    hillPath.add(new T.LineCurve3(hillPoints[i - 1], hillPoints[i]))
  const hillTrace = new T.Mesh(
    new T.TubeGeometry(hillPath, 420, 0.19, 5, false),
    routeMat,
  )
  hillTrace.visible = false
  hillTrace.renderOrder = 3
  scene.add(hillTrace)
  routeMesh.renderOrder = 3
  scene.add(routeMesh)
  const soft = new T.Mesh(
    new T.TubeGeometry(path, 200, 0.33, 5, false),
    new T.MeshBasicMaterial({
      color: 0x21b8a2,
      transparent: true,
      opacity: 0.24,
      depthTest: false,
      depthWrite: false,
    }),
  )
  soft.renderOrder = 2
  scene.add(soft)
  const packet = new T.Mesh(
    new T.SphereGeometry(0.65, 12, 8),
    new T.MeshBasicMaterial({ color: 0xe2fff1, depthTest: false }),
  )
  packet.renderOrder = 5
  scene.add(packet)
  const pulseWaves = []
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(1, 0.026, 5, 40, 0.95 * Math.PI),
      new T.MeshBasicMaterial({
        color: 0x72e2c3,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.rotation.z = 0.9
    scene.add(ring)
    pulseWaves.push(ring)
  }
  const layers = {links:true,control:true,data:true,coverage:true,life:true}
  let route = {backbone:true}, vertices = [], showActive = true
  labels.insertAdjacentHTML('beforeend', '<svg class="signal-path" aria-hidden="true"><path stroke="#0b2129" opacity=".8" stroke-width="5"/><path stroke-width="2.6"/><path stroke-width="2"/></svg><span class="fault" hidden>× Bridge</span><span class="fault" hidden>× Hill</span>')
  const overlay = labels.querySelector('.signal-path')
  const faults = labels.querySelectorAll('.fault')
  const packetLabel = document.createElement('span')
  packetLabel.className = 'packet-label'
  packetLabel.hidden = true
  labels.append(packetLabel)
  const marks = [
    ['PC', '01', 'West homes'],
    ['R1', '02', 'Provider yard'],
    ['R2', '03', 'Bridge router'],
    ['WEB', '04', 'East campus'],
  ]
  const markers = marks.map(([id, num, name]) => {
    let b = document.createElement('button')
    b.className = 'map-label'
    b.innerHTML = '<i></i><span>' + num + '</span> ' + name
    b.onclick = () => select(id)
    labels.append(b)
    return { id, b }
  })
  let target = null,
    active = 'PC',
    running = false,
    progress = 0,
    from = 'PC',
    to = 'PC',
    raf = 0,
    alive = true,
    dirty = true,
    last = 0,
    life = 0,
    mode = 'overview',
    visible = true
  let tracked = false,
    wireless = false,
    packetName = '',
    activeLink = null
  controls.addEventListener('change', () => {
    dirty = true
  })
  function resize() {
    let w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  // Limit fill cost only while animating. Pinned views regain native sharpness.
  let movingRatio = fullRatio
  let movingFrames = 0
  let movingTime = 0
  let wasMoving = false
  function adaptResolution(moving, seconds) {
    if (moving && wasMoving && seconds > 0) {
      movingTime += seconds
      if (++movingFrames >= 12) {
        const mean = movingTime / movingFrames
        if (mean > 0.036) movingRatio = Math.max(0.65, movingRatio * 0.82)
        else if (mean < 0.018)
          movingRatio = Math.min(fullRatio, movingRatio * 1.08)
        movingTime = movingFrames = 0
      }
    } else {
      movingTime = movingFrames = 0
    }
    wasMoving = moving
    const ratio = moving ? movingRatio : fullRatio
    if (Math.abs(renderer.getPixelRatio() - ratio) > 0.02) {
      renderer.setPixelRatio(ratio)
      dirty = true
    }
  }
  function focus(id, preset = 'district', immediate = false) {
    tracked = false
    active = id
    mode = preset
    const p = preset==='signal' && activeLink ? activeLink.getPoint(progress) : V(...anchors[id])
    const off =
      id === 'BUS' && preset === 'district'
        ? V(4, 8, 14)
        : preset === 'device'
          ? id === 'BOOTH'
            ? V(1, 1.15, 4.3)
            : id === 'R2'
              ? V(1.2, 1.0, 3.9)
              : ['PC', 'AP', 'SW', 'GW', 'ONT', 'IP1', 'TEL'].includes(id)
                ? V(2.3, 2.3, 3.9)
                : V(9, 7, 12)
          : preset === 'signal' ? V(9,11,14) : preset === 'street'
            ? V(18, 9, 23)
            : preset === 'overhead'
              ? V(0.01, 114, 0.02)
              : V(34, 33, 43)
    target =
      preset === 'overview'
        ? { pos: wide.pos.clone(), target: wide.target.clone() }
        : { pos: p.clone().add(off), target: p }
    if (immediate || reduced) {
      camera.position.copy(target.pos)
      controls.target.copy(target.target)
      target = null
      controls.update()
    }
    dirty = true
  }
  let approach = 1
  function tick(now) {
    if (!alive) return
    raf = requestAnimationFrame(tick)
    if (!visible || document.hidden || host.clientWidth === 0) return
    const seconds = (now - last) / 1000
    adaptResolution(Boolean(target || running), seconds)
    const dt = Math.min(seconds, 0.5)
    last = now
    if (target) {
      const alpha = 1 - Math.exp(-dt * 5)
      camera.position.lerp(target.pos, alpha)
      controls.target.lerp(target.target, alpha)
      controls.update()
      dirty = true
      if (camera.position.distanceTo(target.pos) < 0.035) {
        camera.position.copy(target.pos)
        controls.target.copy(target.target)
        controls.update()
        target = null
      }
    }
    if (running && !reduced && layers.life) {
      life += dt
      if (!mobileState && route.lesson!=="S17") bus.position.x = Math.sin(life * 0.14) * 29
      car.position.x=31-(life*4+5)%62
      car.visible=Math.abs(car.position.x)<30
      waterTex.offset.y = life * 0.0004
      dirty = true
    }
    if (patron.visible && approach < 1) {
      approach = Math.min(1, approach + dt * 1.8)
      patron.position.z = bz + (1 - approach) * 1.65
      patron.position.y = Math.sin(approach * Math.PI * 4) * 0.035
      dirty = true
    }
    if (mobileState?.mobile === 'S10') {
      bus.position.x =
        previousX + (mobileState.x - previousX) * (reduced ? 1 : progress)
      anchors.BUS[0] = bus.position.x
      if (from==="BUS" && activeLink?.v1) activeLink.v1.x=bus.position.x
      if (to==="BUS" && activeLink?.v2) activeLink.v2.x=bus.position.x
    }
    if (!dirty) return
    camera.updateMatrixWorld()
    showActive = route.type==='control' ? layers.control : route.type==='failure' || layers.data
    for (const cell of cells) cell.visible = !!mobileState && layers.coverage
    const markerAt = activeLink
      ? activeLink.getPoint(progress)
      : V(...anchors[from])
    packet.position.copy(markerAt)
    packet.visible = from !== to && !wireless && showActive && route.type !== "failure"
    const closeCamera = camera.position.distanceTo(controls.target) < 25
    packet.scale.setScalar(closeCamera ? 0.14 : 1)
    for (let i = 0; i < pulseWaves.length; i++) {
      const ring = pulseWaves[i],
        phase = (progress + i / 3) % 1
      ring.visible = wireless && showActive
      ring.position.set(...anchors[from])
      ring.scale.setScalar(0.12 + phase * (closeCamera ? 1.7 : 12))
      ring.material.opacity = 0.85 * (1 - phase)
    }
    const homeClose =
      controls.target.distanceTo(V(...anchors.PC)) < 16 &&
      camera.position.distanceTo(controls.target) < 44
    roof.visible = !homeClose
    hutRoof.visible = !(
      controls.target.distanceTo(V(...anchors.R2)) < 5 &&
      camera.position.distanceTo(controls.target) < 12
    )
    for (const { id, top } of rackRoofs)
      top.visible = !(
        controls.target.distanceTo(V(...anchors[id])) < 6 &&
        camera.position.distanceTo(controls.target) < 22
      )
    routeMesh.visible = soft.visible =
      layers.links && route.backbone && bridgeAvailable && camera.position.distanceTo(controls.target) > 24
    hillTrace.visible =
      layers.links && route.backbone && showBackup && camera.position.distanceTo(controls.target) > 24
    const cw = host.clientWidth,
      ch = host.clientHeight,
      close = camera.position.distanceTo(controls.target) < 27
    const projected = markerAt.clone().project(camera)
    let d = ''
    if (showActive && !wireless && activeLink) {
      let connected = false
      for (const point of vertices) {
        const p = point.clone().project(camera)
        if(p.z>1 || p.z< -1){ connected=false; continue }
        d += (connected?'L':'M')+Math.round((p.x+1)*cw/2)+' '+Math.round((1-p.y)*ch/2)
        connected=true
      }
    }
    for (const part of overlay.children) part.setAttribute('d',d)
    faults.forEach((badge,i)=>{
      const p = V(0,5,i?-120:6).project(camera)
      badge.hidden = !(i?route.hillDown:route.down) || p.z>1
      if(!badge.hidden) {
        badge.style.left=(p.x+1)*cw/2+'px'
        badge.style.top=(1-p.y)*ch/2+'px'
      }
    })
    packetLabel.hidden = !showActive || from===to || projected.z > 1 || Math.abs(projected.x)>.97 || Math.abs(projected.y)>.91
    if(packetLabel.textContent!==packetName)packetLabel.textContent = packetName
    packetLabel.style.left = ((projected.x + 1) * cw) / 2 + 'px'
    packetLabel.style.top = ((1 - projected.y) * ch) / 2 + 'px'
    const placed = packetLabel.hidden ? [] : [[(projected.x+1)*cw/2+42,(1-projected.y)*ch/2]]
    for (const { id, b } of markers) {
      const pos = V(...anchors[id])
      pos.y += id === 'R2' ? 10 : 4
      pos.project(camera)
      const x = ((pos.x + 1) * cw) / 2
      let y = ((1 - pos.y) * ch) / 2
      const baseY = y
      if (
        placed.some((a) => Math.abs(a[0] - x) < 103 && Math.abs(a[1] - y) < 29)
      )
        y += 32
      b.style.left = x + 'px'
      b.style.top = y + 'px'
      const hide =
        close || pos.z > 1 || x < 58 || x > cw - 65 || baseY < 62 || y > ch - 54
      b.hidden = hide
      if (!hide) placed.push([x, y])
      b.classList.toggle('active', id === active)
    }
    for (const tile of foliageTiles) {
      // Switch only once the nearest crown in this tile is small on screen.
      const distance =
        camera.position.distanceTo(tile.boundingSphere.center) -
        tile.boundingSphere.radius
      tile.geometry = distance > ch * 0.48 ? distantCrown : ball
    }
    renderer.render(scene, camera)
    dirty = false
    renderer.shadowMap.autoUpdate = false
  }
  raf = requestAnimationFrame(tick)
  return {
    focus,
    layer(key,value){
      layers[key]=value
      if(key==='ducts')ducts.visible=value
      dirty=true
    },
    quality(low){fullRatio=low?.75:Math.min(devicePixelRatio,1.6);movingRatio=fullRatio;dirty=true},
    freeze() {
      target = null
      tracked = false
    },
    hold() {
      running = false
      target = null
    },
    setEvent(e, f, track, descriptor) {
      route = descriptor
      bridgeLED.material.color.setHex(route.down ? 0xff5445 : 0x77ffc4)
      const {backup,color,type,symbol} = route
      if (route.lesson === 'S17') {
        anchors.BUS[0] = bus.position.x = -27
      }
      overlay.dataset.type = type
      overlay.style.color = packetLabel.style.color = packetLabel.style.borderColor = color
      packet.material.color.set(color)
      mobileState = e.state.mobile ? e.state : null
      previousX = mobileState?.previousX ?? -27
      barrier.visible = mobileState?.mobile === 'S10'
      for (const [i, cell] of cells.entries()) {
        cell.visible = !!mobileState
        cell.material.opacity =
          mobileState?.dual || mobileState?.serving === (i ? 'EAST' : 'WEST')
            ? 0.23
            : 0.1
      }
      if (mobileState) anchors.BUS[0] = mobileState.x
      bridgeAvailable = !backup && !route.blocked
      showBackup = backup
      const boothCaller = e.state.voiceLesson === 'S05',
        boothReceiver = e.state.voiceLesson === 'S07'
      if (!patron.visible) approach = reduced ? 1 : 0
      patron.visible =
        (boothCaller || boothReceiver) && e.state.phase !== 'Idle'
      hand.position.y =
        e.protocol === 'DTMF'
          ? 1.83 -
            Math.floor('123456789*0#'.indexOf(e.state.digits.at(-1)) / 3) *
              0.092
          : 1.51
      const lifted =
        (boothCaller && e.state.phase !== 'Idle') ||
        (boothReceiver && e.state.phase === 'Answered')
      receiver.rotation.z = lifted ? -0.55 : 0
      receiver.position.z = bz + (lifted ? 0.12 : -0.32)
      const places = route.lesson==='S05' ? [['BOOTH','Market booth'],['EX','Exchange'],['TERM','East exchange'],['TEL','Bilal']] :
        route.lesson==='S07' ? [['IP1','IP phone'],['MG','Media gateway'],['TERM','East exchange'],['BOOTH','Market booth']] :
        route.lesson==='S06' ? [['IP1','IP phone'],['CTRL','Call control'],['TEL','Bilal'],['R2','Bridge router']] :
        mobileState ? [['A','West homes'],['WEST','West cell'],['EAST','East cell'],mobileState.mobile==='S10'?['BUS','Bilal']:['B','East campus']] :
        route.lesson==='S14' ? [['SENSOR','Crossing'],['UPF','User plane'],['WEST','West cell'],['WEB','Regional app']] :
        [['PC','West homes'],['R1','Provider yard'],backup?['R4','Hill router']:['R2','Bridge router'],['WEB','East campus']]
      markers.forEach((marker,i)=>{
        marker.id=places[i][0]
        marker.b.lastChild.textContent=' '+places[i][1]
        marker.b.onclick=()=>select(marker.id)
      })
      active = e.at
      from = e.at
      to = e.to
      progress = f
      dirty = true
      activeLink = from === to ? null : linkPath(from, to, backup)
      wireless = route.air
      vertices = activeLink?.curves
        ? [activeLink.curves[0].v1,...activeLink.curves.map(line=>line.v2)]
        : activeLink ? [activeLink.v1,activeLink.v2] : []
      packetName = symbol+' '+(e.unit || e.protocol)+'  →  '+to
      if (track)
        focus(
          mobileState?.mobile === 'S10' ? 'BUS' : e.at,
          !mobileState &&
            (e.step === 0 ||
              e.step === 1 ||
              e.step === 13 ||
              (e.step === 7 && e.at === 'R2') ||
              wireless)
            ? 'device'
            : 'district',
        )
      tracked = track && !reduced && e.at !== e.to && mode === 'district'
    },
    frame(f, play) {
      progress = f
      running = play
      dirty = true
      if (tracked && play) {
        const aim =
          mobileState?.mobile === 'S10'
            ? V(previousX + (mobileState.x - previousX) * f, 4, 7)
            : activeLink.getPoint(f)
        target = {
          target: aim,
          pos: aim
            .clone()
            .add(mobileState?.mobile === 'S10' ? V(4, 8, 14) : V(34, 33, 43)),
        }
      }
    },
    show(v) {
      visible = v
      dirty = true
    },
    pose: () => [...camera.position.toArray(), ...controls.target.toArray()],
    dispose() {
      alive = false
      cancelAnimationFrame(raf)
      observer.disconnect()
      controls.dispose()
      renderer.dispose()
    },
    get mode() {
      return mode
    },
  }
}
