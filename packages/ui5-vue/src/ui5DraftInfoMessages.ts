import type { Ref } from 'vue'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed } from 'vue'

interface DraftInfoMessages {
  title: string
  createdBy: string
  createdOn: string
  changedBy: string
  changedOn: string
  lockedBy: string
}

const messages: Record<'en' | 'de' | 'fr' | 'it', DraftInfoMessages> = {
  en: { title: 'Draft Information', createdBy: 'Created by', createdOn: 'Created on', changedBy: 'Last changed by', changedOn: 'Last changed on', lockedBy: 'Locked by' },
  de: { title: 'Entwurfsinformationen', createdBy: 'Erstellt von', createdOn: 'Erstellt am', changedBy: 'Zuletzt geändert von', changedOn: 'Zuletzt geändert am', lockedBy: 'Gesperrt von' },
  fr: { title: 'Informations sur le brouillon', createdBy: 'Créé par', createdOn: 'Créé le', changedBy: 'Dernière modification par', changedOn: 'Dernière modification le', lockedBy: 'Verrouillé par' },
  it: { title: 'Informazioni sulla bozza', createdBy: 'Creato da', createdOn: 'Creato il', changedBy: 'Ultima modifica di', changedOn: 'Ultima modifica il', lockedBy: 'Bloccato da' },
}

/** The texts of the draft information popover (the one `sap.m.ObjectMarker` opens in Fiori elements); English elsewhere. */
export function useUi5DraftInfoMessages(): Readonly<Ref<DraftInfoMessages>> {
  const language = useUi5LocaleLanguage()
  return computed(() => messages[language.value.slice(0, 2).toLowerCase() as keyof typeof messages] ?? messages.en)
}
