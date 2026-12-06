import { useODataDraftEditor } from '@ui5-vue/odata/draftEditor'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { computed, nextTick, ref, shallowRef } from 'vue'
import Ui5ODataBatchGroup from '../../packages/ui5-vue/src/Ui5ODataBatchGroup.vue'
import Ui5ODataDraft from '../../packages/ui5-vue/src/Ui5ODataDraft.vue'
import { ui5ODataDraftMessages } from '../../packages/ui5-vue/src/ui5ODataDraftMessages'

function placeholders(text: string) {
  return [...text.matchAll(/\{(\d+)\}/g)].map(match => match[1]).sort()
}

describe('ui5ODataDraftMessages', () => {
  const keys = Object.keys(ui5ODataDraftMessages.en).sort()

  it.each(['de', 'fr', 'it'] as const)('%s has exactly the English keys, no empty text and the same placeholders', (language) => {
    const bundle = ui5ODataDraftMessages[language]
    expect(Object.keys(bundle).sort()).toEqual(keys)
    for (const key of keys as Array<keyof typeof bundle>) {
      expect(bundle[key].trim(), `${language}.${key}`).not.toBe('')
      expect(placeholders(bundle[key]), `${language}.${key}`).toEqual(placeholders(ui5ODataDraftMessages.en[key]))
    }
  })

  it('keeps the Swiss spelling without the letter ß', () => {
    expect(JSON.stringify(ui5ODataDraftMessages.de)).not.toContain('ß')
  })
})

describe('ui5ODataBatchGroup language', () => {
  const original = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = original
  })

  function group(queued: number) {
    const state = computed(() => ({ queued, inFlight: 0 }))
    return { id: 'g', state, busy: ref(false), error: shallowRef(undefined), submit: async () => {}, reset: async () => {} }
  }
  const mountGroup = (queued: number) => mount(Ui5ODataBatchGroup, { props: { group: group(queued) as never } })

  it('renders the English texts by default', () => {
    document.documentElement.lang = 'en'
    const text = mountGroup(2).text()
    expect(text).toContain('2 pending changes')
    expect(text).toContain('Reset changes')
    expect(text).toContain('Submit changes')
  })

  it.each([
    ['de', '2 ausstehende Änderungen', 'Änderungen übermitteln'],
    ['fr', '2 modifications en attente', 'Soumettre les modifications'],
    ['it', '2 modifiche in sospeso', 'Invia modifiche'],
  ])('renders %s texts', (language, pending, submit) => {
    document.documentElement.lang = language
    const text = mountGroup(2).text()
    expect(text).toContain(pending)
    expect(text).toContain(submit)
  })
})

it('offers Save and Cancel for local edits without server draft actions', async () => {
  const model = createODataV4Model({ serviceUrl: '/local-status/', groupId: '$direct', fetch: async () => new Response(null, { status: 404 }) })
  const context = model.createContext('/Products(ID=7,IsActiveEntity=true)', { Name: 'Original', IsActiveEntity: true })
  const editor = useODataDraftEditor(model, context, 'Products', { mode: 'local' })
  await editor.edit()
  const wrapper = mount(Ui5ODataDraft, { props: { editor } })
  await editor.session.bindProperty<string>('Name').setValue('Local')
  await nextTick()
  expect(wrapper.text()).toContain('Changes pending')
  expect(wrapper.findAll('button').map(button => button.text()).filter(Boolean)).toEqual(['Cancel', 'Save'])
  await editor.discard()
  await nextTick()
  expect(wrapper.findAll('button').map(button => button.text()).filter(Boolean)).toEqual(['Edit'])
  wrapper.unmount()
})
