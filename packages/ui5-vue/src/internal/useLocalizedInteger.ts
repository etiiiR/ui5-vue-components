import type { MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

export function useLocalizedInteger(locale: MaybeRefOrGetter<string | undefined>) {
  const cache = computed(() => ({ language: toValue(locale), byWidth: new Map<number, Intl.NumberFormat>() }))

  function formatInteger(value: number, minimumIntegerDigits = 1) {
    const { language, byWidth } = cache.value
    let formatter = byWidth.get(minimumIntegerDigits)
    if (!formatter) {
      formatter = new Intl.NumberFormat(language, { useGrouping: false, minimumIntegerDigits })
      byWidth.set(minimumIntegerDigits, formatter)
    }
    return formatter.format(value)
  }

  const digits = computed(() => new Map(Array.from({ length: 10 }, (_, digit) => [formatInteger(digit), String(digit)])))

  function localizedDigitsToAscii(value: string) {
    const map = digits.value
    return Array.from(value, digit => map.get(digit) ?? digit).join('')
  }

  return { formatInteger, localizedDigitsToAscii }
}
