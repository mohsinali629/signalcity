import { link, reception, scope } from './wave-model.js'
import './waves.css'
export const waveLabs = {
  S11: [
    'AM and FM radio',
    'Tune three receivers to North Hill Radio and compare the transmitted and recovered signals.',
  ],
  S12: [
    'Why did the link disappear?',
    'Move the transmitter, change the obstacles and restore a working path.',
  ],
}
const $ = (id) => document.getElementById(id)
const options = (id, label, pairs) =>
  '<label>' +
  label +
  '<select id="' +
  id +
  '">' +
  Object.entries(pairs)
    .map(([v, n]) => '<option value="' + v + '">' + n + '</option>')
    .join('') +
  '</select></label>'
const slider = (id, name, min, max, value, unit = '') =>
  '<label>' +
  name +
  ' <output id="' +
  id +
  'Value"></output><input type="range" id="' +
  id +
  '" min="' +
  min +
  '" max="' +
  max +
  '" value="' +
  value +
  '" data-unit="' +
  unit +
  '"></label>'
const check = (id, label, value = false) =>
  '<label><input type="checkbox" id="' +
  id +
  '" ' +
  (value ? 'checked' : '') +
  '> ' +
  label +
  '</label>'
const number = (id) => Number($(id).value)
const buttons = (id, items) =>
  '<div class="wave-buttons">' +
  items
    .map(
      (name, i) => '<button data-' + id + '="' + i + '">' + name + '</button>',
    )
    .join('') +
  '</div>'
function outputs() {
  for (const el of $('waves').querySelectorAll('[type=range]'))
    $(el.id + 'Value').value = el.value + el.dataset.unit
}
function canvas(id) {
  const c = $(id),
    g = c.getContext('2d')
  g.clearRect(0, 0, c.width, c.height)
  g.font = '15px Segoe UI'
  g.lineWidth = 2
  return g
}
function line(g, points, color, dash = []) {
  g.beginPath()
  g.setLineDash(dash)
  g.strokeStyle = color
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
  g.setLineDash([])
}
function label(g, text, x, y, color = '#d5e6df') {
  g.fillStyle = color
  g.fillText(text, x, y)
}
const mint = '#77e5bf',
  amber = '#ffc273',
  red = '#f49784'
function propagation() {
  $('waves').innerHTML =
    '<article><canvas id="ray" width="820" height="340" aria-label="Transmitter and receiver path"></canvas><div id="budget" aria-live="polite"></div><details><summary>How this is calculated</summary><p id="formula"></p></details></article><aside>' +
    options('band', 'Link', {
      wifi: 'Indoor · 2.4 GHz',
      low: 'Indoor · 100 MHz',
      ir: 'Infrared · 940 nm',
      dish: 'Rooftop · 18 GHz',
      roof: 'Rooftop · 900 MHz',
    }) +
    options('wall', 'Obstacle', {
      clear: 'Clear path',
      solid: 'Opaque concrete',
      door: 'Open door',
      glass: 'Window',
    }) +
    slider('angle', 'Receiver offset', 0, 60, 0, '°') +
    slider('position', 'Transmitter position', 0, 7, 0, ' m') +
    check('reflection', 'Allow ceiling reflection') +
    slider('height', 'Mast elevation', 6, 22, 10, ' m') +
    slider('rain', 'Rain loss at 18 GHz', 0, 25, 0, ' dB') +
    check('gain', 'Directional dishes · 20 dBi each', true) +
    '<button class="primary" id="repair">Restore clear path</button></aside>'
  function draw() {
    const band = $('band').value,
      outdoor = ['dish', 'roof'].includes(band),
      ir = band === 'ir'
    for (const k of ['height', 'rain', 'gain'])
      $(k).parentNode.hidden = !outdoor
    $('position').parentNode.hidden = outdoor
    $('reflection').parentNode.hidden = !ir
    for (const opt of $('wall').options)
      opt.disabled = outdoor && ['door', 'glass'].includes(opt.value)
    if (outdoor && $('wall').selectedOptions[0].disabled)
      $('wall').value = 'solid'
    const settings = {
      band,
      wall: $('wall').value,
      angle: number('angle'),
      height: number('height'),
      position: number('position'),
      rain: number('rain'),
      gain: $('gain').checked,
      reflection: $('reflection').checked,
    }
    const r = link(settings),
      g = canvas('ray'),
      x = outdoor ? 88 : 88 + settings.position * 64,
      y = outdoor ? 285 - settings.height * 10 : 177
    outputs()
    const status = r.connected ? 'Connected' : 'Disconnected'
    label(
      g,
      outdoor
        ? 'ROOFTOP LINK  /  1 km'
        : ir
          ? 'INVISIBLE INFRARED  /  DIRECTED BEAM'
          : 'ROOM  /  RADIO',
      24,
      30,
    )
    label(g, status, 665, 30, r.connected ? mint : red)
    g.fillStyle = '#39494b'
    g.fillRect(0, 285, 820, 6)
    if (outdoor) {
      for (const tx of [88, 728]) {
        g.fillRect(tx - 49, 240, 98, 45)
        g.fillRect(tx - 3, y, 6, 245 - y)
      }
      const radius = 10 * r.fresnel
      g.beginPath()
      g.ellipse(408, y, 320, radius, 0, 0, Math.PI * 2)
      g.strokeStyle = amber
      g.setLineDash([6, 5])
      g.stroke()
      g.setLineDash([])
      label(
        g,
        'First Fresnel radius ' + r.fresnel.toFixed(1) + ' m',
        290,
        318,
        amber,
      )
    } else {
      g.fillRect(48, 56, 724, 4)
      label(g, r.length + ' m separation', 347, 318)
    }
    if (settings.wall !== 'clear') {
      g.fillStyle = settings.wall === 'glass' ? '#628a99' : '#7c7971'
      g.fillRect(
        399,
        outdoor ? 165 : 60,
        18,
        outdoor ? 120 : settings.wall === 'door' ? 55 : 225,
      )
      if (settings.wall === 'door') label(g, 'Open door', 368, 102)
    }
    const color = r.connected ? mint : red
    line(
      g,
      [
        [x, y],
        [r.blocked ? 399 : 728, y],
      ],
      color,
    )
    if (r.blocked) {
      label(g, '×', 397, y - 6, red)
      if (!ir)
        line(
          g,
          [
            [418, y],
            [728, y],
          ],
          color,
          [4, 6],
        )
    }
    if (r.bounce)
      line(
        g,
        [
          [x, y],
          [376, 53],
          [728, y],
        ],
        amber,
        [5, 4],
      )
    for (const [px, name] of [
      [x, 'TX'],
      [728, 'RX'],
    ]) {
      g.fillStyle = '#93b4bc'
      g.fillRect(px - 10, y - 14, 20, 28)
      label(g, name, px - 11, y + 38)
    }
    const angle = (settings.angle * Math.PI) / 180
    line(
      g,
      [
        [728, y],
        [728 - 42 * Math.cos(angle), y - 42 * Math.sin(angle)],
      ],
      amber,
    )
    const reason = ir
      ? r.bounce
        ? 'Reflected path'
        : r.blocked
          ? 'Opaque wall blocks direct beam'
          : settings.angle > 15
            ? 'Outside 15° field of view'
            : 'Inside field of view'
      : outdoor
        ? r.obstruction
          ? 'Fresnel clearance impaired'
          : 'Clearance sufficient'
        : 'Material loss ' + r.extra + ' dB'
    $('budget').innerHTML =
      '<strong>' +
      status +
      '</strong> · ' +
      (ir ? '940 nm' : (r.lambda * 1000).toFixed(1) + ' mm') +
      ' · ' +
      (r.margin === null
        ? 'No optical path'
        : 'Margin ' + r.margin.toFixed(1) + ' dB') +
      '<p>' +
      reason +
      '</p>'
    $('formula').textContent = ir
      ? 'Illustrative optical margin = 16 − 20 log₁₀(distance / 5 m) − 0.4 × angle. Glass costs 3 dB. A ceiling bounce costs 8 dB and requires at most 12° offset. The drawing exaggerates the angles.'
      : 'Wavelength = 300 / frequency in MHz, in metres. Free-space loss = 32.45 + 20 log₁₀(km) + 20 log₁₀(MHz). Received power = ' +
        r.tx +
        ' + 2 × ' +
        r.antenna +
        ' − ' +
        r.loss.toFixed(2) +
        ' − ' +
        r.extra.toFixed(1) +
        ' − ' +
        r.aiming.toFixed(1) +
        ' = ' +
        r.power.toFixed(2) +
        ' dBm. Threshold ' +
        r.threshold +
        ' dBm. Illustrative losses. The rooftop model uses 60% first-zone clearance. Microwaves are radio waves. Frequency changes wavelength, while propagation speed in air stays approximately constant.'
  }
  $('waves').oninput = draw
  $('repair').onclick = () => {
    $('wall').value = 'clear'
    $('angle').value = 0
    $('gain').checked = true
    $('rain').value = 0
    draw()
  }
  draw()
}
function radio() {
  $('waves').innerHTML =
    '<article><div class="wave-strip"><b>North Hill Radio</b><button class="outline" id="listen">Play audio</button><button class="outline" id="freeze">Freeze scope</button></div>' +
    buttons('monitor', ['Clean source', 'AM receiver', 'FM receiver']) +
    '<canvas id="scope" width="820" height="370" aria-label="Source, carrier, modulated and recovered signal"></canvas><canvas id="air" width="820" height="112" aria-label="Broadcast antenna and three independently tuned receivers"></canvas><div id="reception" aria-live="polite"></div><details><summary>Illustrative receiver audio · transcript and method</summary><p>This is Signal City Radio, live from North Hill. The bridge bus is crossing the river. Meet us at River Park for music at sunset.</p><p>Sunset is an original instrumental. The carrier is slowed for display. AM scales amplitude, FM accumulates phase. The listening model filters the local track, adds interference and reduces output when detuned. Clean and matched profiles share the same source level. The AM envelope folds when modulation exceeds 100%. FM noise grows below the illustrative threshold.</p></details></article><aside>' +
    options('track', 'Studio programme', {
      studio: 'North Hill · speech',
      sunset: 'Sunset · music',
    }) +
    buttons('receiver', ['Home', 'Bus', 'Portable']) +
    check('power', 'Receiver on', true) +
    slider('tuning', 'Tuning offset', -10, 10, 0) +
    slider('noise', 'Interference', 0, 100, 10, '%') +
    slider('distance', 'Distance', 1, 100, 15, ' km') +
    check('hill', 'Hill in the path') +
    check('broadcast-filter', 'Broadcast filters · AM 3.4 / FM 9.4 kHz') +
    slider('depth', 'AM depth', 10, 150, 70, '%') +
    slider('sweep', 'Scope speed', 1, 10, 4, '×') +
    slider('volume', 'Volume', 0, 100, 30, '%') +
    '<button class="outline" id="retune">Tune to station</button></aside>'
  const receivers = ['Home', 'Bus', 'Portable'].map((name) => ({
    name,
    on: true,
    offset: 0,
    mode: 'AM',
  }))
  let current = 0,
    monitor = 1,
    running = false,
    frozen = false,
    clock = 0,
    last = 0,
    frame,
    context,
    node,
    gain,
    source,
    output,
    disposed = false,
    version = 0,
    position = 0,
    origin = 0
  const rx = () => receivers[current]
  function channel(r) {
    return reception({
      ...r,
      noise: number('noise'),
      distance: number('distance'),
      hill: $('hill').checked,
      preset: $('broadcast-filter').checked,
    })
  }
  function stop() {
    if (node) {
      position =
        (position + context.currentTime - origin) % node.buffer.duration
      node.stop()
      node.disconnect()
      node = null
    }
  }
  function play() {
    stop()
    if (!running || !source) return
    const data = monitor === 0 ? source : output
    const buffer = context.createBuffer(1, data.length, 22050)
    buffer.copyToChannel(data, 0)
    node = context.createBufferSource()
    node.buffer = buffer
    node.loop = true
    node.connect(gain)
    origin = context.currentTime
    node.start(0, position % buffer.duration)
  }
  function update() {
    outputs()
    const r = rx(),
      ch = channel(r)
    document
      .querySelectorAll('[data-receiver]')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)))
    document
      .querySelectorAll('[data-monitor]')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === monitor)))
    const am = r.mode === 'AM',
      depth = number('depth') / 100
    $('tuningValue').value = am
      ? 1000 + r.offset * 10 + ' kHz'
      : (100 + r.offset * 0.2).toFixed(1) + ' MHz'
    $('reception').textContent =
      r.name +
      ' · ' +
      r.mode +
      ' · ' +
      (!r.on
        ? 'Off'
        : !ch.locked
          ? 'No lock'
          : ch.staticLevel > 0.3
            ? 'Noisy reception'
            : 'Locked') +
      ' · ' +
      (am && depth > 1 ? 'Overmodulated · ' : '') +
      'Filter → demodulator → speaker'
    if (!source) return
    output = new Float32Array(source.length)
    let filtered = 0,
      seed = 127
    const alpha = 1 - Math.exp((-2 * Math.PI * ch.cutoff) / 22050)
    for (let i = 0; i < source.length && ch.locked; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const sample = am
        ? (Math.abs(1 + depth * source[i]) - 1) / depth
        : source[i]
      filtered += alpha * (sample - filtered)
      output[i] = Math.max(
        -1,
        Math.min(
          1,
          filtered * Math.min(1, ch.strength * 2) +
            ch.staticLevel * (seed / 2147483648 - 1) * 0.46,
        ),
      )
    }
    play()
    draw()
  }
  async function load() {
    const ticket = ++version
    stop()
    source = null
    position = 0
    try {
      const audio = await fetch('./' + $('track').value + '.wav')
      const offline = new OfflineAudioContext(1, 1, 22050)
      const decoded = await offline.decodeAudioData(await audio.arrayBuffer())
      if (disposed || ticket !== version) return
      source = decoded.getChannelData(0)
      let peak = 0.001
      for (const value of source) peak = Math.max(peak, Math.abs(value))
      for (let i = 0; i < source.length; i++) source[i] /= peak
      update()
    } catch {
      if (!disposed)
        $('reception').textContent =
          'Audio unavailable · choose another programme'
    }
  }
  function draw() {
    if (!source) return
    const g = canvas('scope'),
      start = (Math.floor(clock / 512) * 512 + 6000) % source.length
    const samples = Array.from(
      { length: 512 },
      (_, i) => source[(start + i) % source.length],
    )
    const mode = rx().mode,
      s = scope(samples, mode, number('depth') / 100)
    const waves = [
      samples,
      s.carrier,
      s.modulated,
      samples.map((_, i) => output[(start + i) % source.length]),
    ]
    waves.forEach((data, j) => {
      const y = 49 + j * 91
      line(
        g,
        [
          [126, y],
          [805, y],
        ],
        '#354a4b',
      )
      label(
        g,
        ['Studio', 'Carrier', mode + ' signal', 'Recovered'][j],
        9,
        y + 4,
      )
      const plot = (a, c) =>
        line(
          g,
          a.map((v, i) => [126 + i * 1.32, y - v * (j === 2 ? 16 : 35)]),
          c,
        )
      plot(data, j === 2 ? '#99bfff' : mint)
      if (j === 2 && mode === 'AM') {
        plot(s.envelope, amber)
        plot(
          s.envelope.map((v) => -v),
          amber,
        )
      }
      if (j === 2 && mode === 'FM')
        for (const i of s.cycles)
          line(
            g,
            [
              [126 + i * 1.32, y + 26],
              [126 + i * 1.32, y + 34],
            ],
            amber,
          )
    })
    const x = 126 + (clock % 512) * 1.32
    line(
      g,
      [
        [x, 4],
        [x, 362],
      ],
      '#f2dfae',
      [3, 4],
    )
    const a = canvas('air')
    label(a, 'North Hill', 12, 99)
    line(
      a,
      [
        [30, 73],
        [49, 11],
        [68, 73],
        [30, 73],
      ],
      mint,
    )
    for (let i = 0; i < 5; i++) {
      a.beginPath()
      a.arc(49, 11, 15 + i * 27 + (clock % 27), 0, 1.1)
      a.strokeStyle = '#528e80'
      a.stroke()
    }
    receivers.forEach((r, i) => {
      const x = 226 + i * 192
      label(a, r.name, x, 42)
      label(
        a,
        r.mode +
          ' · ' +
          (!r.on ? 'Off' : channel(r).locked ? 'Locked' : 'No lock'),
        x,
        69,
        channel(r).locked ? mint : amber,
      )
    })
  }
  function animate(now) {
    if (disposed) return
    if (!frozen && now - last > 32) {
      clock += Math.min(80, now - last) * number('sweep') * 0.04
      last = now
      draw()
    }
    frame = requestAnimationFrame(animate)
  }
  function mute() {
    running = false
    stop()
    $('listen').textContent = 'Play audio'
  }
  $('listen').onclick = async () => {
    if (running) return mute()
    if (!context) {
      context = new AudioContext()
      gain = context.createGain()
      gain.connect(context.destination)
    }
    await context.resume()
    if (disposed) return
    gain.gain.value = number('volume') / 100
    running = true
    $('listen').textContent = 'Mute audio'
    play()
  }
  $('freeze').onclick = () => {
    frozen = !frozen
    $('freeze').textContent = frozen ? 'Resume scope' : 'Freeze scope'
  }
  $('retune').onclick = () => {
    rx().offset = 0
    rx().on = true
    $('power').checked = true
    $('tuning').value = 0
    update()
  }
  $('waves').oninput = (ev) => {
    if (ev.target.id === 'track') return load()
    outputs()
    if (ev.target.id === 'volume') {
      if (gain)
        gain.gain.setTargetAtTime(
          number('volume') / 100,
          context.currentTime,
          0.012,
        )
      return
    }
    if (ev.target.id === 'sweep') return
    rx().on = $('power').checked
    rx().offset = number('tuning')
    update()
  }
  $('waves')
    .querySelectorAll('[data-monitor]')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          monitor = i
          if (i) rx().mode = i === 1 ? 'AM' : 'FM'
          update()
        }),
    )
  $('waves')
    .querySelectorAll('[data-receiver]')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          current = i
          monitor = rx().mode === 'AM' ? 1 : 2
          $('power').checked = rx().on
          $('tuning').value = rx().offset
          update()
        }),
    )
  function hide() {
    if (document.hidden) mute()
  }
  document.addEventListener('visibilitychange', hide)
  update()
  load()
  frame = requestAnimationFrame(animate)
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange', hide)
    stop()
    context?.close()
  }
}
let cleanup
export function openWaves(id) {
  cleanup?.()
  cleanup = null
  const active = !!waveLabs[id]
  $('waves').hidden = !active
  $('waves').oninput = null
  $('waves').replaceChildren()
  for (const el of document.querySelectorAll(
    '.workgrid,.trace,#experiment,.rail',
  ))
    el.hidden = active
  document.querySelector('.shell').classList.toggle('wave-layout', active)
  if (active) cleanup = id === 'S11' ? radio() : propagation()
}
