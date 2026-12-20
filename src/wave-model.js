export function wavelength(mhz) {
  if (!(mhz > 0)) throw RangeError('Frequency must be positive')
  return 300 / mhz
}
export function pathLoss(mhz, metres) {
  if (!(metres > 0 && mhz > 0))
    throw RangeError('Positive distance and frequency required')
  return 32.45 + 20 * Math.log10(metres / 1000) + 20 * Math.log10(mhz)
}
export function link({
  band,
  wall,
  angle,
  position,
  height,
  rain,
  gain,
  reflection,
}) {
  const outdoor = band === 'dish' || band === 'roof',
    optical = band === 'ir'
  const frequency = { low: 100, wifi: 2400, dish: 18000, roof: 900 }[band]
  const length = outdoor ? 1000 : 10 - position
  const hit = wall !== 'clear' && (outdoor ? height <= 12 : position < 5)
  const blocked = hit && wall === 'solid'
  const lambda = optical ? 940e-9 : wavelength(frequency)
  if (optical) {
    const bounce = blocked && reflection && angle <= 12
    const margin =
      16 -
      20 * Math.log10(length / 5) -
      (bounce ? 8 : 0) -
      (wall === 'glass' && hit ? 3 : 0) -
      angle * 0.4
    const visible = (!blocked || bounce) && angle <= 15
    return {
      lambda,
      length,
      hit,
      blocked,
      bounce,
      margin: visible ? margin : null,
      connected: visible && margin >= 0,
    }
  }
  const fresnel = Math.sqrt((lambda * length) / 4)
  const obstruction = outdoor && wall === 'solid' && height - 12 < 0.6 * fresnel
  const extra = outdoor
    ? (blocked ? 38 : obstruction ? 10 : 0) +
      rain * (band === 'dish' ? 1 : 0.05)
    : hit
      ? wall === 'glass'
        ? 3
        : wall === 'door'
          ? 0
          : band === 'wifi'
            ? 35
            : 12
      : 0
  const antenna = outdoor && gain ? 20 : 0
  const aiming = antenna ? Math.min(50, 12 * (angle / 8) ** 2) : 0
  const tx = outdoor ? 10 : 0,
    threshold = outdoor ? -90 : -82
  const loss = pathLoss(frequency, length)
  const power = tx + 2 * antenna - loss - extra - aiming
  return {
    lambda,
    length,
    hit,
    blocked,
    fresnel,
    obstruction,
    loss,
    extra,
    aiming,
    antenna,
    power,
    tx,
    threshold,
    margin: power - threshold,
    connected: power >= threshold,
  }
}
export function reception({ noise, distance, hill, offset, on, mode, preset }) {
  const attenuation = distance / 100 + (hill ? 0.42 : 0)
  const interference = noise / 100
  const fm = mode === 'FM'
  const strength = Math.max(0, 1 - attenuation * 0.59 - Math.abs(offset) / 10)
  const staticLevel = fm
    ? interference * 0.1 + Math.max(0, 0.42 - strength) * 1.7
    : interference * 0.55 + Math.max(0, 0.3 - strength)
  return {
    strength,
    staticLevel,
    locked: on && strength > 0.04,
    cutoff: preset ? (fm ? 9400 : 3400) : 7200,
  }
}
export function scope(message, mode, depth) {
  const carrier = [],
    modulated = [],
    envelope = [],
    cycles = []
  let phase = 0
  for (const [i, m] of message.entries()) {
    const base = Math.cos((i * Math.PI) / 16)
    const scale = 1 + depth * m
    carrier.push(base)
    envelope.push(scale)
    modulated.push(mode === 'AM' ? scale * base : Math.cos(phase))
    const previous = phase
    phase += (Math.PI / 16) * (1 + 0.74 * m)
    if (
      Math.floor(previous / (2 * Math.PI)) !== Math.floor(phase / (2 * Math.PI))
    )
      cycles.push(i)
  }
  return { carrier, modulated, envelope, cycles }
}
