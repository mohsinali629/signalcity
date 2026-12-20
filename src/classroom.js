import './classroom.css'
const refs = [
  826, 2131, 2328, 9000, 3398, 3261, 3550, 3261, 3261, 3550, 3550, 8200, 3376,
  9000, 2475, 7426, 3376,
]
const concepts = [
  'DNS · resolve a service name',
  'DHCP · lease an address',
  'OSPF · choose a route',
  'QUIC · independent streams',
  'ISUP · reserve a circuit',
  'SIP · negotiate a session',
  'Gateway · join media paths',
  'LTE · voice bearer',
  '5G · voice quality flow',
  'Handover · transfer an active call',
  'AM and FM · encode a programme',
  'Propagation · link margin',
  'IGMP · join a group',
  'Edge · local processing',
  'Scheduler · allocate service',
  'SDN · program forwarding',
  'Convergence · shared resources',
]
const $ = (id) => document.getElementById(id)
function source(i) {
  if (i === 11) return 'https://science.nasa.gov/ems/02_anatomy/'
  if (i === 12) return 'https://www.itu.int/rec/R-REC-P.525/en'
  if (i >= 8 && i <= 10)
    return 'https://www.3gpp.org/specifications-technologies/specifications-by-series'
  if (i === 14)
    return 'https://www.etsi.org/technologies/multi-access-edge-computing'
  return 'https://www.rfc-editor.org/rfc/rfc' + refs[i - 1] + '.html'
}
export function classroom({
  get,
  showDialog,
  dismiss,
  download,
  city,
  reset,
  escape,
}) {
  const params = new URLSearchParams(location.hash.slice(1))
  const initial = params.get('lesson')
  if ([...$('lesson').options].some((o) => o.value === initial)) {
    $('lesson').value = initial
    $('lesson').dispatchEvent(new Event('change'))
    const variant = params.get('variant')
    if (
      !['S11', 'S12'].includes(initial) &&
      (initial === 'S01'
        ? [
            'cold',
            'warm',
            'failure',
            'resolver',
            'expired',
            'reuse',
            'loss',
            'backup',
          ].includes(variant)
        : Object.hasOwn(get().lab.variants, variant))
    )
      reset(variant)
  }
  let low = false
  $('classroom').onclick = () => {
    const { lesson, scenario, events, lab, policy, config } = get()
    const wave = ['S11', 'S12'].includes(lesson)
    const i = Number(lesson.slice(1))
    const snapshot = {
      version: 1,
      seed: 517,
      lesson,
      variant: wave ? 'interactive' : scenario,
      policy,config,
    }
    const url = new URL(location.href)
    url.hash = new URLSearchParams({
      lesson,
      variant: snapshot.variant,
      version: '1',
      seed: '517',
    }).toString()
    const observations = wave
      ? [...$('waves').querySelectorAll('input,select')].map((el) => [
          el.id,
          el.type === 'checkbox' ? el.checked : el.value,
        ])
      : events.map((e) => [
          e.id,
          e.timeMs,
          e.protocol,
          e.at,
          e.to,
          e.action,
          JSON.stringify(e.fields),
        ])
    const recap = wave
      ? $('budget')?.innerText || $('reception').innerText
      : events.at(-1)?.action || 'Ready to begin'
    showDialog(
      'Classroom · ' + lesson,
      '<h3>' +
        escape(document.querySelector('h1').textContent) +
        '</h3><p>' +
        escape(recap) +
        '</p><div class="modal-buttons"><button class="outline" id="present">Toggle presentation</button><button class="outline" id="quality">' +
        (low ? 'Full quality' : 'Low power') +
        '</button><button class="outline" id="print-recap">Print recap</button><button class="outline" id="snapshot">Scenario JSON</button><button class="outline" id="csv">Evidence CSV</button><button class="outline" id="restart-lab">Reset lesson</button></div><p>Local lesson link · excludes typed searches</p><input class="filter" readonly id="share" aria-label="Scenario link"><h3>Instructor notes</h3><p>' +
        escape(
          lab?.question ||
            [
              'What changes when you detune only the bus?',
              'Which change restores a blocked infrared path?',
            ][i - 11] ||
            'Why does the laptop resolve its gateway?',
        ) +
        '</p><details><summary>Reveal answer</summary><p>' +
        escape(
          lab?.answer ||
            (i === 11
              ? 'Other receivers continue to play.'
              : i === 12
                ? 'Open the door and align the receiver.'
                : 'The remote service is outside the local subnet.'),
        ) +
        '</p></details><h3>Model limits</h3><p>' +
        escape(
          i === 11
            ? 'Receiver noise and filtering are illustrative. The displayed carrier is slowed.'
            : i === 12
              ? 'Material losses and optical angles are examples. The ray diagram uses compressed geometry.'
              : i >= 13
                ? 'The selected policies and fixed traffic sources illustrate one deployment. The queue uses 1 kbit units and 1 ms service intervals.'
                : 'The trace groups protocol exchanges, uses fictional endpoints and compresses distances and timing.',
        ) +
        '</p><a target="_blank" rel="noreferrer" href="' +
        source(i) +
        '">Related reference</a><h3>Concept index</h3><input class="filter" id="concept-filter" placeholder="Search concepts" aria-label="Search concepts"><div id="concepts"></div><h3>Evidence</h3><div id="observations"></div>',
      'classroom',
    )
    $('share').value = url.toString()
    $('share').onclick = () => $('share').select()
    const draw = () => {
      $('concepts').innerHTML = concepts
        .map((name, j) =>
          name.toLowerCase().includes($('concept-filter').value.toLowerCase())
            ? '<button class="text-btn" data-concept="S' +
              String(j + 1).padStart(2, '0') +
              '">' +
              name +
              '</button>'
            : '',
        )
        .join('')
    }
    $('concept-filter').oninput = draw
    draw()
    $('concepts').onclick = (ev) => {
      if (ev.target.dataset.concept) {
        dismiss()
        $('lesson').value = ev.target.dataset.concept
        $('lesson').dispatchEvent(new Event('change'))
      }
    }
    $('observations').innerHTML = observations
      .map((row) => '<p>' + escape(row.join(' · ')) + '</p>')
      .join('')
    $('snapshot').onclick = () =>
      download(
        'signal-city.json',
        JSON.stringify(
          {
            ...snapshot,
            controls: wave ? Object.fromEntries(observations) : undefined,
          },
          null,
          2,
        ),
        'application/json',
      )
    $('csv').onclick = () =>
      download(
        'signal-city.csv',
        [
          wave
            ? ['control', 'value']
            : ['event', 'ms', 'protocol', 'from', 'to', 'action', 'fields'],
          ...observations,
        ]
          .map((row) =>
            row
              .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
              .join(','),
          )
          .join('\n'),
        'text/csv',
      )
    $('print-recap').onclick = () => window.print()
    $('quality').onclick = () => {
      low = !low
      city?.quality(low)
      dismiss()
    }
    $('restart-lab').onclick = () => {
      dismiss()
      $('lesson').dispatchEvent(new Event('change'))
    }
    $('present').onclick = async () => {
      dismiss()
      document.body.classList.toggle('presenting')
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else if (document.body.classList.contains('presenting'))
          await document.documentElement.requestFullscreen()
      } catch {}
    }
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement)
      document.body.classList.remove('presenting')
  })
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    $('offline').textContent = 'Preparing offline assets'
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        const status = () => {
          $('offline').textContent = reg.waiting
            ? 'Update ready · reopen all tabs'
            : reg.active
              ? 'Offline assets ready · current build'
              : 'Preparing offline assets'
        }
        reg.addEventListener('updatefound', () =>
          reg.installing?.addEventListener('statechange', status),
        )
        return navigator.serviceWorker.ready.then(status)
      })
      .catch(() => {
        $('offline').textContent = 'Offline cache unavailable'
      })
  }
}
