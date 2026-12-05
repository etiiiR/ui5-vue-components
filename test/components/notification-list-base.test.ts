import type { Ui5NotificationListBaseProps } from '../../packages/ui5-vue/src/ui5NotificationListBase'
import { describe, expect, it, vi } from 'vitest'
import { createUi5NotificationListBaseApi } from '../../packages/ui5-vue/src/ui5NotificationListBase'
import { ui5NotificationListBaseMetadata } from '../../packages/ui5-vue/src/ui5NotificationListBaseMetadata'

describe('sap.m.NotificationListBase metadata', () => {
  it('preserves its abstract type, inherited metadata and deprecations', () => {
    expect(ui5NotificationListBaseMetadata.getName()).toBe('sap.m.NotificationListBase')
    expect(ui5NotificationListBaseMetadata.isA('sap.m.ListItemBase')).toBe(true)
    expect(ui5NotificationListBaseMetadata.getDefaultAggregationName()).toBe('buttons')
    expect(ui5NotificationListBaseMetadata.getProperties()).toMatchObject({
      priority: { type: 'sap.ui.core.Priority', defaultValue: 'None' },
      title: { type: 'string', defaultValue: '' },
      datetime: { defaultValue: '', deprecatedSince: '1.123' },
      showButtons: { defaultValue: true },
      showCloseButton: { defaultValue: true },
      authorName: { defaultValue: '', deprecatedSince: '1.123' },
      authorPicture: { deprecatedSince: '1.123' },
    })
    expect(ui5NotificationListBaseMetadata.getAggregation('buttons')).toMatchObject({ multiple: true, type: 'sap.m.Button' })
    expect(ui5NotificationListBaseMetadata.getEvent('close')).toBeDefined()
  })
})

describe('sap.m.NotificationListBase API foundation', () => {
  it('updates properties, supports inherited ListItemBase APIs and button aggregation methods', () => {
    const values: Ui5NotificationListBaseProps = { title: 'Message', type: 'Inactive' }
    const updates: unknown[][] = []
    const api = createUi5NotificationListBaseApi('notification', values, ui5NotificationListBaseMetadata, (name, value) => updates.push([name, value]), vi.fn())
    const firstButton = { text: 'Open' }
    const secondButton = { text: 'Dismiss' }

    expect(api.getTitle()).toBe('Message')
    expect(api.setPriority('High')).toBe(api)
    expect(api.setSelected(true)).toBe(api)
    expect(api.getPriority()).toBe('High')
    expect(api.getSelected()).toBe(true)
    expect(updates).toEqual([['priority', 'High'], ['selected', true]])
    api.addButton(firstButton).insertButton(secondButton, 0)
    expect(api.getButtons()).toEqual([secondButton, firstButton])
    expect(api.removeButton(0)).toBe(secondButton)
    expect(api.removeAllButtons()).toEqual([firstButton])
  })

  it('fires close without destroying the notification', () => {
    const emitClose = vi.fn()
    const api = createUi5NotificationListBaseApi('notification', {}, ui5NotificationListBaseMetadata, vi.fn(), emitClose)
    expect(api.close()).toBe(api)
    expect(emitClose).toHaveBeenCalledOnce()
    expect(emitClose.mock.calls[0]?.[0]).toMatchObject({ type: 'close', target: api })
  })
})
