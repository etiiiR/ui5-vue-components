import type { Ui5SplitAppPublicApi } from '../../packages/ui5-vue/src/ui5SplitApp'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5SplitApp from '../../packages/ui5-vue/src/Ui5SplitApp.vue'
import { ui5SplitAppMetadata } from '../../packages/ui5-vue/src/ui5SplitAppMetadata'

describe('sap.m.SplitApp', () => {
  it('extends SplitContainer behavior and renders the SplitApp root class', () => {
    const wrapper = mount(Ui5SplitApp, { props: {
      width: '40rem',
      height: '20rem',
      masterPages: [{ id: 'master', title: 'Master' }],
      detailPages: [{ id: 'detail', title: 'Detail' }],
      initialMaster: 'master',
      initialDetail: 'detail',
    } })
    const api = wrapper.vm as unknown as Ui5SplitAppPublicApi

    expect(wrapper.classes()).toContain('sapMSplitApp')
    expect(wrapper.classes()).toContain('sapMSplitContainer')
    expect(wrapper.get('.sapMSplitContainerMaster').text()).toContain('Master')
    expect(wrapper.get('.sapMSplitContainerDetail').text()).toContain('Detail')
    expect(api.getMetadata()).toBe(ui5SplitAppMetadata)
    expect(api.isA(['sap.m.SplitApp', 'sap.m.SplitContainer', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getHomeIcon()).toBeNull()
    expect(api.setMode('StretchCompressMode').getMode()).toBe('StretchCompressMode')
    expect(api.getMode()).toBe('StretchCompressMode')
  })

  it('supports reactive homeIcon API and Vue update binding', async () => {
    const wrapper = mount(Ui5SplitApp)
    const api = wrapper.vm as unknown as Ui5SplitAppPublicApi
    const icon = { phone: '/phone.png', tablet: '/tablet.png' }

    expect(api.setHomeIcon(icon).getProperty('homeIcon')).toEqual(icon)
    expect(wrapper.emitted('update:homeIcon')).toEqual([[icon]])
    await wrapper.setProps({ homeIcon: '/home.png' })
    expect(api.getHomeIcon()).toBe('/home.png')
  })

  it('renders SplitAppRenderer BackgroundHelper classes, styles and the -BG image tag', async () => {
    const wrapper = mount(Ui5SplitApp, { props: { id: 'sa', backgroundColor: '#fafafa', backgroundImage: 'bg.png', backgroundOpacity: 0.6 }, attrs: { class: 'custom' } })
    const api = wrapper.vm as unknown as Ui5SplitAppPublicApi
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMSplitContainer', 'sapMSplitApp', 'sapUiGlobalBackgroundColor', 'custom']))
    expect(wrapper.attributes('style')).toContain('background-image: none')
    expect(wrapper.attributes('style')).toContain('background-color: rgb(250, 250, 250)')
    const bg = wrapper.element.firstElementChild as HTMLElement
    expect(bg.id).toBe('sa-BG')
    expect(bg.className).toBe('sapMSplitContainerBG sapUiGlobalBackgroundImage')
    expect(bg.style.backgroundSize).toBe('cover')
    expect(bg.style.opacity).toBe('0.6')
    api.setBackgroundOpacity(0.3)
    await wrapper.vm.$nextTick()
    expect(bg.style.opacity).toBe('0.3')
  })
})
