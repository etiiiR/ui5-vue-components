import type { Plugin } from 'vite'
import { createVueStoryExamples } from './vueStoryExampleSource.ts'

export function vueStoryExamples(): Plugin {
  return {
    name: 'ui5-vue-story-examples',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('.stories.ts'))
        return

      const { examples, failures, dependencies } = createVueStoryExamples(id, source)
      for (const file of dependencies)
        this.addWatchFile(file)
      for (const [story, reason] of Object.entries(failures))
        this.warn(`Could not create a Vue example for ${story}: ${reason}`)

      const examplesToAttach = Object.entries(examples)
      if (!examplesToAttach.length)
        return

      return {
        code: `${source}
function __ui5AttachVueExample(story, code) {
  const parameters = story.parameters ?? {}
  const docs = parameters.docs ?? {}
  story.parameters = { ...parameters, docs: { ...docs, source: { ...docs.source, code, language: 'html' } } }
}
${examplesToAttach.map(([story, code]) => `__ui5AttachVueExample(${story}, ${JSON.stringify(code)})`).join('\n')}
`,
        map: null,
      }
    },
  }
}
