import type { Ui5NavigationLink, Ui5NavigationLinkFilter, Ui5NavigationService, Ui5NavigationShellHash } from '@ui5-vue/components/ui5NavigationPopover'

/** A launchpad stand-in: the intents per semantic object (the SAP Fiori launchpad Navigation and URLParsing services). */
export const sampleNavigationIntents: Record<string, Ui5NavigationLink[]> = {
  Product: [
    { intent: '#Product-displayFactSheet', text: 'Display Fact Sheet' },
    { intent: '#Product-manage', text: 'Manage Products', tags: ['superiorAction'] },
    { intent: '#Product-overview', text: 'Product Overview' },
    { intent: '#Product-obsolete', text: 'Obsolete Products' },
  ],
  Supplier: [
    { intent: '#Supplier-display', text: 'Display Supplier' },
    { intent: '#Supplier-manage', text: 'Manage Suppliers' },
  ],
  SalesOrder: [{ intent: '#SalesOrder-manage', text: 'Manage Sales Orders' }],
}

/** URLParsing#parseShellHash: "#Product-manage?ProductId=HT-1000" → { semanticObject, action, params }. */
export function parseSampleShellHash(intent: string): Ui5NavigationShellHash {
  const match = /^#?([^-?~]+)-([^?~]+)(?:~([^?]*))?(?:\?(.*))?$/.exec(intent)
  if (!match)
    return {}
  const params: Record<string, string[]> = {}
  for (const [name, value] of new URLSearchParams(match[4] ?? '')) {
    params[name] = [...(params[name] ?? []), value]
  }
  return { semanticObject: match[1], action: match[2], contextRaw: match[3], params }
}

export interface SampleNavigationServiceOptions {
  intents?: Record<string, Ui5NavigationLink[]>
  /** The hash of the current application (its links are not listed). */
  currentHash?: string
  primaryAction?: string
  onNavigate?: (shellHash: string) => void
  onGetLinks?: (filters: Ui5NavigationLinkFilter[]) => void
}

export function createSampleNavigationService(options: SampleNavigationServiceOptions = {}): Ui5NavigationService {
  const intents = options.intents ?? sampleNavigationIntents
  const currentHash = options.currentHash ?? '#Shell-home'
  return {
    async getLinks(filters) {
      options.onGetLinks?.(filters)
      return filters.map((filter) => {
        const query = new URLSearchParams(Object.entries(filter.params ?? {}).map(([name, value]) => [name, String(value)])).toString()
        const links = (intents[filter.semanticObject] ?? []).map(link => ({ ...link, intent: query ? `${link.intent}?${query}` : link.intent }))
        return filter.sortResultsBy === 'text' ? links.sort((a, b) => a.text.localeCompare(b.text)) : links
      })
    },
    async getPrimaryIntent(semanticObject) {
      const primary = (intents[semanticObject] ?? []).find(link => link.intent.endsWith(`-${options.primaryAction ?? 'displayFactSheet'}`))
      return primary ?? null
    },
    async getHref(target) {
      return target ? `#/${target.target.shellHash.replace(/^#/, '')}` : currentHash
    },
    async getSemanticObjects() {
      return Object.keys(intents)
    },
    navigate(target) {
      options.onNavigate?.(target.target.shellHash)
    },
    parseShellHash: parseSampleShellHash,
  }
}
