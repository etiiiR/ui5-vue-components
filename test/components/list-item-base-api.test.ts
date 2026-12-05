import type { Ui5ListItemBaseProps } from '../../packages/ui5-vue/src/ui5ListItemBase'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createUi5ListItemBasePropertyApi } from '../../packages/ui5-vue/src/ui5ListItemBaseApi'
import { ui5ListItemBaseMetadata } from '../../packages/ui5-vue/src/ui5ListItemBaseMetadata'

describe('sap.m.ListItemBase metadata contract', () => {
  it('matches its pinned properties, default actions aggregation, association and event deprecations', () => {
    expect(ui5ListItemBaseMetadata.getName()).toBe('sap.m.ListItemBase')
    expect(ui5ListItemBaseMetadata.getParent()?.getName()).toBe('sap.ui.core.Control')
    expect(ui5ListItemBaseMetadata.getDefaultAggregationName()).toBe('actions')
    expect(ui5ListItemBaseMetadata.getProperties()).toMatchObject({
      type: { type: 'sap.m.ListType', defaultValue: 'Inactive' },
      visible: { type: 'boolean', defaultValue: true, bindable: true },
      unread: { type: 'boolean', defaultValue: false },
      selected: { type: 'boolean', defaultValue: false, bindable: true },
      counter: { type: 'int', defaultValue: null },
      highlight: { defaultValue: 'None', since: '1.44.0' },
      highlightText: { defaultValue: '', since: '1.62' },
      navigated: { defaultValue: false, since: '1.72' },
    })
    expect(ui5ListItemBaseMetadata.getAggregation('actions')).toMatchObject({ multiple: true, since: '1.137' })
    expect(ui5ListItemBaseMetadata.getAssociation('ariaLabelledBy')).toMatchObject({ multiple: true, since: '1.28.0' })
    expect(ui5ListItemBaseMetadata.getEvent('tap')).toMatchObject({ deprecatedSince: '1.20.0' })
    expect(ui5ListItemBaseMetadata.getEvent('detailTap')).toMatchObject({ deprecatedSince: '1.20.0' })
    expect(ui5ListItemBaseMetadata.getEvent('press')?.deprecatedSince).toBeUndefined()
    expect(ui5ListItemBaseMetadata.getEvent('detailPress')?.deprecatedSince).toBeUndefined()
  })
})

describe('sap.m.ListItemBase selection helpers', () => {
  function createApi(mode: string, includeItemInSelection = false, type: Ui5ListItemBaseProps['type'] = 'Inactive') {
    const values: Ui5ListItemBaseProps = { type, visible: true, selected: false }
    const self = { id: 'item' }
    return createUi5ListItemBasePropertyApi(
      values,
      () => self,
      () => self,
      () => mode,
      () => {},
      { getIncludeItemInSelection: () => includeItemInSelection, isDesktop: () => true },
    )
  }

  it('includes every selectable item in SingleSelectMaster mode', () => {
    expect(createApi('SingleSelectMaster').isIncludedIntoSelection()).toBe(true)
  })

  it.each(['SingleSelectLeft', 'SingleSelect', 'MultiSelect'])('uses includeItemInSelection for %s mode', (mode) => {
    expect(createApi(mode).isIncludedIntoSelection()).toBe(false)
    expect(createApi(mode, true).isIncludedIntoSelection()).toBe(true)
  })

  it('never includes items in non-selection modes', () => {
    expect(createApi('None', true).isIncludedIntoSelection()).toBe(false)
    expect(createApi('Delete', true).isIncludedIntoSelection()).toBe(false)
  })

  it('treats selection and active item types as actionable', () => {
    expect(createApi('SingleSelectMaster').isActionable()).toBe(true)
    expect(createApi('None', false, 'Inactive').isActionable()).toBe(false)
    expect(createApi('None', false, 'Detail').isActionable()).toBe(false)
    expect(createApi('None', false, 'Navigation').isActionable()).toBe(true)
  })

  it('limits device-checked actionability to desktop devices', () => {
    expect(createApi('None', false, 'Active').isActionable(true)).toBe(true)
    const api = createUi5ListItemBasePropertyApi(
      { type: 'Active' },
      () => ({ id: 'item' }),
      () => ({ id: 'item' }),
      () => 'None',
      () => {},
      { isDesktop: () => false },
    )
    expect(api.isActionable(true)).toBe(false)
    expect(api.isActionable()).toBe(true)
  })

  it('uses pinned sap.m resource bundle text for list accessibility in regional locales', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'fr-CA'
    const api = createUi5ListItemBasePropertyApi(
      { type: 'Active', selected: false, unread: true, counter: 2, highlight: 'Error' },
      () => ({ id: 'localized-item' }),
      () => ({ id: 'localized-item' }),
      () => 'SingleSelect',
      () => {},
      { getAriaRole: () => 'list', getShowUnread: () => true },
    )

    expect(api.getAccessibilityInfo()).toEqual({
      type: 'Élément de liste',
      description: 'Erreur . Non lu . Nombre 2 . Est actif . Non sélectionné',
      focusable: true,
    })
    document.documentElement.lang = previousLanguage
  })

  it('uses the list item as an event handler context when no listener is supplied', () => {
    const api = createApi('None')
    let handlerSourceId: string | undefined
    api.attachPress(function (this: { id: string }) {
      handlerSourceId = this.id
    })

    api.firePress()

    expect(handlerSourceId).toBe('item')
  })

  it('uses a visible Navigation ListItemAction for effective type and actionability', () => {
    const action = h({ name: 'Ui5ListItemAction' }, { type: 'Navigation', visible: true })
    const api = createUi5ListItemBasePropertyApi(
      { type: 'Active' },
      () => ({ id: 'item' }),
      () => ({ id: 'item' }),
      () => 'None',
      () => {},
      { getAriaRole: () => 'list' },
      () => [action],
    )

    expect(api.getEffectiveType()).toBe('Navigation')
    expect(api.hasActiveType()).toBe(true)
    expect(api.isActionable()).toBe(true)
    expect(api.getAccessibilityInfo().description).toContain('Has Details')
  })

  it('informs its owning list before changing a selectable item', () => {
    const values: Ui5ListItemBaseProps = { type: 'Active', selected: false }
    const selectedChanges: boolean[] = []
    const self = { id: 'item' }
    const api = createUi5ListItemBasePropertyApi(
      values,
      (name, value) => {
        if (name === 'selected')
          values.selected = Boolean(value)
        return self
      },
      () => self,
      () => 'MultiSelect',
      () => {},
      { informSelectedChange: value => selectedChanges.push(value) },
    )

    expect(api.setSelected(true)).toBe(self)
    expect(selectedChanges).toEqual([true])
    expect(values.selected).toBe(true)
  })

  it('keeps action aggregation mutations chainable and reports the updated vnode aggregation', () => {
    const first = h('button', { key: 'first' }, 'First')
    const second = h('button', { key: 'second' }, 'Second')
    const third = h('button', { key: 'third' }, 'Third')
    const emitted = vi.fn()
    const self = { id: 'item-with-actions' }
    const api = createUi5ListItemBasePropertyApi(
      {},
      () => self,
      () => self,
      () => 'None',
      () => {},
      {},
      () => [first],
      () => {},
      emitted,
    )

    expect(api.addAction(third)).toBe(self)
    expect(api.insertAction(second, 1)).toBe(self)
    expect(api.getActions()).toEqual([first, second, third])
    expect(api.indexOfAction(second)).toBe(1)
    expect(api.removeAction(third)).toBe(third)
    expect(api.getActions()).toEqual([first, second])
    expect(emitted).toHaveBeenLastCalledWith([first, second])
    expect(api.removeAllActions()).toEqual([first, second])
    expect(api.getActions()).toEqual([])
  })

  it('preserves UI5 event data, listener context, source identity and detach behavior', () => {
    const self = { id: 'item-event-source' }
    const emitted = vi.fn()
    const api = createUi5ListItemBasePropertyApi({}, () => self, () => self, () => 'None', () => {}, {}, () => [], emitted)
    const data = { reason: 'consumer' }
    const listener = { id: 'listener-context' }
    const handler = vi.fn(function (this: unknown, _event?: { type?: string, parameters?: object }, _data?: unknown) {
      expect(this).toBe(listener)
    })

    api.attachPress(data, handler, listener)
    expect(api.firePress()).toBe(self)
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[0]).toMatchObject({ type: 'press', target: self })
    expect(handler.mock.calls[0]?.[1]).toBe(data)
    expect(emitted).toHaveBeenCalledWith('press', handler.mock.calls[0]?.[0])
    expect(Object.isFrozen(handler.mock.calls[0]?.[0]?.parameters)).toBe(true)

    api.detachPress(handler, listener)
    api.firePress()
    expect(handler).toHaveBeenCalledOnce()
  })
})
