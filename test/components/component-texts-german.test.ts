import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Carousel from '../../packages/ui5-vue/src/Ui5Carousel.vue'
import Ui5ColorPalette from '../../packages/ui5-vue/src/Ui5ColorPalette.vue'
import Ui5FeedInput from '../../packages/ui5-vue/src/Ui5FeedInput.vue'
import Ui5FeedListItem from '../../packages/ui5-vue/src/Ui5FeedListItem.vue'
import Ui5FeedListItemAction from '../../packages/ui5-vue/src/Ui5FeedListItemAction.vue'
import Ui5GenericTag from '../../packages/ui5-vue/src/Ui5GenericTag.vue'
import Ui5MultiInput from '../../packages/ui5-vue/src/Ui5MultiInput.vue'
import Ui5ProgressIndicator from '../../packages/ui5-vue/src/Ui5ProgressIndicator.vue'
import Ui5StandardTile from '../../packages/ui5-vue/src/Ui5StandardTile.vue'
import Ui5TimePickerClocks from '../../packages/ui5-vue/src/Ui5TimePickerClocks.vue'
import Ui5TimePickerInputs from '../../packages/ui5-vue/src/Ui5TimePickerInputs.vue'
import Ui5Token from '../../packages/ui5-vue/src/Ui5Token.vue'

describe('component texts follow the document language', () => {
  const originalLanguage = document.documentElement.lang
  beforeEach(() => {
    document.documentElement.lang = 'de'
  })
  afterEach(() => {
    document.documentElement.lang = originalLanguage
  })

  it('translates the ColorPalette labels', () => {
    const wrapper = mount(Ui5ColorPalette, { props: { id: 'palette' } })
    expect(wrapper.get('#palette-swatchCont-paletteColor').attributes('aria-label')).toBe('Farbpalette - 15 vordefinierte Farben')
    expect(wrapper.get('.sapMColorPaletteSquare').attributes('aria-label')).toBe('Farbe 1: Gold')
    wrapper.unmount()
  })

  it('translates the Carousel announcements', () => {
    const wrapper = mount(Ui5Carousel)
    expect(wrapper.attributes('aria-roledescription')).toBe('Karussell')
    expect(wrapper.get('.sapMCrslList').attributes('aria-label')).toBe('Seiten')
    wrapper.unmount()
  })

  it('translates the GenericTag error icon title', () => {
    const wrapper = mount(Ui5GenericTag, { props: { id: 'tag', text: 'Cost', valueState: 'Error' } })
    expect(wrapper.get('#tag-errorIcon .sapUiIconTitle').attributes('title')).toBe('Fehler')
    wrapper.unmount()
  })

  it('translates the TimePicker views', () => {
    const inputs = mount(Ui5TimePickerInputs, { props: { id: 'i', value: '14:30:15' } })
    expect(inputs.attributes('aria-roledescription')).toBe('Zeitauswahl')
    expect(inputs.text()).toContain('Sek.')
    expect(inputs.find('[title="Stunde eingeben"]').exists()).toBe(true)
    inputs.unmount()
    const clocks = mount(Ui5TimePickerClocks, { props: { id: 'c', value: '14:30:15' } })
    expect(clocks.get('[role="img"]').attributes('aria-label')).toBe('Zifferblatt')
    expect(clocks.find('[aria-label="Stunden"]').exists()).toBe(true)
    clocks.unmount()
  })

  it('translates the FeedInput defaults but keeps explicit texts', () => {
    const wrapper = mount(Ui5FeedInput, { props: { id: 'feed' } })
    expect(wrapper.attributes('aria-label')).toBe('Ihre Eingabe')
    expect(wrapper.get('#feed-textArea textarea').attributes('placeholder')).toBe('Hier etwas posten')
    expect(wrapper.get('#feed-button').attributes('title')).toBe('Abschicken')
    wrapper.unmount()
    const custom = mount(Ui5FeedInput, { props: { id: 'custom', placeholder: 'Write' } })
    expect(custom.get('#custom-textArea textarea').attributes('placeholder')).toBe('Write')
    custom.unmount()
  })

  it('translates the FeedListItem action button', () => {
    const wrapper = mount(Ui5FeedListItem, {
      props: { id: 'feed-row' },
      slots: { actions: () => h(Ui5FeedListItemAction, { id: 'feed-act', itemKey: 'approve', text: 'Approve' }) },
    })
    expect(wrapper.get('#feed-row-actionButton').attributes('aria-label')).toBe('Weitere Aktionen')
    wrapper.unmount()
  })

  it('translates the MultiInput tokenizer name', () => {
    const wrapper = mount(Ui5MultiInput, { props: { id: 'categories', tokens: [{ key: 'fruit', text: 'Fruit' }] } })
    expect(wrapper.find('[aria-label="Ausgewählte Werte"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('translates the ProgressIndicator accessibility info', () => {
    const wrapper = mount(Ui5ProgressIndicator, { props: { percentValue: 35 } })
    const info = (wrapper.vm as unknown as { getAccessibilityInfo: () => { type: string, description: string } }).getAccessibilityInfo()
    expect(info.type).toBe('Fortschrittsanzeige')
    expect(info.description).toBe('Fortschritt 35 %')
    wrapper.unmount()
  })

  it('translates the StandardTile remove tooltip', () => {
    const wrapper = mount(Ui5StandardTile, { props: { id: 'tile', title: 'Tile' } })
    expect(wrapper.get('#tile-remove').attributes('title')).toBe('Entfernen')
    wrapper.unmount()
  })

  it('translates the Token delete tooltip and keeps an explicit one', () => {
    const wrapper = mount(Ui5Token, { props: { id: 'token', text: 'Fruit' } })
    expect(wrapper.get('#token-icon .sapUiIconTitle').attributes('title')).toBe('Löschen')
    expect(wrapper.attributes('aria-describedby')).toContain('ui5-token-type-info-de')
    expect(document.getElementById('ui5-token-type-info-de')?.textContent).toBe('Token')
    expect(document.getElementById('ui5-token-delete-info-de')?.textContent).toBe('Löschbar')
    wrapper.unmount()
    const custom = mount(Ui5Token, { props: { id: 'token2', text: 'Fruit', deleteTooltip: 'Remove' } })
    expect(custom.get('#token2-icon .sapUiIconTitle').attributes('title')).toBe('Remove')
    custom.unmount()
  })
})
