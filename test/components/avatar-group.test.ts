import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { ui5AvatarGroupAdjust, ui5AvatarGroupAvatarsToShow, ui5FloorWithTolerance } from '../../packages/ui5-vue/src/ui5AvatarGroup'
import Ui5AvatarGroup from '../../packages/ui5-vue/src/Ui5AvatarGroup.vue'
import Ui5AvatarGroupItem from '../../packages/ui5-vue/src/Ui5AvatarGroupItem.vue'
import Ui5FAvatar from '../../packages/ui5-vue/src/Ui5FAvatar.vue'

describe('sap.f.AvatarGroup', () => {
  it('renders the SAPUI5 group markup and colors', () => {
    const w = mount(Ui5AvatarGroup, { props: { items: [{ initials: 'AB' }, { initials: 'CD' }] } })
    const root = w.get('.sapFAvatarGroup')
    expect(root.classes()).toEqual(expect.arrayContaining(['sapFAvatarGroupGroup', 'sapFAvatarGroupS']))
    expect(root.attributes('role')).toBe('button')
    expect(root.attributes('aria-label')).toContain('Conjoined avatars, 2 avatars displayed, 0 avatars hidden')
    const items = w.findAll('.sapFAvatarGroupItem')
    expect(items).toHaveLength(2)
    expect(items[1]!.find('.sapFAvatar').classes()).toContain('sapFAvatarColorAccent2')
    expect(items[0]!.find('.sapFAvatar').classes()).toContain('sapFAvatarBorder')
  })
  it('reads Ui5AvatarGroupItem children and makes Individual items focusable', () => {
    const w = mount(Ui5AvatarGroup, { props: { groupType: 'Individual' }, slots: { default: () => [h(Ui5AvatarGroupItem, { initials: 'XY', tooltip: 'Tip' })] } })
    expect(w.get('.sapFAvatarGroupItem').attributes()).toMatchObject({ tabindex: '0', title: 'Tip' })
    expect(w.attributes('role')).toBeUndefined()
  })
  it('fires press with the group type and overflow info', async () => {
    const w = mount(Ui5AvatarGroup, { props: { items: [{ initials: 'AB' }] } })
    await w.trigger('click')
    expect(w.emitted('press')?.[0]?.[0]).toMatchObject({ groupType: 'Group', overflowButtonPressed: false, avatarsDisplayed: 1 })
  })
  it('does not fire press when non-interactive', async () => {
    const w = mount(Ui5AvatarGroup, { props: { interactive: false, items: [{ initials: 'AB' }] } })
    await w.trigger('click')
    expect(w.emitted('press')).toBeUndefined()
    expect(w.classes()).toContain('sapFAvatarGroupNonInteractive')
  })
  it('computes the displayed avatars like AvatarGroup#_getAvatarsToShow', () => {
    expect(ui5FloorWithTolerance(2.995)).toBe(3)
    expect(ui5FloorWithTolerance(2.5)).toBe(2)
    expect(ui5AvatarGroupAvatarsToShow(240, 3, 1.75, 16)).toBe(Math.floor((240 - 48) / 28) + 1)
    expect(ui5AvatarGroupAdjust(5, 200)).toBe(3)
    expect(ui5AvatarGroupAdjust(5, 20)).toBe(4)
  })
  it('sap.f.Avatar renders the sap.m markup', () => {
    const w = mount(Ui5FAvatar, { props: { initials: 'JD' } })
    expect(w.get('.sapFAvatar').classes()).toContain('sapFAvatarInitials')
  })
})
