let context,
  clip,
  audioTimer,
  enabled = false,
  last = '',
  typed = ''
const tones = new Set()
export function quiet() {
  clearTimeout(audioTimer)
  clip?.pause()
  for (const tone of tones) {
    try {
      tone.stop()
    } catch {}
  }
  tones.clear()
}
export function clearHandset() {
  quiet()
  typed = ''
  last = ''
}
function beep(freqs, length = 0.13) {
  if (!enabled || !context) return
  for (const f of freqs) {
    const o = context.createOscillator(),
      g = context.createGain()
    o.frequency.value = f
    g.gain.setValueAtTime(0.025, context.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + length)
    o.connect(g)
    g.connect(context.destination)
    tones.add(o)
    o.onended = () => {
      tones.delete(o)
      o.disconnect()
      g.disconnect()
    }
    o.start()
    o.stop(context.currentTime + length)
  }
}
function digitTone(k) {
  const i = '123456789*0#'.indexOf(k)
  beep([[697, 770, 852, 941][Math.floor(i / 3)], [1209, 1336, 1477][i % 3]])
}
export function handset({
  id,
  condition,
  event,
  events,
  started,
  playing,
  go,
  hang,
  reset,
  settings,
  title,
  facts,
}) {
  const panel = document.querySelector('#guide-content'),
    actions = document.querySelector('#guide-action')
  const phase = started ? event.state.phase : 'Ready',
    idle = phase === 'Idle',
    failed = phase === 'Failed'
  const dialing = started && !playing && event.step <= 1
  if (started && event.id !== last) {
    last = event.id
    if (event.protocol === 'DTMF' || event.protocol === 'Keypad')
      digitTone(event.state.digits.at(-1))
    if (event.fields.Cue) beep([350, 440], 0.6)
    if (event.protocol === 'Alert') beep([440, 480], 0.55)
    if (failed) beep([480, 620], 0.25)
    if (
      enabled &&
      event.fields.Caption &&
      event.fields.Playout !== 'Late · gap' &&
      (event.fields.Sequence === undefined || event.fields.Sequence === 100)
    ) {
      quiet()
      clip = new Audio(
        event.action === 'Play return speech'
          ? './reply.wav'
          : condition === 'jitter'
            ? './caller-gap.wav'
            : './caller.wav',
      )
      clip.volume = 0.35
      audioTimer = setTimeout(
        () => clip.play().catch(() => {}),
        condition === 'buffer' ? 60 : 20,
      )
    }
    if (idle || phase === 'Releasing') quiet()
  }
  const number = dialing ? typed : started ? event.state.digits : ''
  panel.innerHTML =
    '<div class="guide-meta"><span class="eyebrow">' +
    (id === 'S05'
      ? 'MARKET PAYPHONE'
      : id === 'S06'
        ? 'OFFICE IP PHONE'
        : 'INTERCONNECT') +
    '</span><span>' +
    phase +
    '</span></div><h3>' +
    title +
    '</h3><div class="phone-display"><small>LOCAL DIRECTORY · BILAL 204</small><strong>' +
    (number || '— — —') +
    '</strong><span>' +
    (!started
      ? 'Lift the receiver to dial'
      : dialing
        ? 'Enter extension 204'
        : event.action) +
    '</span></div>' +
    (dialing
      ? '<div class="phone-pad">' +
        [...'123456789*0#']
          .map((d) => '<button data-digit="' + d + '">' + d + '</button>')
          .join('') +
        '</div>'
      : '') +
    (started && !dialing
      ? facts({
          ...event.fields,
          Slot: event.state.slot,
          Media: event.state.media,
        })
      : '') +
    '<div class="modal-buttons"><button class="outline" id="call-sound">Audio ' +
    (enabled ? 'on' : 'off') +
    '</button><button class="outline" id="call-settings">Call condition</button></div>'
  actions.innerHTML =
    '<button class="primary" id="voice-action">' +
    (!started
      ? 'Lift handset'
      : idle
        ? 'Start another call'
        : failed
          ? 'Clear call'
          : dialing
            ? 'Call 204'
            : phase === 'Routing'
              ? 'Check called line'
              : phase === 'Ringing'
                ? condition === 'unanswered'
                  ? 'Wait for timeout'
                  : 'Answer call'
                : event.step === 4
                  ? 'Listen to conversation'
                  : event.step === 5 &&
                      event.fields.Caption &&
                      !event.action.includes('return')
                    ? 'Hear reply'
                    : 'Hang up') +
    '</button>' +
    (started && !idle && !failed && event.step < 5
      ? '<button class="text-link" id="end-call">Hang up</button>'
      : '')
  const button = document.querySelector('#voice-action')
  button.disabled = playing || (dialing && typed !== '204')
  panel.querySelectorAll('[data-digit]').forEach(
    (key) =>
      (key.onclick = () => {
        if (typed.length === 3) typed = ''
        typed += key.dataset.digit
        if (typed === '204'.slice(0, typed.length)) {
          go(events.findIndex((v) => v.step === 1 && v.state.digits === typed))
        } else {
          digitTone(key.dataset.digit)
          panel.querySelector('.phone-display strong').textContent = typed
          panel.querySelector('.phone-display span').textContent =
            'Unknown extension · redial 204'
          button.disabled = true
        }
      }),
  )
  button.onclick = () => {
    if (idle) return reset()
    if (
      event.step === 5 &&
      event.fields.Caption &&
      !event.action.includes('return')
    )
      return go(events.findLastIndex((v) => v.step === 5))
    if (failed || event.step >= 5) return hang()
    const step = !started ? 0 : dialing ? 2 : event.step + 1
    go(
      step === 5
        ? events.findIndex((v) => v.step === 5)
        : events.findLastIndex((v) => v.step === step),
    )
  }
  if (document.querySelector('#end-call'))
    document.querySelector('#end-call').onclick = hang
  document.querySelector('#call-settings').onclick = settings
  document.querySelector('#call-sound').onclick = async (ev) => {
    enabled = !enabled
    if (enabled) {
      context ??= new AudioContext()
      await context.resume()
      beep([440])
    } else quiet()
    ev.target.textContent = 'Audio ' + (enabled ? 'on' : 'off')
  }
}
