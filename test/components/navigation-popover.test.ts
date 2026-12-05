import type { Ui5NavigationPopoverInnerNavigateEvent } from '../../packages/ui5-vue/src/ui5NavigationPopover'
import { createODataV4Model } from '@ui5-vue/odata'
import { retrieveUi5NavigationAnnotations } from '@ui5-vue/odata/navigationAnnotations'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5CheckBox from '../../packages/ui5-vue/src/Ui5CheckBox.vue'
import {
  calculateUi5SemanticAttributes,
  retrieveUi5NavigationTargets,
  Ui5LinkData,
  ui5NavigationPopoverDirectLink,
  ui5NavigationPopoverMainLink,
  ui5NavigationPopoverStableId,
  ui5PersonalizationEnabled,
  ui5WhitespaceReplacer,
  updateUi5ActionVisibility,
} from '../../packages/ui5-vue/src/ui5NavigationPopover'
import Ui5NavigationPopover from '../../packages/ui5-vue/src/Ui5NavigationPopover.vue'
import Ui5NavigationPopoverHandler from '../../packages/ui5-vue/src/Ui5NavigationPopoverHandler.vue'
import Ui5SemanticObjectController from '../../packages/ui5-vue/src/Ui5SemanticObjectController.vue'
import { createSampleNavigationService, parseSampleShellHash } from '../../src/samples/navigationServiceSample'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.ui.comp.navpopover.LinkData', () => {
  it('has the LinkItem / LinkData defaults and converts to JSON', () => {
    const link = new Ui5LinkData()
    expect(link.getJson()).toEqual({ key: undefined, href: null, internalHref: null, text: null, target: null, description: undefined, visible: true, press: null, isSuperiorAction: undefined })
    link.setText('Manage').setHref('#A-b').setKey('A-b').setIsSuperiorAction(true)
    expect(link.getInitiallyVisible()).toBe(true)
    expect(Ui5LinkData.convert2Json([link])[0]).toMatchObject({ key: 'A-b', text: 'Manage', href: '#A-b', isSuperiorAction: true })
  })
})

describe('navigation popover rules', () => {
  it('replaces whitespaces like sap/base/strings/whitespaceReplacer', () => {
    expect(ui5WhitespaceReplacer('Foo    bar')).toBe('Foo    bar')
    expect(ui5WhitespaceReplacer('a\tb')).toBe('a  b')
    expect(ui5WhitespaceReplacer('a b')).toBe('a b')
  })

  it('takes the main link title from the id, the link text, and hides both for an empty id', () => {
    const main = new Ui5LinkData({ text: 'Display Fact Sheet', href: '#P-display', description: 'Sub' })
    expect(ui5NavigationPopoverMainLink('HT-1000', main)).toMatchObject({ title: 'HT-1000', subtitle: 'Sub', href: '#P-display' })
    expect(ui5NavigationPopoverMainLink(undefined, main).title).toBe('Display Fact Sheet')
    expect(ui5NavigationPopoverMainLink('', main).title).toBe('')
  })

  it('offers a direct link only for one navigation target without extra content', () => {
    const withHref = ui5NavigationPopoverMainLink('x', new Ui5LinkData({ href: '#a-b' }))
    const noHref = ui5NavigationPopoverMainLink('x', null)
    expect(ui5NavigationPopoverDirectLink(withHref, 0, false)).toEqual({ kind: 'main' })
    expect(ui5NavigationPopoverDirectLink(withHref, 0, true)).toBeNull()
    expect(ui5NavigationPopoverDirectLink(withHref, 1, false)).toBeNull()
    expect(ui5NavigationPopoverDirectLink(noHref, 1, false)).toEqual({ kind: 'action', index: 0 })
    expect(ui5NavigationPopoverDirectLink(noHref, 2, false)).toBeNull()
  })

  it('sorts the stable id of the popover alphabetically', () => {
    expect(ui5NavigationPopoverStableId('Supplier', ['Product', 'Order'])).toBe('sapuicompnavpopoverNavigationPopover---Order--Product--Supplier')
  })

  it('shows only superior links, or the first three, for many links with personalization', () => {
    const json = (count: number, superior?: number) => Array.from({ length: count }, (_, index) => new Ui5LinkData({ key: `k${index}`, isSuperiorAction: index === superior }).getJson())
    expect(updateUi5ActionVisibility(json(11), true).map(action => action.visible).filter(Boolean)).toHaveLength(3)
    expect(updateUi5ActionVisibility(json(4, 2), true).map(action => action.visible)).toEqual([false, false, true, false])
    expect(updateUi5ActionVisibility(json(11), false).every(action => action.visible)).toBe(true)
    const withoutKey = [new Ui5LinkData({ text: 'x' }).getJson(), ...json(11)]
    expect(updateUi5ActionVisibility(withoutKey, true)[0]!.visible).toBe(true)
  })

  it('enables the personalization only for keyed actions and lets the controller override per field', () => {
    const keyed = [new Ui5LinkData({ key: 'a' }).getJson()]
    expect(ui5PersonalizationEnabled([new Ui5LinkData().getJson()], true, null, 'f')).toBe(false)
    expect(ui5PersonalizationEnabled(keyed, true, null, 'f')).toBe(true)
    expect(ui5PersonalizationEnabled(keyed, true, { f: false }, 'f')).toBe(false)
  })
})

describe('retrieveUi5NavigationTargets', () => {
  it('splits the links into the main navigation (primary intent), own navigation and available actions', async () => {
    const service = createSampleNavigationService({ currentHash: '#Product-overview?x=1' })
    const targets = await retrieveUi5NavigationTargets({ service, semanticObject: 'Product', semanticAttributes: { Product: { ProductId: 'HT-1000' } }, unavailableActions: { Product: ['obsolete'] } })
    expect(targets.mainNavigation?.getHref()).toBe('#Product-displayFactSheet?ProductId=HT-1000')
    expect(targets.mainNavigation?.getText()).toBe('Display Fact Sheet')
    expect(targets.ownNavigation?.getKey()).toBe('Product-overview')
    expect(targets.availableActions.map(action => action.getKey())).toEqual(['Product-manage'])
    expect(targets.availableActions[0]!.getIsSuperiorAction()).toBe(true)
  })

  it('uses the main navigation id as main navigation text without a primary intent and lists additional semantic objects', async () => {
    const service = createSampleNavigationService({ primaryAction: 'none' })
    const targets = await retrieveUi5NavigationTargets({ service, semanticObject: 'Supplier', additionalSemanticObjects: ['SalesOrder'], mainNavigationId: 'ACME' })
    expect(targets.mainNavigation?.getText()).toBe('ACME')
    expect(targets.mainNavigation?.getHref()).toBeNull()
    expect(targets.availableActions.map(action => action.getText())).toEqual(['Display Supplier', 'Manage Suppliers', 'Manage Sales Orders'])
  })

  it('returns no targets without a navigation service', async () => {
    expect(await retrieveUi5NavigationTargets({ service: null, semanticObject: 'Product' })).toEqual({ mainNavigation: undefined, ownNavigation: undefined, availableActions: [] })
  })

  it('parses shell hashes', () => {
    expect(parseSampleShellHash('#Product-manage?A=1')).toMatchObject({ semanticObject: 'Product', action: 'manage', params: { A: ['1'] } })
  })
})

describe('semantic attributes', () => {
  const context = { ProductId: 'HT-1000', Name: 'Notebook', Empty: null, Missing: undefined, Nested: { a: 1 }, Price: 10 }

  it('drops null, undefined and plain object values and maps the own field to the semantic object', () => {
    const attributes = calculateUi5SemanticAttributes({ semanticObject: 'Product', fieldName: 'ProductId', mapFieldToSemanticObject: true, context })
    expect(attributes.Product).toEqual({ Product: 'HT-1000', Name: 'Notebook', Price: 10 })
    // The own field is mapped for every semantic object, also for the unmapped one (NavigationPopoverHandler#_getMappingRules).
    expect(attributes['']).toEqual({ Product: 'HT-1000', Name: 'Notebook', Price: 10 })
  })

  it('does not rename the field with mapFieldToSemanticObject false', () => {
    const attributes = calculateUi5SemanticAttributes({ semanticObject: 'Product', fieldName: 'ProductId', mapFieldToSemanticObject: false, context })
    expect(attributes.Product).toEqual({ ProductId: 'HT-1000', Name: 'Notebook', Price: 10 })
  })

  it('lets the SemanticObjectMapping annotation take priority and the field map apply otherwise', () => {
    const mapped = calculateUi5SemanticAttributes({ semanticObject: 'Product', fieldName: 'ProductId', mapFieldToSemanticObject: true, context, semanticObjectMappings: { Product: { Name: 'Title' } } })
    expect(mapped.Product).toEqual({ ProductId: 'HT-1000', Title: 'Notebook', Price: 10 })
    const fieldMap = calculateUi5SemanticAttributes({ semanticObject: 'Product', fieldName: 'ProductId', mapFieldToSemanticObject: true, context, fieldSemanticObjectMap: { Name: 'Supplier' } })
    expect(fieldMap.Product).toEqual({ Product: 'HT-1000', Supplier: 'Notebook', Price: 10 })
  })

  it('takes the value of the current field on a clash', () => {
    const attributes = calculateUi5SemanticAttributes({ semanticObject: 'Product', fieldName: 'ProductId', mapFieldToSemanticObject: true, context: { Alias: 'x', ProductId: 'HT-1000' }, fieldSemanticObjectMap: { Alias: 'Product' } })
    expect(attributes.Product!.Product).toBe('HT-1000')
  })
})

describe('ui5NavigationPopover', () => {
  it('renders the NavigationPopover structure with main link, actions, separator and personalization', async () => {
    const wrapper = mount(Ui5NavigationPopover, {
      props: {
        id: 'np',
        open: true,
        source: null,
        mainNavigationId: 'HT-1000',
        mainNavigation: new Ui5LinkData({ text: 'Fact', href: '#P-display', description: 'Sub title' }),
        availableActions: [new Ui5LinkData({ key: 'a', text: 'Manage', href: '#P-manage' }), new Ui5LinkData({ key: 'b', text: 'Overview', href: '#P-overview', description: 'Group' })],
        availableActionsPersonalizationText: 'More Links',
        enableAvailableActionsPersonalization: true,
      },
      attachTo: document.body,
    })
    await flushPromises()
    const popover = document.querySelector('.sapMPopover.navigationPopover')!
    expect(popover).not.toBeNull()
    expect(popover.querySelector('.navigationPopoverTitleH1.navigationPopoverHeader a.sapMLnk.sapFontHeader5Size')?.textContent).toBe('HT-1000')
    expect(popover.querySelector('.navigationPopoverHeader a')?.getAttribute('href')).toBe('#P-display')
    expect(popover.querySelector('.navigationPopoverHeader .sapMText')?.textContent).toBe('Sub title')
    expect(popover.querySelector('.navigationPopoverSeparator')).not.toBeNull()
    const groups = popover.querySelectorAll('.navigationPopoverAvailableLinks > .sapMFlexItem')
    expect([...groups].map(group => group.className.match(/navigationPopoverAvailableLink\w+/)?.[0])).toEqual(['navigationPopoverAvailableLinkWithoutGroup', 'navigationPopoverAvailableLinkGroup'])
    expect(popover.querySelector('.navigationPopoverPersonalizationButton button')?.textContent?.trim()).toBe('More Links')
    wrapper.unmount()
  })

  it('fires navigate with text and href and the personalization press', async () => {
    const wrapper = mount(Ui5NavigationPopover, {
      props: { id: 'np', open: true, mainNavigation: new Ui5LinkData({ text: 'Fact', href: '#P-display' }), availableActions: [new Ui5LinkData({ key: 'a', text: 'Manage', href: '#P-manage', internalHref: '#internal' })], availableActionsPersonalizationText: 'More', enableAvailableActionsPersonalization: true },
      attachTo: document.body,
    })
    await flushPromises()
    const preventNavigation = (event: Event) => event.preventDefault()
    document.addEventListener('click', preventNavigation)
    document.querySelector<HTMLElement>('.navigationPopoverAvailableLinks a')!.click()
    document.querySelector<HTMLElement>('.navigationPopoverPersonalizationButton button')!.click()
    document.removeEventListener('click', preventNavigation)
    expect(wrapper.emitted('navigate')![0]![0]).toEqual({ text: 'Manage', href: '#P-manage', internalHref: '#internal' })
    expect(wrapper.emitted('availableActionsPersonalizationPress')).toHaveLength(1)
    wrapper.unmount()
  })

  it('exposes getDirectLink / hasContent', async () => {
    const wrapper = mount(Ui5NavigationPopover, { props: { id: 'np', mainNavigation: new Ui5LinkData({ text: 'Fact', href: '#P-display' }), mainNavigationId: 'HT' } })
    const api = wrapper.vm as unknown as { getDirectLink: () => { getHref: () => string } | null, hasContent: () => boolean, addAvailableAction: (link: Ui5LinkData) => void }
    expect(api.getDirectLink()?.getHref()).toBe('#P-display')
    expect(api.hasContent()).toBe(true)
    api.addAvailableAction(new Ui5LinkData({ text: 'x', href: '#a-b' }))
    expect(api.getDirectLink()).toBeNull()
  })
})

function mountHandler(props: Record<string, unknown> = {}, handlers: Record<string, unknown> = {}) {
  const opener = document.createElement('button')
  opener.id = 'link'
  opener.textContent = 'HT-1000'
  document.body.append(opener)
  const navigated: string[] = []
  const service = createSampleNavigationService({ onNavigate: hash => navigated.push(hash) })
  const wrapper = mount(Ui5NavigationPopoverHandler, {
    props: { control: 'link', semanticObject: 'Product', fieldName: 'ProductId', context: { ProductId: 'HT-1000' }, navigationService: service, ...props, ...handlers },
    attachTo: document.body,
  })
  const api = wrapper.vm as unknown as { openPopover: () => Promise<void>, getSemanticObjectValue: () => unknown }
  return { wrapper, api, navigated }
}

describe('ui5NavigationPopoverHandler', () => {
  it('determines the targets and opens the popover with the control text as main link', async () => {
    const { wrapper, api } = mountHandler()
    expect(api.getSemanticObjectValue()).toBe('HT-1000')
    await api.openPopover()
    await flushPromises()
    const container = document.querySelector('.navigationPopover .navigationPopover, .navigationPopover')!
    expect(container).not.toBeNull()
    expect(document.querySelector('.navigationPopoverHeader a')?.textContent).toBe('HT-1000')
    expect(document.querySelector('.navigationPopoverHeader a')?.getAttribute('href')).toBe('#/Product-displayFactSheet?Product=HT-1000')
    expect([...document.querySelectorAll('.navigationPopoverAvailableLinks a')].map(link => link.textContent)).toEqual(['Manage Products'])
    wrapper.unmount()
  })

  it('fires beforePopoverOpens and waits for open(); the application can change the semantic attributes', async () => {
    const getLinks: unknown[] = []
    const events: string[] = []
    let open: (() => void) | undefined
    const { wrapper, api } = mountHandler({ navigationService: createSampleNavigationService({ onGetLinks: filters => getLinks.push(filters[0]!.params) }) }, {
      onBeforePopoverOpens: (event: { semanticObject: string, setSemanticAttributes: (a: Record<string, unknown>, so?: string) => void, setAppStateKey: (k: string) => void, open: () => void }) => {
        events.push(event.semanticObject)
        event.setSemanticAttributes({ Custom: 'x' })
        open = event.open
      },
    })
    const promise = api.openPopover()
    await flushPromises()
    expect(events).toEqual(['Product'])
    expect(getLinks).toHaveLength(0)
    open!()
    await promise
    expect(getLinks).toEqual([{ Custom: 'x' }])
    wrapper.unmount()
  })

  it('fires navigationTargetsObtained and shows the popover only after show()', async () => {
    let show: ((...args: unknown[]) => void) | undefined
    const { wrapper, api } = mountHandler({}, {
      onNavigationTargetsObtained: (event: { actions: Ui5LinkData[], show: (...args: unknown[]) => void }) => {
        expect(event.actions.map(action => action.getKey())).toEqual(['Product-manage', 'Product-obsolete', 'Product-overview'])
        show = event.show
      },
    })
    const promise = api.openPopover()
    await flushPromises()
    expect(document.querySelector('.navigationPopover')).toBeNull()
    show!('Custom title', null, [new Ui5LinkData({ key: 'x-y', text: 'Own', href: '#X-y' }), new Ui5LinkData({ key: 'x-z', text: 'Own 2', href: '#X-z' })])
    await promise
    await flushPromises()
    expect(document.querySelector('.navigationPopoverHeader a')?.textContent).toBe('Custom title')
    expect([...document.querySelectorAll('.navigationPopoverAvailableLinks a')].map(link => link.textContent)).toEqual(['Own', 'Own 2'])
    wrapper.unmount()
  })

  it('applies the navigationTargetsObtainedCallback instead of the event', async () => {
    const { wrapper, api } = mountHandler({ navigationTargetsObtainedCallback: async (targets: { actions: Ui5LinkData[] }) => ({ actions: [...targets.actions, new Ui5LinkData({ key: 'c-d', text: 'Added', href: '#C-d', isSuperiorAction: true })] }) })
    await api.openPopover()
    await flushPromises()
    expect([...document.querySelectorAll('.navigationPopoverAvailableLinks a')].map(link => link.textContent)).toEqual(['Manage Products', 'Added'])
    wrapper.unmount()
  })

  it('navigates directly when only one target exists and calls beforeNavigationCallback first', async () => {
    const innerNavigate: Ui5NavigationPopoverInnerNavigateEvent[] = []
    const infos: unknown[] = []
    const { wrapper, api, navigated } = mountHandler({
      semanticObject: 'SalesOrder',
      beforeNavigationCallback: async (info: unknown) => {
        infos.push(info)
        return true
      },
    }, { onInnerNavigate: (event: Ui5NavigationPopoverInnerNavigateEvent) => innerNavigate.push(event) })
    await api.openPopover()
    await flushPromises()
    expect(document.querySelector('.navigationPopover')).toBeNull()
    expect(infos[0]).toMatchObject({ text: 'Manage Sales Orders', semanticObject: 'SalesOrder', originalId: 'link' })
    expect(innerNavigate[0]).toMatchObject({ href: '#/SalesOrder-manage?SalesOrder=HT-1000', internalHref: '#SalesOrder-manage?SalesOrder=HT-1000' })
    expect(navigated).toEqual(['SalesOrder-manage?SalesOrder=HT-1000'])
    wrapper.unmount()
  })

  it('does not navigate when beforeNavigationCallback resolves false', async () => {
    const { wrapper, api, navigated } = mountHandler({ semanticObject: 'SalesOrder', beforeNavigationCallback: async () => false })
    await api.openPopover()
    await flushPromises()
    expect(navigated).toEqual([])
    wrapper.unmount()
  })

  it('navigates from a link press of the popover', async () => {
    const innerNavigate: Ui5NavigationPopoverInnerNavigateEvent[] = []
    const { wrapper, api, navigated } = mountHandler({}, { onInnerNavigate: (event: Ui5NavigationPopoverInnerNavigateEvent) => innerNavigate.push(event) })
    await api.openPopover()
    await flushPromises()
    const prevent = (event: Event) => event.preventDefault()
    document.addEventListener('click', prevent)
    document.querySelector<HTMLElement>('.navigationPopoverAvailableLinks a')!.click()
    document.removeEventListener('click', prevent)
    await flushPromises()
    expect(innerNavigate[0]!.text).toBe('Manage Products')
    expect(navigated[0]).toMatch(/^Product-manage/)
    wrapper.unmount()
  })
})

describe('ui5SemanticObjectController', () => {
  it('registers the handlers below it, consumes their events and navigates', async () => {
    const opener = document.createElement('button')
    opener.id = 'link'
    document.body.append(opener)
    const navigated: string[] = []
    const events: string[] = []
    const service = createSampleNavigationService({ onNavigate: hash => navigated.push(hash) })
    const wrapper = mount({
      render: () => h(Ui5SemanticObjectController, {
        id: 'soc',
        navigationService: service,
        ignoredFields: 'A, B',
        onBeforePopoverOpens: (event: { open: () => void }) => {
          events.push('before')
          event.open()
        },
        onNavigate: (event: { text: string | null }) => events.push(`navigate:${event.text}`),
      }, () => h(Ui5NavigationPopoverHandler, { ref: 'handler', control: 'link', semanticObject: 'SalesOrder', fieldName: 'ProductId', context: { ProductId: '1' } })),
    }, { attachTo: document.body })
    await flushPromises()
    const controller = wrapper.findComponent(Ui5SemanticObjectController).vm as unknown as { isFieldIgnored: (field: string) => boolean, getDistinctSemanticObjects: () => Promise<Record<string, object>>, hasSemanticObjectLinks: (name: string) => boolean }
    expect(controller.isFieldIgnored('B')).toBe(true)
    expect(controller.isFieldIgnored('C')).toBe(false)
    await controller.getDistinctSemanticObjects()
    expect(controller.hasSemanticObjectLinks('Product')).toBe(true)
    expect(controller.hasSemanticObjectLinks('Nothing')).toBe(false)
    await (wrapper.findComponent(Ui5NavigationPopoverHandler).vm as unknown as { openPopover: () => Promise<void> }).openPopover()
    await flushPromises()
    expect(events).toEqual(['before', 'navigate:Manage Sales Orders'])
    expect(navigated).toHaveLength(1)
    wrapper.unmount()
  })

  it('overrides the personalization and the field mapping of its handlers', async () => {
    const opener = document.createElement('button')
    opener.id = 'link'
    document.body.append(opener)
    const service = createSampleNavigationService()
    const wrapper = mount({
      render: () => h(Ui5SemanticObjectController, { navigationService: service, enableAvailableActionsPersonalization: { ProductId: false }, mapFieldToSemanticObject: false }, () => h(Ui5NavigationPopoverHandler, { control: 'link', semanticObject: 'Product', fieldName: 'ProductId', context: { ProductId: 'HT-1000' } })),
    }, { attachTo: document.body })
    await flushPromises()
    const handler = wrapper.findComponent(Ui5NavigationPopoverHandler).vm as unknown as { openPopover: () => Promise<void>, getSemanticAttributes: () => Record<string, Record<string, unknown>> }
    await handler.openPopover()
    await flushPromises()
    expect(handler.getSemanticAttributes().Product).toEqual({ ProductId: 'HT-1000' })
    expect(document.querySelector('.navigationPopoverPersonalizationButton')).toBeNull()
    wrapper.unmount()
  })
})

it('applies the More Links selection on confirmation and leaves unkeyed links visible', async () => {
  const opener = document.createElement('button')
  opener.id = 'link-personalization-opener'
  document.body.append(opener)
  const visible = new Ui5LinkData({ key: 'a', text: 'One' })
  const hidden = new Ui5LinkData({ key: 'b', text: 'Two', visible: false })
  const unkeyed = new Ui5LinkData({ text: 'Permanent' })
  const wrapper = mount(Ui5NavigationPopover, {
    attachTo: document.body,
    props: { _container: true, source: opener, open: true, enableAvailableActionsPersonalization: true, availableActions: [visible, hidden, unkeyed] },
  })
  await flushPromises()
  document.querySelector<HTMLButtonElement>('.navigationPopoverPersonalizationButton button')!.click()
  await flushPromises()
  const options = wrapper.findAllComponents(Ui5CheckBox)
  expect(options.map(option => option.props('text'))).toEqual(['One', 'Two'])
  options[1]!.vm.$emit('update:selected', true)
  await flushPromises()
  const ok = [...document.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'OK')
  ok!.click()
  await flushPromises()
  expect(hidden.getVisible()).toBe(true)
  expect(unkeyed.getVisible()).toBe(true)
  expect(wrapper.emitted('availableActionsPersonalizationChange')).toEqual([[[{ key: 'b', visible: true }]]])
  wrapper.unmount()
})

it('resolves navigation mapping, unavailable actions and contact details from V4 metadata', async () => {
  const metadata = `<edmx:Edmx xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx" Version="4.0">
    <edmx:DataServices><Schema Namespace="Demo" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <EntityType Name="Order">
        <Key><PropertyRef Name="ID"/></Key>
        <Property Name="ID" Type="Edm.String"/>
        <Property Name="Buyer" Type="Edm.String"/>
      </EntityType>
      <EntityContainer Name="Container"><EntitySet Name="Orders" EntityType="Demo.Order"/></EntityContainer>
      <Annotations Target="Demo.Order/Buyer">
        <Annotation Term="com.sap.vocabularies.Common.v1.SemanticObject" String="Customer"/>
        <Annotation Term="com.sap.vocabularies.Common.v1.SemanticObjectMapping">
          <Collection><Record>
            <PropertyValue Property="LocalProperty" PropertyPath="Buyer"/>
            <PropertyValue Property="SemanticObjectProperty" String="BusinessPartner"/>
          </Record></Collection>
        </Annotation>
        <Annotation Term="com.sap.vocabularies.Common.v1.SemanticObjectUnavailableActions">
          <Collection><String>edit</String></Collection>
        </Annotation>
      </Annotations>
      <Annotations Target="Demo.Order">
        <Annotation Term="com.sap.vocabularies.Communication.v1.Contact">
          <Record><PropertyValue Property="fn" Path="Buyer"/></Record>
        </Annotation>
      </Annotations>
    </Schema></edmx:DataServices></edmx:Edmx>`
  const model = createODataV4Model({ serviceUrl: '/navigation/', fetch: async () => new Response(metadata) })
  await expect(retrieveUi5NavigationAnnotations({ model, fieldPath: '/Orders/Buyer', contactPath: '/Demo.Order', context: { Buyer: 'Ada' } })).resolves.toEqual({
    mappings: { Customer: { Buyer: 'BusinessPartner' } },
    unavailableActions: { Customer: ['edit'] },
    contactDetails: ['Ada'],
  })
})
