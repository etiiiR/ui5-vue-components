import { sanitize } from 'storybook/internal/csf'

const documentation = import.meta.glob<string>('../docs/controls/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const sources = import.meta.glob<string>('../packages/ui5-vue/src/Ui5*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// Sample stories (OData floorplans, metadata controls) document an application sample instead of a single component.
const samples = import.meta.glob<string>('../src/samples/*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const contracts = import.meta.glob<string>('../packages/ui5-vue/src/ui5*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const guides = import.meta.glob<string>('../docs/storybook/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const stories = import.meta.glob<string>(['../packages/ui5-vue/src/Ui5*.stories.ts', '../src/**/*.stories.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

// A story can move in the sidebar while its CSF id and reference files stay the same.
function markdownByStoryId(files: Record<string, string>) {
  return new Map(Object.entries(files).map(([path, markdown]) => [
    sanitize(path.slice(path.lastIndexOf('/') + 1, -3)),
    markdown,
  ]))
}

const referencesById = markdownByStoryId(documentation)
const guidesById = markdownByStoryId(guides)
const referenceTitles = new Set<string>()
const referencesBySource = new Map<string, string>()
for (const markdown of Object.values(documentation)) {
  const sapName = markdown.match(/^# `([^`]+)`/)?.[1]
  if (sapName?.includes('.'))
    referenceTitles.add(sapName.replace(/\.([^.]+)$/, '/$1'))
  const sourcePath = markdown.match(/`((?:packages\/ui5-vue\/src\/Ui5|src\/samples\/)\w+\.vue)`/)?.[1]
  if (sourcePath && !referencesBySource.has(sourcePath))
    referencesBySource.set(sourcePath, markdown)
}

const storyPathsByTitle = new Map<string, string>()
for (const [path, source] of Object.entries(stories)) {
  const title = source.match(/\btitle: ['"]([^'"]+)['"]/)?.[1]
  if (title && !storyPathsByTitle.has(title))
    storyPathsByTitle.set(title, path)
}

function getReferenceSection(markdown: string, heading: string) {
  return markdown.split(`## ${heading}\n`)[1]?.split(/\n## |\n<details>/)[0]?.trim()
}

function getGeneratedGuide(title: string, componentId?: string) {
  const reference = getComponentDocumentation(title, componentId)
  if (!reference.markdown || !reference.sourcePath)
    return undefined
  const component = reference.sourcePath.split('/').at(-1)?.replace('.vue', '')
  const sapName = reference.markdown.match(/^# `(sap\.[\w.]+)`/)?.[1]
  const properties = getReferenceSection(reference.markdown, 'Properties')
  const aggregations = getReferenceSection(reference.markdown, 'Aggregations')
  const events = getReferenceSection(reference.markdown, 'Events')
  return [
    `### ${component} at a glance`,
    sapName ? `Vue implementation of \`${sapName}\`. The live samples below demonstrate the supported configurations.` : '',
    '### Common API',
    properties ? `${properties.split('\n').slice(0, 10).join('\n')}\n\nSee the full API reference for all properties and inherited members.` : 'See Controls and the API reference for the available properties.',
    aggregations ? `### Content and slots\n\n${aggregations}` : '',
    events ? `### Event payloads\n\n${events}` : '',
    '### Vue integration',
    'Use the Vue binding column to choose props, named slots, events, or template-ref methods. Bind shared state in your application and use the documented update events for two-way bindings. Inherited and deprecated members and compatibility limits are listed in the full API reference below.',
    '### Explore the samples',
    'Each story below is an interactive sample. Use Show code or Copy code for its usage snippet, and the density toolbar to compare cozy and compact layouts. Expand Story examples to inspect the original setup, sample data, handlers and related component imports. Repository-relative imports in that source refer to files in this project.',
  ].filter(Boolean).join('\n\n')
}

export function getComponentGuide(title: string, componentId?: string) {
  const guide = guidesById.get(sanitize(title))
    ?? (componentId ? guidesById.get(componentId) : undefined)
    ?? getGeneratedGuide(title, componentId)
  const example = guide?.match(/```vue\n([\s\S]*?)\n```/)
  return { markdown: example ? guide?.replace(example[0], '') : guide, example: example?.[1] }
}

export function getComponentContract(source: string | undefined) {
  const module = source?.match(/import type [^\n]*(?:PublicApi|Ui5TableColumnDefinition|Props)[^\n]* from '\.\/([^']+)'/)?.[1]
  return module ? contracts[`../packages/ui5-vue/src/${module}.ts`] : undefined
}

export function getComponentStories(sourcePath: string | undefined) {
  return sourcePath ? stories[`../${sourcePath.replace(/\.vue$/, '.stories.ts')}`] : undefined
}

export function getDocumentedComponentTitles() {
  return [...new Set([...referenceTitles, ...storyPathsByTitle.keys()])]
}

export function getComponentDocumentation(title: string, componentId?: string) {
  const storyPath = storyPathsByTitle.get(title)
  // A story file named after a group (e.g. Ui5DynamicPageParts) documents the component its meta declares.
  const storySource = storyPath ? stories[storyPath] : undefined
  const metaComponent = storySource?.match(/\bcomponent: (\w+)/)?.[1]
  const metaComponentFile = metaComponent ? storySource?.match(new RegExp(`import ${metaComponent} from '\\./(\\w+)\\.vue'`))?.[1] : undefined
  const storyComponentPath = storyPath && metaComponentFile && !storyPath.endsWith(`${metaComponentFile}.stories.ts`) && !sources[storyPath.replace('.stories.ts', '.vue')]
    ? `packages/ui5-vue/src/${metaComponentFile}.vue`
    : storyPath?.replace('../', '').replace('.stories.ts', '.vue')
  // A story file without a component of its own shows the application sample it imports as source.
  const samplePath = storyComponentPath && !sources[`../${storyComponentPath}`]
    ? storySource?.match(/from '(?:\.\.\/)+(?:src\/)?samples\/(\w+)\.vue\?raw'/)?.[1]
    : undefined
  const markdown = referencesById.get(sanitize(title))
    ?? (componentId ? referencesById.get(componentId) : undefined)
    ?? (samplePath ? `# \`${title}\`\n\nThese samples compose library components into an application scenario; each story shows its sample's code. The API of the components used is documented on their own pages.\n\nImplementation: \`src/samples/${samplePath}.vue\`.` : undefined)
    ?? (storyComponentPath ? referencesBySource.get(storyComponentPath) : undefined)
    ?? (storyComponentPath ? `# \`${title}\`\n\nThis component's API is defined in its Vue source and imported TypeScript contracts. Use Controls for interactive props and the samples for supported configurations.\n\nImplementation: \`${storyComponentPath}\`.` : undefined)
  // The generated reference records the exact SFC, including controls whose
  // Vue name differs from their SAP name (for example sap.ui.table.Table).
  const sourcePath = markdown?.match(/`((?:packages\/ui5-vue\/src\/Ui5|src\/samples\/)\w+\.vue)`/)?.[1]
    ?? (samplePath ? `src/samples/${samplePath}.vue` : undefined)
    ?? (storyComponentPath && sources[`../${storyComponentPath}`] ? storyComponentPath : undefined)
  return {
    markdown,
    source: sourcePath ? sources[`../${sourcePath}`] ?? samples[`../${sourcePath}`] : undefined,
    sourcePath,
    stories: samplePath && storyPath ? storySource : getComponentStories(sourcePath),
  }
}
