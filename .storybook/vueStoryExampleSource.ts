import type { CompilerOptions, Node, SourceFile, Statement } from 'typescript'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'

const packageName = '@ui5-vue/components'
const root = path.resolve(import.meta.dirname, '..')
const components = path.join(root, 'packages/ui5-vue/src')
const compilerOptions: CompilerOptions = { noLib: true, noResolve: true, types: [], target: ts.ScriptTarget.ESNext }
const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed, removeComments: true })

const publicNames = new Set<string>()
const index = ts.createSourceFile('index.ts', readFileSync(path.join(components, 'index.ts'), 'utf8'), ts.ScriptTarget.ESNext, true)
for (const statement of index.statements) {
  if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
    for (const element of statement.exportClause.elements)
      publicNames.add(element.name.text)
  }
}
const subpaths = new Set(Object.keys(JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).exports))

type FunctionNode = ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration | ts.MethodDeclaration
interface Piece { text: string, nodes?: readonly Node[] }
interface Layer { value: ts.Expression, pieces: Piece[] }
interface ObjectLayer { object: ts.ObjectLiteralExpression, pieces: Piece[] }

function unwrap(node: Node): Node {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node))
    node = node.expression
  return node
}

function functionNode(node?: Node): FunctionNode | undefined {
  if (node && (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)))
    return node
}

function display(node: Node) {
  return node.getText()
}

function statement(piece: Statement): Piece {
  return { text: display(piece), nodes: [piece] }
}

function property(node: ts.ObjectLiteralExpression | undefined, name: string): ts.ObjectLiteralElementLike | undefined {
  return node?.properties.findLast(element => element.name && (ts.isIdentifier(element.name) || ts.isStringLiteral(element.name)) && element.name.text === name)
}

function value(node?: ts.ObjectLiteralElementLike): Node | undefined {
  if (node && ts.isPropertyAssignment(node))
    return unwrap(node.initializer)
  return node
}

function returned(fn: FunctionNode, args: readonly ts.Expression[] = []): Layer | undefined {
  if (!fn.body)
    return
  const pieces = fn.parameters.flatMap((parameter, i): Piece[] => {
    const initial = args[i] ?? parameter.initializer
    const annotation = parameter.type ? `: ${display(parameter.type)}${!initial && parameter.questionToken ? ' | undefined' : ''}` : ''
    return [{
      text: `const ${display(parameter.name)}${annotation} = ${initial ? display(initial) : 'undefined'}`,
      nodes: [...(parameter.type ? [parameter.type] : []), ...(initial ? [initial] : [])],
    }]
  })
  if (!ts.isBlock(fn.body))
    return { value: fn.body, pieces }
  const last = fn.body.statements.at(-1)
  if (last && ts.isReturnStatement(last) && last.expression)
    return { value: last.expression, pieces: [...pieces, ...fn.body.statements.slice(0, -1).map(statement)] }
}

class Module {
  readonly file: string
  readonly source: SourceFile
  readonly checker: ts.TypeChecker

  constructor(file: string, source?: string) {
    this.file = file
    const host = ts.createCompilerHost(compilerOptions)
    if (source !== undefined) {
      const read = host.getSourceFile
      host.getSourceFile = (name, language, ...rest) => name === file
        ? ts.createSourceFile(name, source, language, true)
        : read(name, language, ...rest)
    }
    const program = ts.createProgram([file], compilerOptions, host)
    this.source = program.getSourceFile(file)!
    this.checker = program.getTypeChecker()
  }

  declaration(identifier: ts.Identifier) {
    const symbol = ts.isShorthandPropertyAssignment(identifier.parent)
      ? this.checker.getShorthandAssignmentValueSymbol(identifier.parent)
      : this.checker.getSymbolAtLocation(identifier)
    return symbol?.declarations?.[0]
  }

  resolve(node: Node): Node {
    node = unwrap(node)
    if (ts.isIdentifier(node)) {
      const declaration = this.declaration(node)
      if (declaration && ts.isVariableDeclaration(declaration) && declaration.initializer)
        return unwrap(declaration.initializer)
      if (declaration && ts.isFunctionDeclaration(declaration))
        return declaration
    }
    return node
  }

  object(node: Node, pieces: Piece[] = []): ObjectLayer | undefined {
    node = this.resolve(node)
    if (ts.isObjectLiteralExpression(node))
      return { object: node, pieces }
    if (ts.isCallExpression(node)) {
      const target = this.resolve(node.expression)
      if (ts.isIdentifier(target) && target.text === 'defineComponent' && node.arguments[0])
        return this.object(node.arguments[0], pieces)
      const fn = functionNode(target)
      const body = fn && returned(fn, node.arguments)
      if (body)
        return this.object(body.value, [...pieces, ...body.pieces])
    }
  }

  member(layer: ObjectLayer, name: string): { node: Node, pieces: Piece[] } | undefined {
    for (const member of [...layer.object.properties].reverse()) {
      if (ts.isSpreadAssignment(member)) {
        const spread = this.object(member.expression, layer.pieces)
        const matched = spread && this.member(spread, name)
        if (matched)
          return matched
      }
      else if (member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)) && member.name.text === name) {
        return { node: value(member)!, pieces: layer.pieces }
      }
    }
  }

  /** Follow fixtures that return the actual Vue demo as a closure. */
  fixture(node: Node, pieces: Piece[]): Layer | undefined {
    node = this.resolve(node)
    if (ts.isCallExpression(node)) {
      const fn = functionNode(this.resolve(node.expression))
      const body = fn && returned(fn, node.arguments)
      if (body)
        return this.fixture(body.value, [...pieces, ...body.pieces])
    }
    const fn = functionNode(node)
    const body = fn && returned(fn)
    if (body)
      return this.fixture(body.value, [...pieces, ...body.pieces])
    return ts.isExpression(node) ? { value: node, pieces } : undefined
  }
}

function fromTypeScript(node: Statement) {
  const converted = ts.transform(node, [context => (rootNode) => {
    const visit: ts.Visitor = (node) => {
      if (ts.isTypeNode(node) && /\b(?:Meta|Story|StoryObj)\b/.test(display(node)))
        return undefined
      return ts.visitEachChild(node, visit, context)
    }
    return ts.visitNode(rootNode, visit) as Statement
  }])
  const text = printer.printNode(ts.EmitHint.Unspecified, converted.transformed[0]!, node.getSourceFile())
  converted.dispose()
  return text.replace(/^(?:export )?(?:default )?/, '')
}

function modulePath(owner: string, specifier: string) {
  if (specifier.startsWith(`${packageName}/`))
    return path.join(components, specifier.slice(packageName.length + 1))
  if (specifier.startsWith('~/'))
    return path.join(root, 'src', specifier.slice(2))
  if (specifier.startsWith('.'))
    return path.resolve(path.dirname(owner), specifier)
}

function publicImport(imported: string, local: string, typeOnly: boolean, specifier: string) {
  return `import ${typeOnly ? 'type ' : ''}{ ${imported === local ? imported : `${imported} as ${local}`} } from '${specifier}'`
}

class ExampleImports {
  readonly imports = new Set<string>([`import '${packageName}/style.css'`])
  readonly files = new Set<string>()
  readonly declarations: string[] = []
  readonly seen = new Set<Node>()
  readonly modules = new Map<string, Module>()

  module(file: string, text?: string) {
    if (!this.modules.has(file))
      this.modules.set(file, new Module(file, text))
    return this.modules.get(file)!
  }

  visit(module: Module, node: Node) {
    if (ts.isIdentifier(node)) {
      const declaration = module.declaration(node)
      if (declaration)
        this.addDeclaration(module, declaration)
    }
    // Storybook-only type annotations do not belong in application examples.
    if (!(ts.isTypeNode(node) && /\b(?:Meta|Story|StoryObj)\b/.test(display(node))))
      ts.forEachChild(node, child => this.visit(module, child))
  }

  addDeclaration(module: Module, declaration: Node) {
    if (this.seen.has(declaration))
      return
    this.seen.add(declaration)
    if (ts.isImportSpecifier(declaration) || ts.isImportClause(declaration) || ts.isNamespaceImport(declaration)) {
      this.addImport(module, declaration)
      return
    }
    let top = declaration
    if (ts.isVariableDeclaration(declaration))
      top = declaration.parent.parent
    if (!ts.isStatement(top) || top.parent !== module.source)
      return
    if (top !== declaration) {
      if (this.seen.has(top))
        return
      this.seen.add(top)
    }
    this.visit(module, top)
    this.declarations.push(fromTypeScript(top))
  }

  addImport(module: Module, spec: ts.ImportSpecifier | ts.ImportClause | ts.NamespaceImport) {
    const declaration = ts.isImportSpecifier(spec) ? spec.parent.parent.parent : ts.isNamespaceImport(spec) ? spec.parent.parent : spec.parent
    if (!ts.isStringLiteral(declaration.moduleSpecifier) || !spec.name)
      return
    const source = declaration.moduleSpecifier.text
    const local = spec.name.text
    const imported = ts.isImportSpecifier(spec) ? (spec.propertyName ?? spec.name).text : local
    const typeOnly = Boolean(declaration.importClause?.isTypeOnly || (ts.isImportSpecifier(spec) && spec.isTypeOnly))
    const [specifier, query] = source.split('?')
    const resolved = modulePath(module.file, specifier!)
    if (source.startsWith('@storybook/'))
      return
    if (resolved === path.join(components, 'index')) {
      this.imports.add(publicImport(imported, local, typeOnly, packageName))
      return
    }
    if (source === packageName || !resolved) {
      if (ts.isImportSpecifier(spec))
        this.imports.add(publicImport(imported, local, typeOnly, source))
      else if (ts.isNamespaceImport(spec))
        this.imports.add(`import * as ${local} from '${source}'`)
      else
        this.imports.add(`import ${typeOnly ? 'type ' : ''}${local} from '${source}'`)
      return
    }
    if (query === 'raw' || query === 'url' || resolved.endsWith('.json')) {
      this.files.add(resolved)
      const text = readFileSync(resolved, 'utf8')
      const data = query === 'url'
        ? `data:image/svg+xml,${encodeURIComponent(text)}`
        : text
      this.declarations.push(`const ${local} = ${resolved.endsWith('.json') && !query ? text.trim() : JSON.stringify(data)}`)
      return
    }
    if (resolved.startsWith(components + path.sep) && publicNames.has(imported)) {
      this.imports.add(publicImport(imported, local, typeOnly, packageName))
      return
    }
    const subpath = resolved.slice(components.length + 1).replace(/\.ts$/, '')
    if (resolved.startsWith(components + path.sep) && subpaths.has(`./${subpath}`)) {
      this.imports.add(publicImport(imported, local, typeOnly, `${packageName}/${subpath}`))
      return
    }
    const file = [resolved, `${resolved}.ts`].find(existsSync)
    if (file && file.endsWith('.ts')) {
      this.files.add(file)
      const fixture = this.module(file)
      const exported = fixture.checker.getExportsOfModule(fixture.checker.getSymbolAtLocation(fixture.source)!)
      const target = exported.find(symbol => symbol.name === imported)?.declarations?.[0]
      if (target) {
        this.addDeclaration(fixture, target)
        if (imported !== local)
          this.declarations.push(typeOnly ? `type ${local} = ${imported}` : `const ${local} = ${imported}`)
        return
      }
    }
    throw new Error(`Cannot include ${local} from ${source} in ${module.file}`)
  }

  emit(pieces: Piece[], module: Module) {
    for (const piece of pieces) {
      for (const node of piece.nodes ?? [])
        this.visit(module, node)
    }
    // Keep type and value imports separate while grouping names from the same package.
    const grouped = new Map<string, Set<string>>()
    const other: string[] = []
    for (const line of this.imports) {
      const match = /^import (type )?\{ (.+) \} from '(.+)'$/.exec(line)
      if (!match) {
        other.push(line)
        continue
      }
      const key = `${match[1] ?? ''}\0${match[3]}`
      if (!grouped.has(key))
        grouped.set(key, new Set())
      grouped.get(key)!.add(match[2]!)
    }
    const imports = [...grouped].map(([key, names]) => {
      const [type, source] = key.split('\0')
      return `import ${type}{ ${[...names].sort().join(', ')} } from '${source}'`
    })
    return [[...imports, ...other].join('\n'), this.declarations.join('\n\n'), pieces.map(piece => piece.text).join('\n')].filter(Boolean).join('\n\n')
  }
}

function templateText(node: Node): string | undefined {
  if (ts.isStringLiteralLike(node))
    return node.text
  if (ts.isTemplateExpression(node)) {
    // The FlexBox examples use a static list of placeholder boxes inside their template.
    let template = node.head.text
    for (const span of node.templateSpans) {
      const match = /^boxes\((\d+)\)$/.exec(display(span.expression))
      if (!match)
        return
      template += `<div v-for="index in ${match[1]}" :key="index" class="sample-item" style="padding:0.5rem 1rem;border:1px solid var(--sapList_BorderColor);border-radius:0.25rem">Item {{ index }}</div>${span.literal.text}`
    }
    return template
  }
}

function setupResult(module: Module, setup?: Node) {
  const fn = setup && functionNode(module.resolve(setup))
  return fn ? returned(fn) : undefined
}

function templateBindings(setup: Layer | undefined): Piece[] {
  if (!setup)
    return []
  const bindings = unwrap(setup.value)
  if (!ts.isObjectLiteralExpression(bindings))
    throw new Error('Expected a setup function with named template bindings')
  return [...setup.pieces, ...bindings.properties.flatMap((binding): Piece[] => {
    if (ts.isShorthandPropertyAssignment(binding))
      return [{ text: '', nodes: [binding.name] }]
    if (ts.isPropertyAssignment(binding) && ts.isIdentifier(binding.name))
      return [{ text: `const ${display(binding.name)} = ${display(binding.initializer)}`, nodes: [binding.initializer] }]
    throw new Error(`Unsupported template binding: ${display(binding)}`)
  })]
}

function setupScript(code: string, template: string, styles: string[] = []) {
  return `<script setup lang="ts">\n${code.trim()}\n</script>\n\n<template>\n${template.trim()}\n</template>\n${styles.length ? `\n${styles.join('\n\n')}\n` : ''}`
}

function templateWithDensity(template: string, density?: string) {
  return density === 'compact' || density === 'condensed'
    ? `  <div class="sapUiSize${density === 'compact' ? 'Compact' : 'Condensed'}">\n${template.trim().split('\n').map(line => `    ${line.trimEnd()}`).join('\n')}\n  </div>`
    : template
}

function componentFile(module: Module, node: Node): string | undefined {
  node = unwrap(node)
  if (ts.isIdentifier(node)) {
    const decl = module.declaration(node)
    if (decl && ts.isImportClause(decl) && ts.isStringLiteral(decl.parent.moduleSpecifier)) {
      const resolved = modulePath(module.file, decl.parent.moduleSpecifier.text)
      if (resolved?.endsWith('.vue') && !resolved.startsWith(components + path.sep))
        return resolved
    }
    if (decl && ts.isVariableDeclaration(decl) && decl.initializer) {
      const initializer = unwrap(decl.initializer)
      if (ts.isCallExpression(initializer) && initializer.expression.getText() === 'defineAsyncComponent') {
        const loader = initializer.arguments[0] && functionNode(initializer.arguments[0])
        const body = loader && returned(loader)
        const imported = body && unwrap(body.value)
        if (imported && ts.isCallExpression(imported) && imported.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(imported.arguments[0]!))
          return modulePath(module.file, imported.arguments[0].text)
      }
    }
  }
}

function importDeclarations(module: Module, imports: ExampleImports) {
  const pieces: string[] = []
  for (const item of module.source.statements) {
    if (!ts.isImportDeclaration(item)) {
      pieces.push(display(item))
      continue
    }
    const clause = item.importClause
    if (!clause) {
      imports.imports.add(display(item))
      continue
    }
    if (clause.name)
      imports.addImport(module, clause)
    if (clause.namedBindings) {
      if (ts.isNamespaceImport(clause.namedBindings))
        imports.addImport(module, clause.namedBindings)
      else
        clause.namedBindings.elements.forEach(spec => imports.addImport(module, spec))
    }
  }
  return pieces.join('\n\n')
}

function sampleSource(file: string, imports: ExampleImports, density?: string) {
  imports.files.add(file)
  const { descriptor, errors } = parse(readFileSync(file, 'utf8'), { filename: file })
  if (errors.length || !descriptor.scriptSetup || !descriptor.template)
    throw new Error(`Expected a Vue sample with script setup in ${file}`)
  const module = imports.module(`${file}.ts`, descriptor.scriptSetup.content)
  let script = importDeclarations(module, imports)
  if (path.basename(file) === 'ResponsiveTableProductsSample.vue') {
    const data = path.join(root, 'src/data/products.json')
    imports.files.add(data)
    imports.declarations.push(`const productRows = ${readFileSync(data, 'utf8').trim()}`)
    script = script.replace('const props = withDefaults(', 'const tableProps = withDefaults(')
      .replace('const emit = defineEmits', 'const props = { ...tableProps, items: productRows }\n\nconst emit = defineEmits')
  }
  const styles = descriptor.styles.map(style => `<style${style.scoped ? ' scoped' : ''}${style.lang ? ` lang="${style.lang}"` : ''}>${style.content}</style>`)
  return setupScript([imports.emit([], module), script].filter(Boolean).join('\n\n'), templateWithDensity(descriptor.template.content, density), styles)
}

function storyStyle(module: Module, imports: ExampleImports) {
  return module.source.statements.flatMap((item) => {
    if (!ts.isImportDeclaration(item) || item.importClause || !ts.isStringLiteral(item.moduleSpecifier))
      return []
    const filename = modulePath(module.file, item.moduleSpecifier.text)
    if (!filename?.endsWith('.css'))
      return []
    imports.files.add(filename)
    return [`<style>\n${readFileSync(filename, 'utf8').trim()}\n</style>`]
  })
}

function isH(node: Node): node is ts.CallExpression {
  return ts.isCallExpression(node) && ((ts.isIdentifier(node.expression) && node.expression.text === 'h') || display(node.expression) === 'h')
}

function findSample(module: Module, demo: Node): string | undefined {
  if (!isH(demo) || !demo.arguments[0])
    return
  const target = demo.arguments[0]
  const file = componentFile(module, target)
  if (file)
    return file
  const options = module.object(target)
  const result = options && setupResult(module, value(property(options.object, 'setup')))
  const live = result && module.fixture(result.value, result.pieces)
  if (live && isH(live.value) && live.value.arguments[0])
    return componentFile(module, live.value.arguments[0])
}

function themePiece(story: ObjectLayer, module: Module, imports: ExampleImports): Piece[] {
  const globals = module.member(story, 'globals')?.node
  const theme = globals && ts.isObjectLiteralExpression(globals) && value(property(globals, 'ui5Theme'))
  if (!theme || !ts.isStringLiteralLike(theme))
    return []
  imports.imports.add(`import { applyUi5Theme } from '${packageName}'`)
  return [{ text: `void applyUi5Theme(${display(theme)})` }]
}

function readDensity(story: ObjectLayer, module: Module) {
  const globals = module.member(story, 'globals')?.node
  const density = globals && ts.isObjectLiteralExpression(globals) && value(property(globals, 'ui5Density'))
  return density && ts.isStringLiteralLike(density) ? density.text : undefined
}

function hasAuthoredSource(story: ObjectLayer | undefined, module: Module) {
  const parameters = story && module.member(story, 'parameters')?.node
  const docs = parameters && module.object(parameters) && value(property(module.object(parameters)!.object, 'docs'))
  const source = docs && module.object(docs) && value(property(module.object(docs)!.object, 'source'))
  return Boolean(source)
}

function demoExample(module: Module, variant: ObjectLayer, fixture: Layer, imports: ExampleImports) {
  const density = readDensity(variant, module)
  const theme = themePiece(variant, module, imports)
  let { value: demo, pieces } = fixture
  const sample = findSample(module, demo)
  if (sample)
    return sampleSource(sample, imports, density)
  let template: string | undefined

  let options = module.object(demo)
  if (!options && isH(demo) && demo.arguments.length === 1 && demo.arguments[0])
    options = module.object(demo.arguments[0])
  if (options) {
    const setup = setupResult(module, value(property(options.object, 'setup')))
    const templateNode = value(property(options.object, 'template'))
    if (templateNode) {
      template = templateText(templateNode)
      if (!template)
        throw new Error(`Cannot extract the template in ${module.file}`)
      const registrations = value(property(options.object, 'components'))
      const onlyComponent = /^\s*<(\w+)\s*\/>\s*$/.exec(template)
      if (onlyComponent && registrations && ts.isObjectLiteralExpression(registrations)) {
        const registered = property(registrations, onlyComponent[1]!)
        const name = registered && ts.isShorthandPropertyAssignment(registered) ? registered.name : undefined
        const file = name && componentFile(module, name)
        if (file)
          return sampleSource(file, imports, density)
      }
      if (registrations && ts.isShorthandPropertyAssignment(registrations)) {
        const declaration = module.declaration(registrations.name)
        if (declaration && ts.isVariableDeclaration(declaration) && declaration.initializer)
          imports.visit(module, declaration.initializer)
      }
      else if (registrations) {
        imports.visit(module, registrations)
      }
      pieces = [...pieces, ...options.pieces, ...templateBindings(setup)]
    }
    else {
      const implementation = setup ?? setupResult(module, value(property(options.object, 'render')))
      const contents = implementation && module.fixture(implementation.value, implementation.pieces)
      if (!contents)
        throw new Error(`Cannot extract the demo output in ${module.file}`)
      pieces = [...pieces, ...options.pieces, ...contents.pieces]
      demo = contents.value
      const sample = findSample(module, demo)
      if (sample)
        return sampleSource(sample, imports, density)
    }
  }
  if (!template) {
    pieces.push({ text: `const Demo = () => ${display(demo)}`, nodes: [demo] })
    template = '  <Demo />'
  }
  return setupScript(imports.emit([...theme, ...pieces], module), templateWithDensity(template, density), storyStyle(module, imports))
}

function exportedExamples(module: Module) {
  return module.source.statements.flatMap((item) => {
    if (!ts.isVariableStatement(item) || !item.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
      return []
    return item.declarationList.declarations.filter(decl => ts.isIdentifier(decl.name) && decl.initializer)
  })
}

export function createVueStoryExamples(file: string, source: string) {
  const module = new Module(file, source)
  const metaExport = module.source.statements.find(ts.isExportAssignment)
  const meta = metaExport && module.object(metaExport.expression)
  const examples: Record<string, string> = {}
  const failures: Record<string, string> = {}
  const dependencies = new Set<string>()
  for (const declaration of exportedExamples(module)) {
    const name = display(declaration.name)
    try {
      const story = module.object(declaration.initializer!)
      if (!story || hasAuthoredSource(story, module) || hasAuthoredSource(meta, module))
        continue
      const render = module.member(story, 'render') ?? (meta && module.member(meta, 'render'))
      if (!render)
        continue
      const renderNode = module.resolve(render.node)
      const factory = ts.isCallExpression(renderNode) ? functionNode(module.resolve(renderNode.expression)) : undefined
      const factoryResult = factory && ts.isCallExpression(renderNode) && returned(factory, renderNode.arguments)
      const renderFunction = factoryResult ? functionNode(module.resolve(factoryResult.value)) : functionNode(renderNode)
      if (!renderFunction || renderFunction.parameters.some(parameter => !parameter.initializer && !parameter.dotDotDotToken))
        continue
      const startingScope = [...render.pieces, ...(factoryResult ? factoryResult.pieces : [])]
      const fixture = module.fixture(renderFunction, startingScope)
      if (!fixture)
        throw new Error('Story has no Vue fixture')
      const imports = new ExampleImports()
      examples[name] = demoExample(module, story, fixture, imports)
      for (const path of imports.files)
        dependencies.add(path)
    }
    catch (error) {
      failures[name] = error instanceof Error ? error.message : String(error)
    }
  }
  return { examples, failures, dependencies }
}
