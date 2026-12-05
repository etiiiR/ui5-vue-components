import type { Component } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import * as cardStories from '../../packages/ui5-vue/src/Ui5IntegrationCard.stories'
import * as linkStories from '../../packages/ui5-vue/src/Ui5SmartLink.stories'
import SimpleFormMigrationSample from '../../src/samples/SimpleFormMigrationSample.vue'

const inlineCard = cardStories.InlineManifest.render!
const oneTarget = linkStories.OneTarget.render!

describe('migration samples', () => {
  it('binds inline manifest data and reports an item action', async () => {
    const wrapper = mount(inlineCard(cardStories.InlineManifest.args!, {} as Parameters<typeof inlineCard>[1]) as Component)
    await flushPromises()
    expect(wrapper.text()).toContain('Open shipments')
    const shipment = wrapper.findAll('button').find(button => button.text() === 'SH-006')
    expect(shipment).toBeDefined()
    await shipment!.trigger('click')
    expect(wrapper.get('[role="status"]').text()).toContain('Custom action for shipment SH-006')
    wrapper.unmount()
  })

  it('loads a manifest from a URL and retries a failed card request', async () => {
    const render = cardStories.UrlManifestAndRequestFailure.render!
    const args = cardStories.UrlManifestAndRequestFailure.args!
    const wrapper = mount(render(args, {} as Parameters<typeof render>[1]) as Component)
    try {
      const button = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!
      await vi.waitFor(() => expect(wrapper.text()).toContain('SH-006'), { timeout: 2000 })
      await button('Simulate request failure').trigger('click')
      await vi.waitFor(() => expect(wrapper.get('[role="alert"]').text()).toContain('503'), { timeout: 2000 })
      await button('Retry request').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('SH-006'), { timeout: 2000 })
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('passes mapped semantic attributes on keyboard navigation to a single target', async () => {
    const wrapper = mount(oneTarget({}, {} as Parameters<typeof oneTarget>[1]) as Component, { attachTo: document.body })
    const link = wrapper.get('a, [role="button"]')
    await link.trigger('keydown', { key: ' ' })
    await link.trigger('keyup', { key: ' ' })
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('Available targets: 1.')
    expect(wrapper.get('[role="status"]').text()).toContain('ID=SO-0042')
    wrapper.unmount()
  })

  it('shows multiple semantic targets and handles an object with no targets', async () => {
    for (const [story, count] of [[linkStories.NoTargets, 0], [linkStories.MultipleTargets, 4]] as const) {
      const render = story.render!
      const wrapper = mount(render({}, {} as Parameters<typeof render>[1]) as Component, {
        attachTo: document.body,
        global: { stubs: { teleport: true } },
      })
      try {
        await wrapper.get('a').trigger('click')
        await vi.waitFor(() => expect(wrapper.get('[role="status"]').text()).toContain(`Available targets: ${count}.`))
        expect(wrapper.get('[role="status"]').text()).not.toContain('Destination:')
        if (count > 1)
          await vi.waitFor(() => expect(wrapper.text()).toMatch(/Manage\s+Products/))
      }
      finally {
        wrapper.unmount()
      }
    }
  })

  it('keeps migrated address values through a display mode round trip', async () => {
    const wrapper = mount(SimpleFormMigrationSample)
    const name = wrapper.get('input[required], input[aria-required="true"]')
    await name.setValue('Ada Keller')
    await wrapper.get('button').trigger('click')
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.text()).toContain('Ada Keller')
    expect(wrapper.text()).toContain('Bahnhofstrasse 12')
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('input[required], input[aria-required="true"]').element).toHaveProperty('value', 'Ada Keller')
    wrapper.unmount()
  })
})
