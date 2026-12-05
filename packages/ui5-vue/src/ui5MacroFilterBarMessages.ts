import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { ui5MacroFilterOptionMessages } from './ui5MacroFilterOptionMessages'
import { ui5MacroFilterBarLocaleMessages } from './ui5MacroLocaleMessages'

export type Ui5MacroFilterBarMessageKey = 'all' | 'yes' | 'no' | 'requiredFilter'

/** Filter option labels from OpenUI5 sap.m and project copy for required inputs. */
export const ui5MacroFilterBarMessages: Ui5MessageBundles<Ui5MacroFilterBarMessageKey> = {
  en: { ...ui5MacroFilterOptionMessages.en, requiredFilter: 'Enter a value for this required filter.' },
  de: { ...ui5MacroFilterOptionMessages.de, requiredFilter: 'Geben Sie einen Wert für diesen erforderlichen Filter ein.' },
  fr: { ...ui5MacroFilterOptionMessages.fr, requiredFilter: 'Saisissez une valeur pour ce filtre obligatoire.' },
  it: { ...ui5MacroFilterOptionMessages.it, requiredFilter: 'Inserire un valore per questo filtro obbligatorio.' },
}

const overrides = Object.fromEntries(
  Object.entries({ ...ui5MacroFilterOptionMessages, ka: { all: 'ყველა', yes: 'დიახ', no: 'არა' }, uz: { all: 'Barchasi', yes: 'Ha', no: 'Yo‘q' } })
    .map(([locale, options]) => [locale, { ...options, ...ui5MacroFilterBarLocaleMessages[locale] }]),
)

export function useUi5MacroFilterBarMessages() {
  return useUi5Messages(ui5MacroFilterBarMessages, overrides)
}
