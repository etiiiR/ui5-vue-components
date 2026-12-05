import { computed, onMounted, onScopeDispose, shallowRef } from 'vue'

export interface Ui5HeaderContainerMessages {
  previous: string
  next: string
}

const messages: Readonly<Record<string, Ui5HeaderContainerMessages>> = {
  'ar': { previous: '\u0627\u0644\u0633\u0627\u0628\u0642', next: '\u0627\u0644\u062A\u0627\u0644\u064A' },
  'de': { previous: 'Zur\u00FCck', next: 'Weiter' },
  'en': { previous: 'Previous', next: 'Next' },
  'es': { previous: 'Anterior', next: 'Siguiente' },
  'fr': { previous: 'Pr\u00E9c\u00E9dent', next: 'Suivant' },
  'id': { previous: 'Sebelumnya', next: 'Selanjutnya' },
  'it': { previous: 'Indietro', next: 'Avanti' },
  'ja': { previous: '\u524D', next: '\u6B21' },
  'ko': { previous: '\uC774\uC804', next: '\uB2E4\uC74C' },
  'pl': { previous: 'Poprzednie', next: 'Nast\u0119pne' },
  'pt-br': { previous: 'Anterior', next: 'Seguinte' },
  'ru': { previous: '\u041D\u0430\u0437\u0430\u0434', next: '\u0414\u0430\u043B\u044C\u0448\u0435' },
  'tr': { previous: 'Geri', next: 'Sonraki' },
  'uk': { previous: '\u041D\u0430\u0437\u0430\u0434', next: '\u0414\u0430\u043B\u0456' },
  'vi': { previous: 'Tr\u01B0\u01A1\u0301c', next: 'Ti\u1EBFp' },
  'zh-cn': { previous: '\u4E0A\u4E00\u4E2A', next: '\u4E0B\u4E00\u4E2A' },
}

export function getUi5HeaderContainerMessages(language = ''): Ui5HeaderContainerMessages {
  const normalized = language.trim().replaceAll('_', '-').toLowerCase()
  const languageCode = normalized.split('-')[0] || 'en'
  return messages[normalized] ?? messages[languageCode] ?? messages.en!
}

function readLanguage() {
  return (typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : '')
}

export function useUi5HeaderContainerMessages() {
  const currentLanguage = shallowRef(readLanguage())
  let observer: MutationObserver | undefined
  onMounted(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined')
      return
    currentLanguage.value = readLanguage()
    observer = new MutationObserver(() => {
      currentLanguage.value = readLanguage()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
  })
  onScopeDispose(() => observer?.disconnect())
  return computed(() => getUi5HeaderContainerMessages(currentLanguage.value))
}
