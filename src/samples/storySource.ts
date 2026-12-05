/** Present the running example as an SFC that uses the published package. */
export function storySource(source: string, defaultProp?: { name: string, value: string }) {
  const components = new Set<string>()
  const types = new Set<string>()
  const body = source
    .replace(/^import (\w+) from '\.\.\/components\/\w+\.vue'\n/gm, (_, name: string) => {
      components.add(name)
      return ''
    })
    .replace(/^import (type )?\{ ([^\n]+) \} from '\.\.\/(?:components|odata)\/[^'\n]+'\n/gm, (_, type: string | undefined, names: string) => {
      const group = type ? types : components
      names.split(', ').forEach(name => group.add(name))
      return ''
    })
  const imports = [types, components].flatMap((group, index) => group.size
    ? [`import ${index === 0 ? 'type ' : ''}{ ${[...group].sort().join(', ')} } from '@ui5-vue/components'\n`]
    : [])
  const code = body.replace(/^(<script setup lang="ts">\n)/, `$1${imports.join('')}`)
  return {
    code: defaultProp ? code.replace(new RegExp(`(\\{ ${defaultProp.name}: )'[^']+'`), `$1'${defaultProp.value}'`) : code,
    language: 'html',
  }
}
