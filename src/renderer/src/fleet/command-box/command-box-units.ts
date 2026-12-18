// Forca fork (fleet/plans/command-box.md, step 6): units in the `=` sigil, like `3 km in mi` or
// `=72 f to c`. Pure: a sum, a unit, "in", "to" or "as", and the unit wanted. The sum goes through
// the same small parser as plain sums, so typed text still only ever does arithmetic.
import { evaluateSum, formatSum } from './command-box-calc'

type Dimension = 'length' | 'mass' | 'time' | 'data' | 'volume' | 'speed' | 'temperature'

/** A unit: what it measures, how many base units one of it holds, and how answers name it. */
type Unit = { dimension: Dimension; factor: number; label: string }

const UNITS = new Map<string, Unit>()

function define(dimension: Dimension, factor: number, label: string, names: string[]): void {
  for (const name of [label, ...names]) {
    UNITS.set(name.toLowerCase(), { dimension, factor, label })
  }
}

// Length, in metres.
define('length', 0.001, 'mm', ['millimeter', 'millimeters', 'millimetre', 'millimetres'])
define('length', 0.01, 'cm', ['centimeter', 'centimeters', 'centimetre', 'centimetres'])
define('length', 1, 'm', ['meter', 'meters', 'metre', 'metres'])
define('length', 1000, 'km', ['kilometer', 'kilometers', 'kilometre', 'kilometres'])
define('length', 0.0254, 'in', ['inch', 'inches'])
define('length', 0.3048, 'ft', ['foot', 'feet'])
define('length', 0.9144, 'yd', ['yard', 'yards'])
define('length', 1609.344, 'mi', ['mile', 'miles'])
// Mass, in grams.
define('mass', 0.001, 'mg', ['milligram', 'milligrams'])
define('mass', 1, 'g', ['gram', 'grams'])
define('mass', 1000, 'kg', ['kilogram', 'kilograms', 'kilo', 'kilos'])
define('mass', 1_000_000, 't', ['tonne', 'tonnes'])
define('mass', 28.349523125, 'oz', ['ounce', 'ounces'])
define('mass', 453.59237, 'lb', ['lbs', 'pound', 'pounds'])
// Time, in seconds.
define('time', 0.001, 'ms', ['millisecond', 'milliseconds'])
define('time', 1, 's', ['sec', 'secs', 'second', 'seconds'])
define('time', 60, 'min', ['mins', 'minute', 'minutes'])
define('time', 3600, 'h', ['hr', 'hrs', 'hour', 'hours'])
define('time', 86_400, 'd', ['day', 'days'])
define('time', 604_800, 'wk', ['week', 'weeks'])
// Data, in bytes: kB and friends are 1000s, KiB and friends 1024s.
define('data', 1, 'B', ['byte', 'bytes'])
define('data', 1e3, 'kB', ['kilobyte', 'kilobytes'])
define('data', 1e6, 'MB', ['megabyte', 'megabytes'])
define('data', 1e9, 'GB', ['gigabyte', 'gigabytes'])
define('data', 1e12, 'TB', ['terabyte', 'terabytes'])
define('data', 1024, 'KiB', [])
define('data', 1024 ** 2, 'MiB', [])
define('data', 1024 ** 3, 'GiB', [])
define('data', 1024 ** 4, 'TiB', [])
// Volume, in litres.
define('volume', 0.001, 'ml', ['milliliter', 'milliliters', 'millilitre', 'millilitres'])
define('volume', 1, 'l', ['liter', 'liters', 'litre', 'litres'])
define('volume', 3.785411784, 'gal', ['gallon', 'gallons'])
define('volume', 0.2365882365, 'cup', ['cups'])
define('volume', 0.0295735295625, 'fl oz', ['floz'])
// Speed, in metres a second.
define('speed', 1, 'm/s', [])
define('speed', 1000 / 3600, 'km/h', ['kph', 'kmh'])
define('speed', 1609.344 / 3600, 'mph', [])
define('speed', 1852 / 3600, 'kn', ['knot', 'knots'])
// Temperature: converted through Celsius below, the factor is unused.
define('temperature', 1, '°C', ['c', 'celsius', 'degc'])
define('temperature', 1, '°F', ['f', 'fahrenheit', 'degf'])
define('temperature', 1, 'K', ['kelvin', 'kelvins'])

function toCelsius(value: number, label: string): number {
  return label === '°F' ? ((value - 32) * 5) / 9 : label === 'K' ? value - 273.15 : value
}

function fromCelsius(value: number, label: string): number {
  return label === '°F' ? (value * 9) / 5 + 32 : label === 'K' ? value + 273.15 : value
}

const CONVERSION = /^(.*?)\s*([a-zµ°][a-zµ°/ ]*?)\s+(?:in|to|as)\s+([a-zµ°][a-zµ°/ ]*)$/i

/**
 * `3 km in mi` as "1.86411 mi", or null when the text is not a conversion between two units that
 * measure the same thing. Units are read whole word, any case.
 */
export function convertUnits(expression: string): string | null {
  const match = CONVERSION.exec(expression.trim())
  if (!match) {
    return null
  }
  const from = UNITS.get(match[2].trim().toLowerCase())
  const to = UNITS.get(match[3].trim().toLowerCase())
  const amount = match[1].trim() === '' ? 1 : evaluateSum(match[1])
  if (!from || !to || amount === null || from.dimension !== to.dimension) {
    return null
  }
  const value =
    from.dimension === 'temperature'
      ? fromCelsius(toCelsius(amount, from.label), to.label)
      : (amount * from.factor) / to.factor
  // Six significant figures: a conversion is a measure, not an exact sum.
  return `${formatSum(Number(value.toPrecision(6)))} ${to.label}`
}
