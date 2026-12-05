<script setup lang="ts">
import type { Ui5CurrencyProps } from './ui5Currency'
import { computed } from 'vue'

const props = withDefaults(defineProps<Ui5CurrencyProps>(), {
  value: 0,
  stringValue: null,
  currency: null,
  useSymbol: true,
  tooltip: null,
})

function getLocale() {
  return typeof navigator === 'undefined' ? 'en' : navigator.language
}

function getCurrencyDigits(currency: string) {
  try {
    return new Intl.NumberFormat(getLocale(), { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
  }
  catch {
    return 2
  }
}

const formattedAmount = computed(() => {
  if (props.currency === '*')
    return ''

  const currency = props.currency || 'EUR'
  const value = props.stringValue ?? props.value
  const numericValue = Number(value)
  if (value == null || value === '' || !Number.isFinite(numericValue))
    return ''

  const currencyDigits = getCurrencyDigits(currency)
  const precision = Math.max(0, Math.min(props.maxPrecision ?? currencyDigits, 20))
  const formatter = new Intl.NumberFormat(getLocale(), {
    minimumFractionDigits: Math.min(currencyDigits, precision),
    maximumFractionDigits: Math.max(currencyDigits, precision),
  })

  return formatter.format(Number(numericValue))
})

const currencyText = computed(() => {
  const currency = props.currency || 'EUR'
  if (currency === '*')
    return '*'
  if (!props.useSymbol)
    return currency

  try {
    const parts = new Intl.NumberFormat(getLocale(), { style: 'currency', currency }).formatToParts(0)
    return parts.find(part => part.type === 'currency')?.value ?? currency
  }
  catch {
    return currency
  }
})
</script>

<template>
  <div :id="id" class="sapUiUfdCurrency" :title="tooltip || undefined">
    <div class="sapUiUfdCurrencyAlign">
      <span class="sapUiUfdCurrencyValue" dir="ltr">{{ formattedAmount }}</span>
      <span class="sapUiUfdCurrencyCurrency">{{ currencyText }}</span>
    </div>
  </div>
</template>

<style scoped>
.sapUiUfdCurrency {
  display: inline-block;
  width: 100%;
  overflow: hidden;
  font-size: var(--sapFontSize);
  font-family: var(--sapFontFamily);
  line-height: normal;
}

.sapUiUfdCurrencyAlign {
  text-align: right;
}

.sapUiUfdCurrencyValue,
.sapUiUfdCurrencyCurrency {
  display: inline-block;
  vertical-align: middle;
}

.sapUiUfdCurrencyValue {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.sapUiUfdCurrencyCurrency {
  text-align: end;
  min-width: 3rem;
  font-family: var(--sapContent_MonospaceFontFamily);
}
</style>
