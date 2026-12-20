import './style.css'
import {practice, delayLab} from './practice.js'
import {
  serviceLabs,
  serviceTrace,
  edgeDelay,
  trunk,
  metrics,
} from './services.js'
import { classroom } from './classroom.js'
import { waveLabs, openWaves } from './waves.js'
import { mobileLabs, mobileTrace, mobileNodes } from './mobile.js'
devices.SENSOR = ['Crossing sensor','Bridge corridor','Sensor and sign','Display only','Counts vehicles locally and shows the application response. No vehicle controls.']
let policy = { margin: 3, trigger: 400 }
for (const [id, [name, district, role]] of Object.entries(mobileNodes))
  devices[id] = [name, district, role, 'Mobile network', role]

import { icons, icon } from './icons.js'
import { steps, devices, terms, scenarios } from './content.js'
import { voiceLabs, callTrace, releaseCall } from './voice.js'
import { handset, clearHandset, quiet } from './handset.js'
import { labs as networkLabs, networkTrace } from './network-labs.js'
import { simulate as searchTrace, boundary } from './engine.js'
import { createCity, anchors } from './city.js'
import { describePath } from './paths.js'

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (ch) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        ch
      ],
  )
const pad = (n) => String(n).padStart(2, '0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const labs = { ...serviceLabs, ...networkLabs, ...voiceLabs, ...mobileLabs }
let config = {}
let lesson = 'S01'
const simulate = (q, variant) =>
  lesson === 'S01'
    ? searchTrace(q, variant)
    : serviceLabs[lesson]
      ? serviceTrace(lesson, variant,config.limit)
      : voiceLabs[lesson]
        ? callTrace(lesson, variant)
        : mobileLabs[lesson]
          ? mobileTrace(lesson, variant, policy)
          : networkTrace(lesson, variant, q, config)
const catalogue = () =>
  voiceLabs[lesson]
    ? [...new Set(events.map((v) => v.step))].map((i) => [
        i === lastStep()
          ? 'Hang up and release'
          : events.find((v) => v.step === i)?.state.phase === 'Failed'
            ? 'Call unsuccessful'
            : voiceLabs[lesson].stops[i],
      ])
    : lesson === 'S01'
      ? steps
      : labs[lesson].stops
          .slice(0, mobileLabs[lesson] ? lastStep() + 1 : undefined)
          .map((title) => [title])
const originalTitle = $('h1').textContent,
  originalSummary = $('.intro p').textContent
$('#lesson').onchange = (ev) => {
  pause()
  config = {}
  policy={margin:3,trigger:400}
  lesson = ev.target.value
  $('#investigation').hidden = true
  $('#investigation').dataset.run = ''
  openWaves(lesson)
  refreshSkills()
  city?.show(!waveLabs[lesson] && view === 'city')
  if (waveLabs[lesson]) {
    $('h1').textContent = waveLabs[lesson][0]
    $('.intro p').textContent = waveLabs[lesson][1]
    return
  }
  $('h1').textContent = labs[lesson]?.title ?? originalTitle
  $('.intro p').textContent = labs[lesson]?.summary ?? originalSummary
  $('.small-tag').textContent = lesson
  lastTrace = ''
  reset(labs[lesson] ? Object.keys(labs[lesson].variants)[0] : 'cold')
}
let query = 'River Park opening hours',
  scenario = 'cold',
  events = simulate(query, scenario)
let cursor = 0,
  mode = 'step',
  playing = false,
  started = false,
  settled = false,
  elapsed = 0,
  lastTime = 0,
  speed = 1
let following = !reduced,
  view = 'city',
  city = null,
  expanded = false,
  filter = 'All',
  engineering = false
let pinned = null,
  activeModal = '',
  lastGuide = '',
  lastTrace = '',
  failureGPU = false
const e = () => events[cursor],
  lastStep = () => events.at(-1).step
const indices = () =>
  events.map((x, i) => (x.step === e().step ? i : -1)).filter((i) => i >= 0)
const span = () => Math.max(4300, indices().length * 600)
function bind(id, fn) {
  document.getElementById(id).onclick = fn
}
function facts(obj) {
  return (
    '<dl class="facts">' +
    Object.entries(obj)
      .map(([k, v]) => '<dt>' + escape(k) + '</dt><dd>' + escape(v) + '</dd>')
      .join('') +
    '</dl>'
  )
}
function deviceButton(id) {
  const d = devices[id]
  return (
    '<button class="guide-device" data-inspect="' +
    id +
    '"><span class="device-symbol">' +
    icon(
      id === 'PC' ? 'laptop' : id === 'WEB' || id === 'DNS' ? 'rack' : 'cpu',
    ) +
    '</span><span><b>' +
    d[0] +
    '</b><small>' +
    escape(d[3]) +
    '</small></span>' +
    icon('right') +
    '</button>'
  )
}
function showDialog(title, content, key) {
  pause()
  activeModal = key
  $('#modal-title').textContent = title
  $('#modal-content').innerHTML = content
  if (!$('#drawer').open) $('#drawer').showModal()
}
function dismiss() {
  if ($('#drawer').open) $('#drawer').close()
  pinned = null
  activeModal = ''
  markNav()
}
let mobileAudio = false
const speech = new Audio('./caller.wav')
speech.loop = true
speech.volume = 0.25
function syncMobileAudio() {
  if (mobileAudio && playing && e().state.mobile && e().state.voice)
    speech.play().catch(() => {})
  else speech.pause()
}
function pause() {
  speech.pause()
  quiet()
  playing = false
  city?.hold()
  renderControls()
}
function seek(i, track = true) {
  cursor = Math.max(0, Math.min(i, events.length - 1))
  city?.setEvent(
    e(),
    0,
    track && following,
    describePath(lesson, scenario, e()),
  )
  render()
}
function position(i, track = true) {
  if (!started) events = simulate(query, scenario)
  pause()
  cursor = i
  const sub = indices()
  elapsed = (sub.indexOf(i) / sub.length) * span()
  settled = false
  started = true
  seek(i, track)
}
function previous() {
  if (e().step === 0) return
  const previousStep = e().step - 1
  position(events.findLastIndex((v) => v.step === previousStep))
  settled = true
  elapsed = span()
  city?.frame(1, false)
  render()
}
function startAt(step) {
  if (step < 0 || step > lastStep()) return
  if (!started) {
    events = simulate(query, scenario)
  }
  started = true
  settled = false
  elapsed = 0
  lastTime = performance.now()
  playing = true
  seek(events.findIndex((x) => x.step === step))
}
function advance() {
  if (playing) return
  if (!started) {
    startAt(0)
    return
  }
  if (e().step === lastStep() && settled) {
    settings()
    return
  }
  startAt(Math.min(lastStep(), e().step + 1))
}
function togglePlay() {
  if (playing) {
    pause()
    return
  }
  if (!started || settled) {
    startAt(!started ? 0 : e().step === lastStep() ? 0 : e().step + 1)
    return
  }
  lastTime = performance.now()
  playing = true
  renderControls()
}
function reset(nextScenario = scenario) {
  speech.pause()
  speech.currentTime = 0
  clearHandset()
  if (serviceLabs[lesson]) $('#investigation').dataset.run = ''
  scenario = nextScenario
  playing = false
  started = false
  settled = false
  cursor = 0
  elapsed = 0
  events = simulate(query, scenario)
  filter = 'All'
  const initial = voiceLabs[lesson]
    ? { ...e(), state: { ...e().state, phase: 'Idle' }, to: e().at }
    : e()
  city?.setEvent(
    initial,
    0,
    following,
    describePath(lesson, scenario, initial),
  )
  if (following)
    city?.focus(
      mobileLabs[lesson] ? e().at : voiceLabs[lesson] ? e().at : 'PC',
      mobileLabs[lesson]
        ? 'district'
        : voiceLabs[lesson]
          ? 'device'
          : 'overview',
    )
  lastGuide = ''
  render()
}
function explore() {
  pause()
  following = false
  city?.freeze()
  setView('city')
  renderControls()
}
function tick(now) {
  if (playing) {
    elapsed += Math.max(0, now - lastTime) * speed
    lastTime = now
    const group = indices(),
      portion = Math.min(1, elapsed / span()),
      sub = Math.min(group.length - 1, Math.floor(portion * group.length))
    if (cursor !== group[sub]) seek(group[sub])
    city?.frame(portion === 1 ? 1 : portion * group.length - sub, true)
    if (portion === 1) {
      settled = true
      playing = false
      city?.frame(1, false)
      if (mode === 'watch' && e().step < lastStep()) startAt(e().step + 1)
      else render()
    }
  }
  requestAnimationFrame(tick)
}
function renderControls() {
  syncMobileAudio()
  $('#play').innerHTML = icon(playing ? 'pause' : 'play')
  $('#play').setAttribute(
    'aria-label',
    playing ? 'Pause lesson' : 'Play lesson',
  )
  $('#back').disabled = e().step === 0
  $('#next').disabled = playing || e().step === lastStep()
  $('#step-mode').classList.toggle('chosen', mode === 'step')
  $('#watch-mode').classList.toggle('chosen', mode === 'watch')
  $('#step-mode').setAttribute('aria-pressed', String(mode === 'step'))
  $('#watch-mode').setAttribute('aria-pressed', String(mode === 'watch'))
  $('#follow').setAttribute('aria-pressed', String(following))
  $('#follow').title = following
    ? 'Disable automatic camera movement'
    : 'Resume camera follow'
  if ($('#lab-next') && labs[lesson]) {
    const nextAction =
      {
        S02: [
          'Join Wi-Fi',
          'Request a lease',
          'Test the printer',
          'Test campus delivery',
          'Set wrong gateway',
          'Restore gateway',
        ],
        S03: [
          'Inspect access link',
          'Send test packet',
          'Cut bridge fibre',
          'Converge routes',
          'Disable hill crossing',
          'Restore links',
        ],
        S04: labs.S04.stops,
      }[lesson] ?? labs[lesson].stops
    $('#lab-next').textContent = playing
      ? 'Pause'
      : !started
        ? nextAction[0]
        : settled && e().step === lastStep()
          ? 'Restart lesson'
          : (nextAction[e().step + 1] ?? 'Replay step')
  }
  if ($('#guide-main')) {
    $('#guide-main').disabled = playing && mode === 'step'
    $('#guide-main').innerHTML =
      (playing && mode === 'watch'
        ? 'Pause lesson'
        : !started
          ? query.toLowerCase().includes('river park')
            ? 'Search for River Park'
            : 'Run local search'
          : e().state.error
            ? 'Repair and restart'
            : e().step === 13
              ? 'Compare a warm run'
              : 'Next step') + icon('arrow')
  }
}
function mobileChart() {
  if (lesson !== 'S10') return ''
  const readings = events
    .slice(0, cursor + 1)
    .filter((v) => v.protocol === 'Measurement')
  const line = (key, color) =>
    '<polyline fill="none" stroke="' +
    color +
    '" stroke-width="2" points="' +
    readings
      .map(
        (v) =>
          (v.state.x + 27) * 4 + ',' + Math.min(86, (-v.state[key] - 50) * 0.9),
      )
      .join(' ') +
    '"/>'
  return (
    '<div class="meter"><small>West · mint / East · amber · dBm</small><svg viewBox="0 0 216 88" width="100%"><path d="M0 54H216" stroke="#bd7770" stroke-dasharray="4 3"/>' +
    line('west', '#73e6be') +
    line('east', '#ffc173') +
    '</svg><small>0–54 m · gap below −110 dBm</small></div>'
  )
}
function renderInvestigation() {
  const panel = $('#investigation')
  panel.hidden = false
  if (panel.dataset.run === scenario && panel.dataset.lesson === lesson) return
  panel.dataset.lesson = lesson
  panel.dataset.run = scenario
  const rows = Object.entries(labs[lesson].variants).map(([key, name]) => {
    const run = serviceTrace(lesson, key,config.limit)
    if (lesson === 'S17') return [name, ...Object.values(run.at(-1).fields)]
    if (lesson === 'S14') {
      const d = edgeDelay(key)
      return [
        name,
        ...[d.transmission, d.propagation, d.queue, d.processing, d.total].map(
          (n) => n.toFixed(2) + ' ms',
        ),
      ]
    }
    if (lesson === 'S13')
      return [
        name,
        run.findLast((v) => v.step === 2).fields['Trunk Mbit/s'] + ' Mbit/s',
        run.find((v) => v.step === 4).fields.Rebuffer,
      ]
    if (lesson === 'S15') return [name, ...Object.values(run.at(-1).fields)]
    return [
      name,
      run.find((v) => v.step === 2).fields.Video,
      run.find((v) => v.step === 4).fields.New,
    ]
  })
  const headers = {
    S13: ['Profile', 'Trunk input', 'First stall'],
    S14: [
      'Application',
      'Transmission',
      'Propagation',
      'Queue',
      'Compute',
      'Total',
    ],
    S15: ['Policy', 'Offered', 'Delivered', 'Dropped', 'Queued'],
    S16: ['Controller', 'Video route', 'New session'],
    S17: ['Scenario', 'Call gaps', 'Search', 'Input', 'Min. buffer'],
  }[lesson]
  panel.innerHTML =
    '<h2>Compare runs</h2><div class="table-scroll"><table class="trace-table"><thead><tr>' +
    headers.map((v) => '<th>' + v + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (row, i) =>
          '<tr class="' +
          (i === Object.keys(labs[lesson].variants).indexOf(scenario)
            ? 'selected'
            : '') +
          '">' +
          row
            .map(
              (v, j) =>
                '<td>' +
                (j
                  ? escape(v)
                  : '<button data-run="' + i + '">' + escape(v) + '</button>') +
                '</td>',
            )
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div>'
  panel.querySelectorAll('[data-run]').forEach(
    (b) =>
      (b.onclick = () => {
        const k = Object.keys(labs[lesson].variants)[+b.dataset.run]
        panel.dataset.run = ''
        reset(k)
        mode = 'watch'
        startAt(0)
      }),
  )
  if (lesson === 'S17') {
    panel.insertAdjacentHTML(
      'beforeend',
      '<h3>Match-day investigation · seed 517</h3><p>Keep the call connected and the match playing. Record a trace event, one observed value with units, your fix and a limitation.</p><form id="report"><input required placeholder="Event ID" aria-label="Event ID"><input required placeholder="Metric with units" aria-label="Metric with units"><input required placeholder="Proposed fix" aria-label="Proposed fix"><input required placeholder="Limitation" aria-label="Limitation"><button class="outline">Check evidence</button><output></output></form>',
    )
    $('#report').onsubmit = (ev) => {
      ev.preventDefault()
      const [id, value, fix, limit] = [
        ...$('#report').querySelectorAll('input'),
      ].map((i) => i.value.trim())
      const observed = started ? events.slice(0, cursor + 1) : []
      const checks = [
        observed.some((v) => v.id === id.toUpperCase()),
        observed.some((v) =>
          Object.values(v.fields).some(
            (f) => String(f) === value && /ms|Mbit|kbit/.test(value),
          ),
        ),
        fix.length >= 8,
        limit.length >= 8,
      ]
      $('#report output').textContent =
        checks.filter(Boolean).length +
        '/4 evidence items · ' +
        ['event', 'metric', 'fix', 'limitation']
          .filter((_, i) => !checks[i])
          .map((s) => 'Review ' + s)
          .join(' · ') +
        ' · Instructor assesses reasoning.'
    }
  }
}
function networkGuide() {
  const ev = e(),
    lab = labs[lesson]
  $('#guide-content').innerHTML =
    '<div class="guide-meta"><span class="eyebrow">STEP ' +
    pad(ev.step + 1) +
    ' / ' +
    (mobileLabs[lesson] ? lastStep() + 1 : lab.stops.length) +
    '</span></div><h3>' +
    escape(
      mobileLabs[lesson] &&
        ev.fields.Outcome &&
        ev.fields.Outcome !== 'Completed'
        ? ev.fields.Outcome
        : lab.stops[ev.step],
    ) +
    '</h3><p>' +
    escape(started ? ev.action : lab.summary) +
    '</p>' +
    mobileChart() +
    deviceButton(ev.at) +
    (started
      ? facts(ev.fields)
      : '<div class="note">' + escape(lab.question) + '</div>') +
    '<button class="text-link" id="lab-config">' +
    escape(lab.variants[scenario]) +
    ' · Change</button>'
  $('#guide-action').innerHTML =
    '<button class="primary" id="lab-next"></button>'
  if (mobileLabs[lesson]) {
    const sound = document.createElement('button')
    sound.className = 'outline'
    sound.textContent = mobileAudio ? 'Mute voice' : 'Enable voice'
    sound.onclick = () => {
      mobileAudio = !mobileAudio
      syncMobileAudio()
      sound.textContent = mobileAudio ? 'Mute voice' : 'Enable voice'
    }
    $('#guide-content').append(sound)
  }
  bind('lab-config', settings)
  bind('lab-next', () =>
    playing ? pause() : settled && ev.step === lastStep() ? reset() : advance(),
  )
  renderControls()
}
function guide() {
  if (voiceLabs[lesson])
    return handset({
      id: lesson,
      condition: scenario,
      event: e(),
      events,
      started,
      playing,
      go: position,
      reset: () => reset(),
      settings,
      title: labs[lesson].title,
      facts,
      hang: () => {
        const prior = e(),
          end = prior.step + 1
        const release = releaseCall(lesson, prior, end, cursor + 1)
        events = [...events.slice(0, cursor + 1), ...release]
        position(events.length - 1)
        settled = true
        render()
      },
    })
  if (labs[lesson]) return networkGuide()
  const ev = e(),
    s = ev.step,
    info =
      (scenario === 'backup' || e().state.via === 'R4') && s === 7
        ? [
            'Over the hill',
            'North hill',
            'The bridge span is down. Inspect R4 to see its next hop towards campus.',
            'R4',
          ]
        : steps[s],
    id = started ? ev.at : info[3]
  const key = [cursor, started, scenario, engineering].join('|')
  if (key !== lastGuide) {
    lastGuide = key
    let desc = info[2]
    if (ev.state.error)
      desc =
        ev.state.error + ' Repair the resolver to try the same search again.'
    else if (ev.protocol === 'Cache')
      desc =
        ev.action + '. The browser still needs a response from the service.'
    else if (engineering)
      desc =
        ev.action +
        '. ' +
        Object.entries(ev.fields)
          .slice(0, 3)
          .map(([k, v]) => k + ' = ' + v)
          .join(' · ')
    const decision =
      ev.step === 7
        ? events
            .slice(0, cursor + 1)
            .findLast((v) => v.step === 7 && ['R2', 'R4'].includes(v.at))
        : null
    const example = decision
      ? '<div class="guide-evidence"><strong>' +
        escape(decision.fields['Matched prefix']) +
        '</strong> → ' +
        escape(decision.fields['Next hop']) +
        '<br>' +
        decision.at +
        ' · TTL ' +
        decision.fields['TTL in'] +
        ' → ' +
        decision.fields['TTL out'] +
        ' <button class="text-link" data-inspect="' +
        decision.at +
        '">Inspect</button></div>'
      : ''
    let below =
      s === 0
        ? '<div class="query-wrap"><label class="cap" for="query">SEARCH QUERY</label><div class="inputwrap">' +
          icon('search') +
          '<input id="query" maxlength="160" autocomplete="off" value="' +
          escape(query) +
          '" ' +
          (started ? 'readonly' : '') +
          '></div></div>'
        : example
    if (s > 0 && s < 13) {
      below +=
        '<div class="guide-evidence"><span class="cap">CURRENT EVENT</span><br><strong>' +
        ev.id +
        '</strong> · ' +
        escape(ev.action) +
        '</div>'
      if (s === 5 && ['cold', 'expired', 'loss'].includes(scenario)) {
        const completed = events
          .slice(0, cursor + 1)
          .filter(
            (v) => v.step === 5 && v.at === 'DNS' && v.protocol === 'DNS',
          ).length
        below +=
          '<div class="dns-path" aria-label="Simulated DNS referrals">' +
          ['Root', '.example', 'Authority']
            .map(
              (n, i) =>
                '<span class="' +
                (i < completed ? 'visited' : '') +
                '">' +
                n +
                '</span>',
            )
            .join(' → ') +
          '</div>'
      }
    }
    if (s === 13) {
      below =
        '<div class="result-list" aria-label="Local search results">' +
        (ev.state.results.length
          ? ev.state.results
              .map(
                (r) =>
                  '<div class="result"><small>' +
                  escape(r.site) +
                  '</small><br><b>' +
                  escape(r.title) +
                  '</b><p>' +
                  escape(r.snippet) +
                  '</p></div>',
              )
              .join('')
          : '<p>No matching documents in the local index.</p>') +
        '</div>'
    }
    $('#guide-content').innerHTML =
      '<div class="guide-meta"><span class="eyebrow">STEP ' +
      pad(s + 1) +
      ' / 14</span><span class="location">' +
      icon('pin') +
      escape(devices[id][1]) +
      '</span></div><h3>' +
      escape(info[0]) +
      '</h3><p>' +
      escape(desc) +
      '</p><hr><div class="cap">FOCUSED DEVICE</div>' +
      deviceButton(id) +
      below
    $('#guide-action').innerHTML =
      '<button class="primary" id="guide-main"></button>'
    if ($('#query')) {
      $('#query').oninput = (ev) => {
        query = ev.target.value
        renderControls()
      }
      $('#query').onkeydown = (ev) => {
        if (ev.key === 'Enter' && !started) startAt(0)
      }
    }
    bind('guide-main', () => {
      if (playing && mode === 'watch') {
        pause()
        return
      }
      if (e().state.error) {
        reset('cold')
        return
      }
      if (e().step === 13) {
        reset('warm')
        startAt(0)
        return
      }
      advance()
    })
  }
  renderControls()
}
function timeline() {
  $('#step-count').textContent =
    'Step ' + pad(e().step + 1) + ' of ' + catalogue().length
  $('#timeline').innerHTML = catalogue()
    .map(
      ([title], i) =>
        '<button ' +
        (i > lastStep() ? 'disabled' : '') +
        ' data-step="' +
        i +
        '" title="' +
        pad(i + 1) +
        ' · ' +
        escape(title) +
        '" aria-label="Go to step ' +
        (i + 1) +
        ', ' +
        escape(title) +
        '" ' +
        (i === e().step ? 'aria-current="step"' : '') +
        ' class="' +
        (i === e().step ? 'current' : i < e().step ? 'past' : '') +
        '"></button>',
    )
    .join('')
}
function trace() {
  const key = [cursor, expanded, filter, started, scenario].join('|')
  if (key === lastTrace) return
  lastTrace = key
  const available = started ? events.slice(0, cursor + 1) : []
  $('#trace-count').textContent =
    available.length + ' event' + (available.length === 1 ? '' : 's')
  $('#expand-trace').innerHTML =
    (expanded ? 'Collapse' : 'Expand') + icon('down')
  let rows = available
    .map((v, i) => [v, i])
    .filter(([v]) => filter === 'All' || v.protocol === filter)
  if (!expanded) rows = rows.slice(-1)
  const filters = expanded
    ? '<div class="filters"><label>Protocol <select id="protocol">' +
      ['All', ...new Set(events.map((v) => v.protocol))]
        .map(
          (p) =>
            '<option ' +
            (p === filter ? 'selected' : '') +
            '>' +
            p +
            '</option>',
        )
        .join('') +
      '</select></label><button class="outline" id="one-event" ' +
      (cursor >= events.length - 1 ? 'disabled' : '') +
      '>Next event</button>' +
      (lesson==='S01' && events.some(v=>v.unit==='SYN-1') ? '<button id="packet-hop" class="outline">Follow SYN-1</button>' : '')+
      '<button class="text-btn" id="export">Export CSV</button></div>'
    : ''
  $('#trace-body').innerHTML =
    filters +
    '<div class="table-scroll"><table class="trace-table"><thead><tr><th>EVENT</th><th>SIM TIME</th><th>PROTOCOL</th><th>DEVICE</th><th>ACTION</th></tr></thead><tbody>' +
    (rows.length
      ? rows
          .map(
            ([v, i]) =>
              '<tr class="' +
              (i === cursor ? 'selected' : '') +
              '"><td>' +
              v.id +
              '</td><td>' +
              v.timeMs.toFixed(2) +
              ' ms</td><td><span class="proto">' +
              v.protocol +
              '</span></td><td>' +
              v.at +
              '</td><td><button data-event="' +
              i +
              '">' +
              escape(v.action) +
              '</button></td></tr>',
          )
          .join('')
      : '<tr><td>—</td><td>0.00 ms</td><td>—</td><td>PC</td><td>' +
        (started ? 'No matching events' : 'Ready to begin') +
        '</td></tr>') +
    '</tbody></table></div>'
  if (expanded) {
    $('#protocol').onchange = (ev) => {
      filter = ev.target.value
      trace()
    }
    bind('one-event', () =>
      position(started ? Math.min(cursor + 1, events.length - 1) : 0),
    )
    if ($('#packet-hop')) bind('packet-hop',()=>{
      const next=events.findIndex((v,i)=>v.unit==='SYN-1' && i>cursor)
      position(next<0?events.findIndex(v=>v.unit==='SYN-1'):next)
      city?.focus(e().at,'device')
    })
    bind('export', () =>
      download(
        'signal-city-trace.csv',
        [
          'event,sim_ms,step,protocol,device,action',
          ...available.map((v) =>
            [
              v.id,
              v.timeMs,
              v.step + 1,
              v.protocol,
              v.at,
              '"' + v.action.replaceAll('"', '""') + '"',
            ].join(','),
          ),
        ].join('\n'),
        'text/csv',
      ),
    )
  }
}
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const dp = {
  PC: [55, 117],
  PR: [175, 53],
  R4: [447, 51],
  AP: [115, 117],
  SW: [175, 117],
  GW: [238, 117],
  ONT: [299, 117],
  R1: [370, 117],
  DNS: [370, 52],
  R2: [447, 117],
  R3: [523, 117],
  WEB: [595, 117],
}
const links = [
  ['PC', 'AP'],
  ['AP', 'SW'],
  ['SW', 'GW'],
  ['GW', 'ONT'],
  ['ONT', 'R1'],
  ['R1', 'DNS'],
  ['R1', 'R2'],
  ['R2', 'R3'],
  ['R3', 'WEB'],
]
function diagram() {
  if (serviceLabs[lesson]) {
    const via = e().state.via
    const edges =
      lesson === 'S14'
        ? [
            ['SENSOR', 'WEST'],
            ['WEST', 'UPF'],
            ['UPF', scenario === 'remote' ? 'WEB' : 'R1'],
          ]
        : [
            ['WEB', 'R3'],
            ['R3', via],
            [via, 'R1'],
            ['R1', 'GW'],
            ['GW', 'PC'],
          ]
    if (lesson === 'S17' && describePath(lesson,scenario,e()).down) {
      if(via==='R4') edges.push(['R3','R2'])
    }
    if (lesson === 'S17')
      edges.push(
        ['WEST', 'BUS'],
        ['R1', 'WEST'],
        ['IMS', 'R1'],
        ['MEDIA', 'R3'],
      )
    if (lesson === 'S16') edges.push(['CTRL', 'R1'])
    const pos = {
      WEB: [590, 95],
      R3: [492, 95],
      R2: [385, 95],
      R4: [385, 43],
      R1: [270, 95],
      GW: [175, 95],
      PC: [70, 95],
      SENSOR: [69,158], BUS: [69, 158],
      WEST: [177, 158],
      UPF: [370, 158],
      CTRL: [270, 42],
      IMS: [270, 42],
      MEDIA: [492, 42],
    }
    const names = {
      PC: 'West homes',
      WEB: 'Service',
      SENSOR: 'Crossing', BUS: 'Bilal’s bus',
      WEST: 'West cell',
      CTRL: 'Controller',
      MEDIA: 'Media relay',
    }
    $('#diagram').innerHTML =
      '<svg class="route-diagram" viewBox="0 0 650 215">' +
      edges
        .map(
          ([a, b]) =>
            '<line x1="' +
            pos[a][0] +
            '" y1="' +
            pos[a][1] +
            '" x2="' +
            pos[b][0] +
            '" y2="' +
            pos[b][1] +
            '" stroke="' +
            (b==='R2' && a==='R3' && describePath(lesson,scenario,e()).down ? '#ff907c" stroke-dasharray="3 6' :
             a === e().at || b === e().at ? '#8ee9b6' : '#547d72') +
            '" stroke-width="2"/>',
        )
        .join('') +
      [...new Set(edges.flat())]
        .map(
          (id) =>
            '<g class="node" role="button" tabindex="0" data-inspect="' +
            id +
            '" transform="translate(' +
            pos[id].join(' ') +
            ')"><rect x="-39" y="-14" rx="5" width="78" height="28" fill="' +
            (id === e().at ? '#38745e' : '#233c36') +
            '"/><text y="4">' +
            (names[id] || id) +
            '</text></g>',
        )
        .join('') +
      '</svg>'
    return
  }

  if (mobileLabs[lesson]) {
    const state = e().state
    const nodes =
      lesson === 'S10'
        ? ['WEST', 'BUS', 'EAST', 'SGW']
        : state.radio === 'LTE'
          ? [
              'A',
              'WEST',
              'SGW',
              'PGW',
              'MEDIA',
              'EAST',
              'B',
              'MME',
              'HSS',
              'IMS',
            ]
          : ['A', 'WEST', 'UPF', 'MEDIA', 'EAST', 'B', 'AMF', 'SMF', 'IMS']
    const coords = Object.fromEntries(
      nodes.map((id, i) => [id, [50 + (i % 7) * 90, i < 7 ? 85 : 155]]),
    )
    const edge = (a, b, control) =>
      '<line x1="' +
      coords[a][0] +
      '" y1="' +
      coords[a][1] +
      '" x2="' +
      coords[b][0] +
      '" y2="' +
      coords[b][1] +
      '" stroke="' +
      (control ? '#eeb974' : '#77dcb2') +
      '" ' +
      (control ? 'stroke-dasharray="4 4"' : '') +
      '/>'
    const paths = events.filter(
      (v) => v.protocol === 'RTP' && v.fields.Direction === 'Outbound',
    )
    const edges =
      lesson === 'S10'
        ? ['WEST', 'EAST']
            .filter((n) => state.dual || n === state.serving)
            .map((n) => edge(n, 'BUS', false) + edge(n, 'SGW', true))
            .join('')
        : paths
            .map((v) =>
              coords[v.at] && coords[v.to] ? edge(v.at, v.to, false) : '',
            )
            .join('') +
          nodes
            .filter((n) => ['IMS', 'MME', 'HSS', 'AMF', 'SMF'].includes(n))
            .map((n) => edge(n, 'WEST', true))
            .join('')
    $('#diagram').innerHTML =
      '<svg class="route-diagram" viewBox="0 0 650 205">' +
      edges +
      nodes
        .map(
          (id) =>
            '<g tabindex="0" role="button" class="node" data-inspect="' +
            id +
            '" transform="translate(' +
            coords[id].join(' ') +
            ')"><rect x="-33" y="-16" width="66" height="32" rx="5" stroke="' +
            (e().at === id ? '#78efbe' : '#658880') +
            '" fill="#193530"/><text y="4">' +
            id +
            '</text></g>',
        )
        .join('') +
      '</svg>'
    return
  }

  if (voiceLabs[lesson]) {
    const pairs =
      lesson === 'S05'
        ? [
            ['BOOTH', 'EX'],
            ['EX', 'TERM'],
            ['TERM', 'TEL'],
          ]
        : lesson === 'S06'
          ? [
              ['IP1', 'CTRL'],
              ['CTRL', 'TEL'],
              ['IP1', 'TEL'],
            ]
          : [
              ['IP1', 'CTRL'],
              ['CTRL', 'TERM'],
              ['TERM', 'BOOTH'],
              ['IP1', 'MG'],
              ['MG', 'TERM'],
            ]
    const ids = [...new Set(pairs.flat())],
      coords = Object.fromEntries(
        ids.map((id, i) => [
          id,
          [60 + i * 125, id === 'MG' ? 155 : id === 'CTRL' ? 55 : 100],
        ]),
      )
    $('#diagram').innerHTML =
      '<svg class="route-diagram" viewBox="0 0 650 205">' +
      pairs
        .map(
          ([a, b]) =>
            '<line x1="' +
            coords[a][0] +
            '" y1="' +
            coords[a][1] +
            '" x2="' +
            coords[b][0] +
            '" y2="' +
            coords[b][1] +
            '" stroke="#66ac91"/>',
        )
        .join('') +
      ids
        .map(
          (id) =>
            '<g role="button" tabindex="0" class="node" data-inspect="' +
            id +
            '" transform="translate(' +
            coords[id].join(' ') +
            ')"><rect x="-42" y="-14" width="84" height="28" rx="5" fill="#24433a"/><text y="4">' +
            id +
            '</text><text y="32">' +
            devices[id][0] +
            '</text></g>',
        )
        .join('') +
      '</svg>'
    return
  }
  let current = e().at
  $('#diagram').innerHTML =
    '<svg class="route-diagram" viewBox="0 0 650 196" role="group" aria-label="Interactive network topology"><defs><pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#476159"/></pattern></defs><rect width="650" height="196" fill="url(#grid)"/>' +
    links
      .concat(
        lesson === 'S03' || scenario === 'backup' || e().state.via === 'R4'
          ? [
              ['R1', 'R4'],
              ['R4', 'R3'],
            ]
          : lesson === 'S02'
            ? [['SW', 'PR']]
            : [],
      )
      .map(
        ([a, b]) =>
          '<line x1="' +
          dp[a][0] +
          '" y1="' +
          dp[a][1] +
          '" x2="' +
          dp[b][0] +
          '" y2="' +
          dp[b][1] +
          '" stroke="' +
          ((a === 'R2' &&
            b === 'R3' &&
            (scenario === 'backup' ||
              e().state.via === 'R4' ||
              e().fields['Bridge span'] === 'Down')) ||
          (a === 'R4' && b === 'R3' && e().fields['Hill span'] === 'Down')
            ? '#ef927b" stroke-dasharray="4 4'
            : a === current || b === current
              ? '#79e4bc'
              : '#4a6d65') +
          '" stroke-width="2"/>',
      )
      .join('') +
    Object.entries(dp)
      .filter(
        ([id]) =>
          (id !== 'R4' && id !== 'PR') ||
          (id === 'R4' &&
            (lesson === 'S03' ||
              scenario === 'backup' ||
              e().state.via === 'R4')) ||
          (id === 'PR' && lesson === 'S02'),
      )
      .map(
        ([id, [x, y]]) =>
          '<g tabindex="0" role="button" aria-label="Inspect ' +
          devices[id][0] +
          '" data-inspect="' +
          id +
          '" class="node" transform="translate(' +
          x +
          ' ' +
          y +
          ')"><rect x="-18" y="-14" width="36" height="28" rx="5" fill="' +
          (id === current ? '#325b48' : '#233530') +
          '" stroke="' +
          (id === current ? '#91edc8' : '#657e74') +
          '"/><text y="4">' +
          id +
          '</text><text y="32">' +
          {
            PR: 'Printer',
            R4: 'Hill',
            PC: 'Laptop',
            AP: 'Wi-Fi',
            SW: 'Switch',
            GW: 'Gateway',
            ONT: 'Optical',
            R1: 'Provider',
            R2: 'Bridge',
            R3: 'Campus',
            WEB: 'Service',
            DNS: 'Resolver',
          }[id] +
          '</text></g>',
      )
      .join('') +
    '</svg>'
}
function mini() {
  const event = e(), r = describePath(lesson,scenario,event)
  const point = id => {
    const [x,,z] = anchors[id]
    return [Math.round(68 + .6*(id==='BUS'?event.state.x??-27:x)),Math.round(32+z*.22)]
  }
  const line = (ids, color, dash='') => '<polyline points="'+ids.map(point).join(' ')+'" stroke="'+color+'" fill="none" stroke-width="2" stroke-dasharray="'+dash+'"/>'
  let ids = r.backbone ? ['PC','ONT','R1',...(r.blocked ? [] : [r.backup?'R4':'R2','R3','WEB'])] :
    ({S02:['PC','AP','SW','PR'],S05:['BOOTH','EX','TERM','TEL'],S06:['IP1','TEL'],
      S07:['IP1','MG','TERM','BOOTH'],S10:event.state.serving==='None'?['BUS']:['BUS',event.state.serving,'SGW'],
      S14:['SENSOR','WEST','UPF',scenario==='remote'?'WEB':'R1']})[lesson] ??
    ['A','WEST',event.state.radio==='LTE'?'SGW':'UPF','MEDIA','EAST','B']
  const [x,y] = point(event.at)
  if(lesson==='S10' && event.state.serving==='None') {
    $('#minimap').innerHTML = '<text x="8" y="32" fill="#ff9986">× Call dropped</text>'
    $('#district-caption').textContent='Bilal’s bus'
    $('.scene-info .live').textContent='× CALL DROPPED'
    return
  }
  $('#minimap').innerHTML =
    '<defs><pattern id="mgrid" width="13" height="10" patternUnits="userSpaceOnUse"><rect width="11" height="8" rx="1" fill="#354843"/></pattern></defs><rect width="135" height="55" fill="url(#mgrid)"/><path d="M68 0V55" stroke="#285260" stroke-width="17"/>'+
    line(ids,'#83d5cd')+(r.down ? line(['R2','R3'],'#ff907c','3 4')+'<path d="M70 28l9 9m0 -9l-9 9" stroke="#ff907c" stroke-width="2"/>':'')+
    (started && (!r.backbone || !r.backup || event.at==='R4' || event.to==='R4') ? line([event.at,event.to],r.color,r.type==='control'?'3 3':''):'')+
    ids.map(id=>'<circle cx="'+point(id)[0]+'" cy="'+point(id)[1]+'" r="2" fill="#d7f7df"/>').join('')+
    '<circle cx="'+x+'" cy="'+y+'" r="5" fill="none" stroke="'+r.color+'"/>'
  if(view==='city'){
    const tag = $('.scene-info .live')
    tag.textContent = started ? r.symbol+' '+r.name.toUpperCase()+' · '+event.protocol : '● LIVE VIEW'
    tag.style.color = started ? r.color : ''
    $('#district-caption').textContent = started ?
      (event.at===event.to ? devices[event.at]?.[0] || event.at : event.at+' → '+event.to) +
      (r.blocked ? ' · No crossing' : r.backup ? ' · Hill route' : '') :
      (devices[event.at]?.[1] || 'Riverside district')
  }
}
function markNav() {
  const selected =
    activeModal === 'devices'
      ? 'devices'
      : activeModal === 'notes'
        ? 'notes'
        : view === 'city'
          ? 'lab'
          : 'topology'
  $$('[data-nav]').forEach((b) =>
    b.classList.toggle('active', b.dataset.nav === selected),
  )
}
function setView(v) {
  view = failureGPU ? 'topology' : v
  $('#diagram').hidden = view !== 'topology'
  $('#scene').hidden = view !== 'city'
  $('#labels').hidden = view !== 'city'
  city?.show(view === 'city')
  $$('[data-view]').forEach((b) => {
    b.classList.toggle('chosen', b.dataset.view === view)
    b.setAttribute('aria-pressed', String(b.dataset.view === view))
  })
  $('#district-caption').textContent =
    view === 'city'
      ? 'Riverside district'
      : failureGPU
        ? 'Network topology · 3D unavailable'
        : 'Network topology'
  $('#follow').disabled = view !== 'city'
  $('#preset').disabled = view !== 'city'
  if (view === 'topology'){
    $('.scene-info .live').textContent='LOGICAL VIEW'
    diagram()
  }
  else mini()
  markNav()
}
function inspector(id) {
  const device = devices[id]
  if (!device) return
  if (labs[lesson]) {
    const recent = started
      ? events.slice(0, cursor + 1).findLast((v) => v.at === id)
      : null
    showDialog(
      device[0],
      '<p>' +
        escape(device[4]) +
        '</p>' +
        (recent
          ? '<h3>' + escape(recent.action) + '</h3>' + facts(recent.fields)
          : '<p>No event at this device yet.</p>') +
        '<button class="outline" id="focus-network">Focus device</button> <button class="outline" id="active-return">Return to active event</button>',
      'inspect',
    )
    bind('active-return',()=>{dismiss();city?.focus(e().at,'district')})
    bind('focus-network', () => {
      dismiss()
      setView('city')
      city?.focus(id, 'device')
    })
    return
  }
  pinned = id
  const history = started ? events.slice(0, cursor + 1) : [],
    decision = history.findLast(
      (v) => v.at === id && v.unit === 'SYN-1' && v.fields['Matched prefix'],
    ),
    recent = history.findLast((v) => v.at === id)
  const selected = started && e().at === id ? e() : recent
  showDialog(
    device[0],
    '<div class="eyebrow mint">' +
      id +
      ' / ' +
      escape(device[2].toUpperCase()) +
      '</div><p>' +
      escape(device[4]) +
      '</p>' +
      facts({
        District: device[1],
        'Interface address': device[3],
        Status: 'Online in teaching model',
      }) +
      (selected
        ? '<h3>' +
          escape(selected.action) +
          '</h3><span class="mono">' +
          selected.id +
          ' · ' +
          selected.protocol +
          ' · ' +
          selected.timeMs +
          ' ms</span>' +
          facts(selected.fields) + (selected.unit==='SYN-1' ?
          '<h3>Inside the marked packet</h3><div class="pdu">Link · OSI 2 · local frame<div>Internet · OSI 3 · IPv4 · TTL '+
          (selected.fields['TTL out']??selected.fields.TTL)+'<div>Transport · OSI 4 · TCP SYN<div>Application · no search data yet</div></div></div></div><p>Each router replaces the local frame and decrements TTL before forwarding.</p>' : '')
        : '<p>No event recorded at this device yet.</p>') +
      (decision && selected !== decision
        ? '<h3>Marked SYN forwarding decision</h3>' + facts(decision.fields)
        : '') +
      (id === 'GW'
        ? '<h3>Translation table</h3>' +
          facts({
            UDP: e().state.udp || 'Empty',
            TCP: e().state.tcp || 'Empty',
          })
        : '') +
      (id === 'SW'
        ? '<h3>Learned ports</h3>' + facts(e().state.switching)
        : '') +
      (id === 'PC'
        ? '<h3>Endpoint state</h3>' +
          facts({
            'Gateway MAC': e().state.arp || 'Unresolved',
            'DNS lifetime': e().state.dnsLifetime + ' s',
            Connection: e().state.connection,
            Protected: e().state.secure ? 'Yes' : 'No',
          })
        : '') +
      (id === 'R2' && !decision
        ? '<div class="note">The marked connection request reaches R2 in step 08.</div>'
        : '') +
      '<div class="modal-buttons"><button class="outline" id="focus-device">Focus device</button><button class="outline" id="return-event">Return to active event</button></div>',
    'inspect',
  )
  bind('focus-device', () => {
    dismiss()
    setView('city')
    city?.focus(id, 'device')
  })
  bind('return-event', () => {
    dismiss()
    city?.focus(e().at, 'district')
  })
}
function listDevices() {
  showDialog(
    'Device directory',
    '<input class="filter" id="device-search" aria-label="Find a device" placeholder="Find a device or address"><div class="device-list" id="device-list"></div>',
    'devices',
  )
  const update = () => {
    $('#device-list').innerHTML =
      Object.entries(devices)
        .filter(([id, d]) =>
          (id + ' ' + d.join(' '))
            .toLowerCase()
            .includes($('#device-search').value.toLowerCase()),
        )
        .map(([id]) => deviceButton(id))
        .join('') || '<p>No matching devices.</p>'
  }
  $('#device-search').oninput = update
  update()
  markNav()
}
function settings() {
  if (labs[lesson]) {
    const lab = labs[lesson]
    const controls = {
      S02:[['host','Laptop host number',20,2,254],['mask','LAN prefix length',24,24,27],['wrong','Unassigned gateway for the failure test',254,2,254]],
      S03:[['main','Cost per bridge link',10,1,100],['north','Cost per hill link',20,1,100]],
      S15:[['limit','Queue capacity in kbit',160,4,1000]]
    }[lesson] || []
    const comparison =
      lesson === 'S04'
        ? '<h3>Same query, two streams</h3><table class="trace-table"><tr><th>Profile</th><th>Map delivery</th><th>Bytes</th></tr>' +
          Object.entries(lab.variants)
            .map(([k, v]) => {
              const end = networkTrace(lesson, k, query).at(-1).fields
              return (
                '<tr><td>' +
                v +
                '</td><td>' +
                end['Map released'] +
                '</td><td>' +
                end['Delivered bytes'] +
                '</td></tr>'
              )
            })
            .join('') +
          '</table>'
        : ''
    showDialog(
      'Scenario settings',
      '<label for="scenario">' +
        (lab.prompt ?? 'Mobile service profile') +
        '</label><br><select id="scenario">' +
        Object.entries(lab.variants)
          .map(
            ([k, v]) =>
              '<option value="' +
              k +
              '" ' +
              (k === scenario ? 'selected' : '') +
              '>' +
              v +
              '</option>',
          )
          .join('') +
        '</select>' +
        (lesson === 'S04'
          ? '<label for="new-query">Local query</label><input class="filter" id="new-query" maxlength="160" value="' +
            escape(query) +
            '">'
          : '') +
        (lesson === 'S10'
          ? '<p>Connected-mode policy · illustrative</p><label>Margin (dB) <select id="margin">' +
            [1, 3, 6]
              .map(
                (v) =>
                  '<option ' +
                  (policy.margin === v ? 'selected' : '') +
                  '>' +
                  v +
                  '</option>',
              )
              .join('') +
            '</select></label> <label>Trigger (ms) <select id="trigger">' +
            [200, 400, 600]
              .map(
                (v) =>
                  '<option ' +
                  (policy.trigger === v ? 'selected' : '') +
                  '>' +
                  v +
                  '</option>',
              )
              .join('') +
            '</select></label><p>Both cells below −110 dBm interrupt speech. After 600 ms without coverage the call drops.</p>'
          : '') +
        (controls.length ? '<fieldset id="config"><legend>Simulated configuration</legend>'+
          controls.map(([k,name,value,min,max])=>'<label>'+name+'<input type="number" required min="'+min+'" max="'+max+'" id="cfg-'+k+'" value="'+(config[k]??value)+'"></label>').join('')+
          '<output id="preview"></output><button id="defaults" class="text-btn">Restore defaults</button></fieldset>':'')+
        comparison +
        '<p class="note">' +
        escape(lab.question) +
        '</p><button class="primary" id="apply">Apply and restart</button>',
      'settings',
    )
    const delta = document.createElement('details')
    delta.innerHTML='<summary>Compare with current run · first difference</summary><div></div>'
    $('#apply').before(delta)
    function compare(){
      const a=simulate(query,scenario), b=simulate(query,$('#scenario').value)
      const ix=Array.from({length:Math.max(a.length,b.length)},(_,i)=>i).findIndex(i=>{
        const key=v=>JSON.stringify([v?.protocol,v?.timeMs,v?.action,v?.fields,v?.at,v?.to])
        return key(a[i])!==key(b[i])
      })
      const entry=(ev,name)=>'<article><b>'+escape(name)+'</b><p>'+escape(ev?.action??'End of trace')+'</p>'+facts(ev?.fields??{})+'</article>'
      delta.lastChild.innerHTML=ix<0?'Same trace for the current settings. Change the profile to compare.':'Event '+(ix+1)+' · same input and applied settings<div class="delta">'+entry(a[ix],lab.variants[scenario])+entry(b[ix],lab.variants[$('#scenario').value])+'</div>'
    }
    delta.ontoggle=()=>{if(delta.open)compare()}
    $('#scenario').addEventListener('change',()=>{if(delta.open)compare()})
    const inputs = ()=>Object.fromEntries(controls.map(([k])=>[k,Number($('#cfg-'+k).value)]))
    if(controls.length){
      const preview = ()=>{
        const c=inputs(),variant=$('#scenario').value
        try{
          if($('#config input:invalid')) throw Error()
          const trace=lesson==='S15'?serviceTrace(lesson,variant,c.limit):networkTrace(lesson,variant,query,c)
          const f=trace.at(-1).fields
          $('#preview').textContent=lesson==='S15'?'Dropped '+f.dropped+' · queued '+f.queued :
            lesson==='S02'?f.Address || trace.find(e=>e.action==='Offer').fields.Address+'/'+c.mask+' · printer .30 · router .1' :
            'Initial path '+trace[0].fields['Preferred path']+' · cost via R2 / R4 = '+2*c.main+' / '+2*c.north+' · ties use R2'
          $('#apply').disabled=false
        }catch{
          $('#preview').textContent=lesson==='S02'?'Choose two distinct hosts inside the subnet. Reserve .1, .30, network and broadcast.':'Enter whole numbers in range.'
          $('#apply').disabled=true
        }
      }
      $('#config').oninput=$('#scenario').onchange=preview
      bind('defaults',()=>{for(const [key,,value] of controls) $('#cfg-'+key).value=value;preview()})
      preview()
    }
    bind('apply', () => {
      config=inputs()
      const variant = $('#scenario').value
      if (lesson === 'S10')
        policy = {
          margin: Number($('#margin').value),
          trigger: Number($('#trigger').value),
        }
      if ($('#new-query')) query = $('#new-query').value
      dismiss()
      reset(variant)
    })
    return
  }
  showDialog(
    'Scenario settings',
    '<div class="cap">S01 / WEB SEARCH</div><p>Change one starting condition and rerun the same search. Each run uses the same fictional network.</p><label for="scenario">Starting condition</label><br><select id="scenario">' +
      Object.entries(scenarios)
        .map(
          ([id, n]) =>
            '<option value="' +
            id +
            '" ' +
            (id === scenario ? 'selected' : '') +
            '>' +
            n +
            '</option>',
        )
        .join('') +
      '</select><label class="cap" for="new-query" style="display:block">SEARCH QUERY</label><input class="filter" id="new-query" maxlength="160" value="' +
      escape(query) +
      '"><label><input type="checkbox" id="eng" ' +
      (engineering ? 'checked' : '') +
      '> Engineering explanations</label><div class="note" id="compare"></div><div class="modal-buttons"><button class="primary" id="apply">Apply and restart ' +
      icon('replay') +
      '</button></div>',
    'settings',
  )
  const comparison = () => {
    const s = $('#scenario').value
    const base = simulate(query, 'cold'),
      other = simulate(query, s)
    const d = base.findIndex(
      (x, i) =>
        x.action !== other[i]?.action ||
        JSON.stringify(x.fields) !== JSON.stringify(other[i]?.fields),
    )
    $('#compare').textContent =
      s === 'cold'
        ? 'Baseline: empty name and neighbour caches, a fresh connection and an available resolver.'
        : 'Cold start: ' +
          base.length +
          ' events. ' +
          scenarios[s] +
          ': ' +
          other.length +
          ' events. First changed event: ' +
          (d >= 0 ? other[d]?.id + ' · ' + other[d]?.action : 'none') +
          '.'
  }
  $('#scenario').onchange = comparison
  comparison()
  bind('apply', () => {
    query = $('#new-query').value
    engineering = $('#eng').checked
    const value = $('#scenario').value
    dismiss()
    reset(value)
  })
}
function notes() {
  if (labs[lesson]) {
    const lab = labs[lesson]
    showDialog(
      lab.title,
      '<h3>Prediction</h3><p>' +
        lab.question +
        '</p><details><summary>Check your reasoning</summary><p>' +
        lab.answer +
        '</p></details><h3>Evidence worksheet</h3><p>Run each starting condition. Record the first changed event, its device and fields, and the final delivery outcome.</p><table class="trace-table"><tr><th>Condition</th><th>Observation</th></tr>' +
        Object.values(lab.variants)
          .map((v) => '<tr><td>' + v + '</td><td>____________</td></tr>')
          .join('') +
        '</table><button class="outline" id="print">Print worksheet</button>',
      'notes',
    )
    bind('print', () => window.print())
    return
  }
  showDialog(
    'Field notes',
    '<div class="eyebrow mint">S01 / INSTRUCTOR NOTES</div><h3>Trace a web search</h3><p>Identify the first local hop, explain R2’s next-hop decision, and distinguish a cached address from a cached page.</p><h3>Check your prediction</h3><p>Whose hardware address does the laptop request to reach the remote resolver?</p><div class="modal-buttons"><button class="outline" data-answer="gw">Gateway</button><button class="outline" data-answer="server">Search server</button></div><div id="answer1"></div><p>With only DNS warm, does the service still receive a search request?</p><div class="modal-buttons"><button class="outline" data-answer="yes">Yes</button><button class="outline" data-answer="no">No</button></div><div id="answer2"></div><h3>Glossary and references</h3><input id="term-search" class="filter" aria-label="Filter glossary" placeholder="Find a concept"><div id="terms"></div><h3>Model assumptions</h3><p>Distances are compressed. Times and link rates are illustrative. Wi-Fi association, the IPv4 lease and core adjacencies are preconfigured. TLS identity checks, packet recovery and the DNS hierarchy are grouped teaching events. The local index contains four documents.</p><div class="modal-buttons"><button class="outline" id="print">Print notes</button></div>',
    'notes',
  )
  const draw = () => {
    $('#terms').innerHTML = terms
      .filter((t) =>
        t
          .join(' ')
          .toLowerCase()
          .includes($('#term-search').value.toLowerCase()),
      )
      .map(
        ([a, n, d, r]) =>
          '<p><b>' +
          a +
          ' · ' +
          n +
          '</b><br>' +
          d +
          ' <a href="https://www.rfc-editor.org/rfc/rfc' +
          r +
          '.html" target="_blank" rel="noreferrer">RFC ' +
          r +
          '</a></p>',
      )
      .join('')
  }
  draw()
  $('#term-search').oninput = draw
  bind('print', () => window.print())
  markNav()
}
function help() {
  showDialog(
    'Lab controls',
    '<p><b>Step by step</b> animates one teaching stop and holds. <b>Watch</b> plays continuously until the browser returns a result.</p>' +
      facts({
        Space: 'Play / pause',
        '← / →': 'Previous / next step',
        Drag: 'Orbit and suspend follow',
        'Wheel / pinch': 'Zoom',
        'Right drag / two fingers': 'Pan',
        Escape: 'Close a dialog',
      }) +
      '<p>Select a city label, topology node or focused device to inspect it. Expand the trace to examine individual protocol events. Use the compass for camera presets.</p>',
    'help',
  )
}
function render() {
  if (serviceLabs[lesson]) renderInvestigation()

  timeline()
  guide()
  if (voiceLabs[lesson]) renderControls()
  mini()
  trace()
  if (view === 'topology') diagram()
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest(
    '[data-inspect],[data-view],[data-nav],[data-step],[data-event],[data-preset],[data-answer]',
  )
  if (!b) return
  const d = b.dataset
  if (d.inspect) inspector(d.inspect)
  if (d.view) setView(d.view)
  if (d.nav)
    ({
      lab: () => setView('city'),
      topology: () => setView('topology'),
      devices: listDevices,
      notes,
      help,
    })[d.nav]()
  if (d.step !== undefined) {
    if (!started) events = simulate(query, scenario)
    position(boundary(events, +d.step))
  }
  if (d.event !== undefined) {
    position(+d.event)
    inspector(e().at)
  }
  if (d.preset) {
    city?.focus(e().at, d.preset)
    $('#presets').hidden = true
  }
  if (d.answer) {
    const first = ['gw', 'server'].includes(d.answer)
    const good = ['gw', 'yes'].includes(d.answer)
    const ans = first ? $('#answer1') : $('#answer2')
    ans.innerHTML =
      '<p class="quiz">' +
      (good ? 'Correct. ' : 'Try the evidence. ') +
      (first
        ? 'The resolver is off-subnet. ARP resolves the local gateway IP.'
        : 'DNS supplies an address. The browser still sends a protected request.') +
      '</p><button class="text-btn" id="review">Review step ' +
      (first ? '03' : '11') +
      '</button>'
    bind('review', () => {
      dismiss()
      if (lastStep() < 10 && !first) reset('cold')
      startAt(first ? 2 : 10)
    })
  }
})
document.addEventListener('keydown', (ev) => {
  if (waveLabs[lesson]) return
  if (
    voiceLabs[lesson] &&
    !$('#drawer').open &&
    !ev.target.closest('input,select') &&
    /^[0-9*#]$/.test(ev.key)
  ) {
    document.querySelector('[data-digit="' + ev.key + '"]')?.click()
    return
  }
  if (ev.key === 'Escape') $('#presets').hidden = true
  if (ev.target.closest('input,select,textarea,dialog') || $('#drawer').open)
    return
  if (
    (ev.key === 'Enter' || ev.key === ' ') &&
    ev.target.closest('g[data-inspect]')
  ) {
    ev.preventDefault()
    inspector(ev.target.closest('g').dataset.inspect)
    return
  }
  if (ev.code === 'Space' && !ev.target.closest('button,a')) {
    ev.preventDefault()
    togglePlay()
  }
  if (ev.key === 'ArrowRight') {
    ev.preventDefault()
    advance()
  }
  if (ev.key === 'ArrowLeft' && e().step > 0) {
    ev.preventDefault()
    previous()
  }
})
bind('play', togglePlay)
bind('next', advance)
bind('back', previous)
bind('replay', () => startAt(e().step))
bind('watch-mode', () => {
  mode = 'watch'
  if (!playing) togglePlay()
  renderControls()
})
bind('step-mode', () => {
  mode = 'step'
  pause()
})
$('#speed').onchange = (ev) => {
  speed = Number(ev.target.value)
}
bind('follow', () => {
  following = !following
  if (!following) city?.freeze()
  else city?.focus(e().at, started ? 'district' : 'overview')
  renderControls()
})
bind('experiment', settings)
bind('close', dismiss)
$('#drawer').onclose = () => {
  pinned = null
  activeModal = ''
  markNav()
}
bind('expand-trace', () => {
  expanded = !expanded
  if (!expanded) filter = 'All'
  trace()
})
bind('preset', () => {
  $('#presets').hidden = !$('#presets').hidden
})
$('#presets').innerHTML =
  '<button id="explore">Explore city</button>' +
  ['overview', 'overhead', 'street', 'device', 'signal', 'district']
    .map(
      (p) =>
        '<button data-preset="' +
        p +
        '">' +
        p[0].toUpperCase() +
        p.slice(1) +
        '</button>',
    )
    .join('')
for(const [key,name] of Object.entries({links:'Trunk route',ducts:'Underground',control:'◆ Control',data:'➜ Data / ⇄ voice',coverage:'Cell coverage',life:'Street motion'})){
  const label = document.createElement('label')
  label.innerHTML = '<input type="checkbox" checked>'+name
  if(key==='ducts')label.firstChild.checked=false
  label.firstChild.onchange = ev=>{
    city?.layer(key,ev.target.checked)
    if(key==='ducts')$('#duct-key').hidden=!ev.target.checked
  }
  $('#presets').append(label)
}
$('#labels').insertAdjacentHTML('beforeend','<button class="duct-key" id="duct-key" hidden>Underground · fibre / copper</button>')
bind('duct-key',()=>showDialog('Underground utilities',
  '<p>Blue shows the fibre conduit below the road and river. Orange shows the copper pair between the booth and local exchange. This X-ray view magnifies the pipes. The physical cable stays in place even when forwarding changes.</p>'+
  facts({'Home ONT → R1':'1 km fibre · 1 Gbit/s · 5 µs propagation','Local loop':'Booth → exchange · copper pair','R2 → R3':describePath(lesson,scenario,e()).down?'Crossing unavailable':'Crossing available','Scale':'City distances compressed · installed length includes duct bends and slack'}),
  'ducts'))
bind('explore', () => {
  explore()
  $('#presets').hidden = true
})
bind('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await $('#viewport').requestFullscreen()
  } catch {
    help()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
function refreshSkills(){
  $('#delay-lab').hidden = !['S01','S03','S14'].includes(lesson)
  practice(lesson, step=>{
    mode='step'
    config={}
    reset(labs[lesson] ? Object.keys(labs[lesson].variants)[0] : 'cold')
    startAt(step)
    $('#viewport').scrollIntoView({block:'center'})
  })
}
delayLab()
refreshSkills()
icons()
render()
try {
  city = createCity(
    $('#scene'),
    $('#labels'),
    inspector,
    () => {
      following = false
      renderControls()
    },
    reduced,
  )
  $('#scene canvas').addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault()
    pause()
    failureGPU = true
    setView('topology')
  })
} catch (err) {
  console.warn('3D renderer unavailable', err.message)
  failureGPU = true
}
setView(failureGPU ? 'topology' : 'city')
classroom({
  get: () => ({
    lesson,
    scenario,
    policy,config,
    events: started ? events.slice(0, cursor + 1) : [],
    lab: labs[lesson],
  }),
  showDialog,
  dismiss,
  download,
  city,
  reset,
  render,
  escape,
})
requestAnimationFrame(tick)
if (import.meta.env.DEV)
  window.signalLab = {
    get state() {
      return {
        cursor,
        step: e().step,
        playing,
        following,
        settled,
        started,
        pose: city?.pose(),
        scenario,
        mode,
      }
    },
  }
