import type { Ui5ActionDefinition, Ui5CardExtension, Ui5CardManifest, Ui5CardModels } from './ui5IntegrationCard'
import { getUi5CardValue, resolveUi5CardBinding } from './ui5IntegrationCard'

export function ui5CardRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

type Formatters = Ui5CardExtension['formatters']

export function selectUi5ManifestAction(value: unknown, models: Ui5CardModels, formatters?: Formatters): Ui5ActionDefinition | undefined {
  if (!Array.isArray(value))
    return undefined
  for (const definition of value) {
    const action = ui5CardRecord(definition)
    if (!Object.keys(action).length)
      continue
    // A legacy inline child manifest contains bindings owned by the child card.
    const parameters = ui5CardRecord(action.parameters)
    const manifest = parameters.manifest
    const isInlineChild = action.type === 'ShowCard' && manifest && typeof manifest === 'object'
    const template = isInlineChild ? { ...action, parameters: { ...parameters, manifest: undefined } } : action
    const resolved = resolveUi5CardBinding(template, models, formatters) as Ui5ActionDefinition
    if (resolved.visible === false || resolved.enabled === false)
      continue
    return isInlineChild ? { ...resolved, parameters: { ...resolved.parameters, manifest } } : resolved
  }
  return undefined
}

export function ui5CardActionStripItems(value: unknown, models: Ui5CardModels, formatters?: Formatters) {
  const binding = ui5CardRecord(ui5CardRecord(value).item)
  const source = typeof binding.path === 'string' && binding.path.includes('>')
    ? resolveUi5CardBinding(`{${binding.path}}`, models, formatters)
    : typeof binding.path === 'string' ? getUi5CardValue(models.data, binding.path) : undefined
  const items = Array.isArray(value)
    ? value.map(item => ({ item, context: models }))
    : Array.isArray(source) ? source.map(data => ({ item: binding.template, context: { ...models, data, parent: models.data } })) : []
  return items.flatMap(({ item, context }) => {
    const { actions, ...settings } = ui5CardRecord(item)
    const config = ui5CardRecord(resolveUi5CardBinding(settings, context, formatters))
    return config.visible === false ? [] : [{ config, action: selectUi5ManifestAction(actions, context, formatters) }]
  })
}

const manifestTypes = new Set<Ui5CardManifest['sap.card']['type']>(['List', 'Table', 'Object', 'Analytical', 'Calendar', 'Timeline', 'Component', 'WebPage', 'AdaptiveCard'])

export function isUi5IntegrationCardManifest(value: unknown): value is Ui5CardManifest {
  const manifest = ui5CardRecord(value)
  return typeof ui5CardRecord(manifest['sap.app']).id === 'string'
    && manifestTypes.has(ui5CardRecord(manifest['sap.card']).type as Ui5CardManifest['sap.card']['type'])
}
