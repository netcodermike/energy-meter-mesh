export async function operation({ site, rateCents, readings }, meter) {
  if (!Number.isFinite(rateCents) || rateCents < 0 || rateCents > 10000) throw new TypeError('Invalid rateCents')
  const series = await meter({ site, readings })
  const totalWh = series.readings.reduce((sum, { wh }) => sum + wh, 0)
  const peakWh = series.readings.reduce((max, { wh }) => Math.max(max, wh), 0)
  const peakStart = series.readings.find(row => row.wh === peakWh)?.start ?? null
  // Round once in decimal cents, including exact half-cent ties.
  const [digits, exponent = '0'] = rateCents.toString().split('e')
  const places = (digits.split('.')[1]?.length ?? 0) - Number(exponent)
  const numerator = BigInt(totalWh) * BigInt(digits.replace('.', ''))
  const denominator = 1000n * 10n ** BigInt(places)
  const costCents = Number((numerator + denominator / 2n) / denominator)
  return { peakStart, site, intervals: series.readings.length, totalKwh: totalWh / 1000, peakKw: peakWh / 500,
    costCents }
}
