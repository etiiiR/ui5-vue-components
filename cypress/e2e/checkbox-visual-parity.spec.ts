interface CheckBoxState {
  id: string
  label: string
  props: Record<string, string | boolean>
}

const states: CheckBoxState[] = [
  { id: 'unchecked', label: 'Unchecked', props: { text: 'Heavy Weight' } },
  { id: 'selected', label: 'Selected', props: { text: 'Heavy Weight', selected: true } },
  { id: 'partial', label: 'Partially selected', props: { text: 'Heavy Weight', selected: true, partiallySelected: true } },
  { id: 'required', label: 'Required', props: { text: 'Heavy Weight', required: true } },
  { id: 'disabled', label: 'Disabled', props: { text: 'Heavy Weight', enabled: false } },
  { id: 'read-only', label: 'Read only', props: { text: 'Heavy Weight', editable: false } },
  { id: 'display-only', label: 'Display only', props: { text: 'Heavy Weight', displayOnly: true } },
  { id: 'error', label: 'Error', props: { text: 'Heavy Weight', valueState: 'Error' } },
  { id: 'warning', label: 'Warning', props: { text: 'Heavy Weight', valueState: 'Warning' } },
  { id: 'success', label: 'Success', props: { text: 'Heavy Weight', valueState: 'Success' } },
  { id: 'information', label: 'Information', props: { text: 'Heavy Weight', valueState: 'Information' } },
  { id: 'error-custom-tooltip', label: 'Custom value-state tooltip', props: { text: 'Heavy Weight', valueState: 'Error', tooltip: 'Weight', valueStateText: 'Required field' } },
  { id: 'readonly-error', label: 'Read only error', props: { text: 'Heavy Weight', valueState: 'Error', editable: false } },
  { id: 'disabled-error', label: 'Disabled error', props: { text: 'Heavy Weight', valueState: 'Error', enabled: false } },
  { id: 'display-only-error', label: 'Display only error', props: { text: 'Heavy Weight', valueState: 'Error', displayOnly: true } },
]

function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

const styleProperties = [
  'display',
  'position',
  'boxSizing',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'color',
  'backgroundColor',
  'textAlign',
  'width',
  'height',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'borderTopWidth',
  'borderTopStyle',
  'borderTopColor',
  'borderRadius',
  'outlineWidth',
  'outlineStyle',
  'outlineColor',
]

function referenceHtml() {
  const checkboxMarkup = (density: string, state: CheckBoxState) => {
    const props = state.props
    const id = `sap-${density}-${state.id}`
    const selected = props.selected === true
    const partiallySelected = props.partiallySelected === true
    const enabled = props.enabled !== false
    const editable = props.editable !== false
    const displayOnly = props.displayOnly === true
    const required = props.required === true
    const valueState = typeof props.valueState === 'string' ? props.valueState : 'None'
    const interactive = enabled && !displayOnly
    const tooltipText = typeof props.tooltip === 'string' ? props.tooltip : ''
    const defaultStateText: Record<string, string> = {
      Error: 'Invalid entry',
      Warning: 'Warning issued',
      Success: 'Entry successfully validated',
      Information: 'Informative entry',
    }
    const suppliedValueStateText = typeof props.valueStateText === 'string' ? props.valueStateText : ''
    const valueStateText = suppliedValueStateText
      || (enabled && editable && valueState !== 'None' ? defaultStateText[valueState] ?? '' : '')
    const tooltip = [tooltipText, valueStateText].filter(Boolean).join(' - ')
    const tooltipDescription = tooltip && enabled && editable
      ? `<span id="${id}-Descr" class="sapUiHidden">${tooltip}</span>`
      : ''
    const rootClasses = [
      'sapMCb',
      props.text && 'sapMCbHasLabel',
      enabled && !editable && 'sapMCbRo',
      enabled && displayOnly && 'sapMCbDisplayOnly',
      !enabled && 'sapMCbBgDis',
      enabled && editable && valueState !== 'None' && ({ Error: 'sapMCbErr', Warning: 'sapMCbWarn', Success: 'sapMCbSucc', Information: 'sapMCbInfo' } as Record<string, string>)[valueState],
    ].filter(Boolean).join(' ')
    const boxClasses = [
      'sapMCbBg',
      interactive && editable && 'sapMCbHoverable',
      'sapMCbMark',
      selected && 'sapMCbMarkChecked',
      partiallySelected && 'sapMCbMarkPartiallyChecked',
    ].filter(Boolean).join(' ')
    const ariaChecked = partiallySelected && selected ? 'mixed' : String(selected)
    const label = props.text
      ? `<label id="${id}-label" class="sapMLabel sapMLabelMaxWidth sapMCbLabel${required ? ' sapMLabelRequired' : ''}" for="${id}-CB"><div class="sapMLabelInner"><span id="${id}-label-text" class="sapMLabelTextWrapper"><bdi id="${id}-label-bdi" class="sapUiSelectable">${props.text}</bdi></span><span class="sapMLabelColonAndRequired" data-colon=":" aria-hidden="true"></span></div></label>`
      : ''
    const accessKey = typeof props.text === 'string' && props.text ? props.text[0]!.toLowerCase() : ''
    return `<div id="${id}" class="${rootClasses}" data-ui5-accesskey="${accessKey}" role="checkbox"${interactive ? ' tabindex="0"' : ''} aria-checked="${ariaChecked}"${required ? ' aria-required="true"' : ''}${tooltip ? ` title="${tooltip}"` : ''}${tooltipDescription ? ` aria-describedby="${id}-Descr"` : ''}><div id="${id}-CbBg" class="${boxClasses}"><input id="${id}-CB" type="checkbox"${selected ? ' checked="checked"' : ''}${enabled ? '' : ' disabled="disabled"'}${enabled && !editable ? ' readonly="readonly"' : ''}></div>${label}${tooltipDescription}</div>`
  }
  const densitySections = ['cozy', 'compact'].map(density => `
    <section class="${density === 'compact' ? 'sapUiSizeCompact' : ''} parity-density">
      <h2>${density === 'compact' ? 'Compact' : 'Cozy'}</h2>
      ${states.map(state => `
        <div class="parity-row">
          <span class="parity-caption">${state.label}</span>
          ${checkboxMarkup(density, state)}
        </div>`).join('')}
    </section>`).join('')
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 CheckBox visual reference</title>
        <style>*{pointer-events:none!important}html,body{margin:0}body.sapUiBody{min-height:100vh}.parity-page{box-sizing:border-box;min-height:100vh;padding:24px;background:#f5f6f7}.parity-density{margin-bottom:28px;padding:20px;background:#fff}.parity-density h2{margin:0 0 12px;font-size:1.5em}.parity-row{display:flex;align-items:center;gap:20px;min-height:48px;border-bottom:1px solid #ddd}.parity-caption{flex:0 0 150px}</style>
      </head>
      <body class="sapUiBody"><main class="parity-page">${densitySections}</main>
        <script>window.sapCheckBoxReferenceReady = true</script>
      </body>
    </html>`
}

function readMetrics(document: Document, prefix: 'sap' | 'parity') {
  const view = document.defaultView
  if (!view)
    throw new Error('Checkbox reference document has no window')
  const result: Record<string, Record<string, unknown>> = {}
  const bounds = (element: Element) => {
    const rect = element.getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  }
  const styles = (element: Element) => {
    const style = view.getComputedStyle(element)
    return Object.fromEntries(styleProperties.map(property => [property, style[property as keyof CSSStyleDeclaration]]))
  }

  for (const density of ['cozy', 'compact']) {
    for (const state of states) {
      const id = `${prefix}-${density}-${state.id}`
      const root = document.getElementById(id)
      const box = root?.querySelector<HTMLElement>('.sapMCbBg')
      const label = root?.querySelector<HTMLElement>('.sapMCbLabel')
      if (!root || !box || !label)
        throw new Error(`Missing rendered CheckBox elements for ${id}`)
      result[`${density}-${state.id}`] = {
        accessKey: root.getAttribute('data-ui5-accesskey'),
        rootClasses: [...root.classList].filter(name => name.startsWith('sapMCb')).sort(),
        boxClasses: [...box.classList].filter(name => name.startsWith('sapMCb')).sort(),
        labelClasses: [...label.classList].filter(name => name.startsWith('sapMLabel') || name.startsWith('sapMCb')).sort(),
        root: bounds(root),
        box: bounds(box),
        label: bounds(label),
        rootStyle: styles(root),
        boxStyle: styles(box),
        labelStyle: styles(label),
        ariaChecked: root.getAttribute('aria-checked'),
        ariaRequired: root.getAttribute('aria-required'),
        title: root.getAttribute('title'),
        ariaDescribedBy: root.getAttribute('aria-describedby')?.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? '') ?? null,
        tooltipDescription: root.querySelector<HTMLElement>('.sapUiHidden')?.textContent ?? null,
      }
    }
  }
  return result
}

function compareMetrics(actual: Record<string, unknown>, expected: Record<string, unknown>, key: string) {
  for (const property of ['accessKey', 'rootClasses', 'boxClasses', 'labelClasses', 'rootStyle', 'boxStyle', 'labelStyle', 'ariaChecked', 'ariaRequired', 'title', 'ariaDescribedBy', 'tooltipDescription']) {
    const labelGeometry = property === 'rootStyle'
      ? `; label geometry actual=${JSON.stringify(actual.label)} SAP=${JSON.stringify(expected.label)}; label style actual=${JSON.stringify(actual.labelStyle)} SAP=${JSON.stringify(expected.labelStyle)}`
      : ''
    expect(actual[property], `${key} ${property}${labelGeometry}`).to.deep.equal(expected[property])
  }
  for (const elementName of ['root', 'box', 'label']) {
    const actualBounds = actual[elementName] as Record<string, number>
    const expectedBounds = expected[elementName] as Record<string, number>
    for (const coordinate of ['x', 'y', 'width', 'height']) {
      expect(actualBounds[coordinate], `${key} ${elementName}.${coordinate}`)
        .to
        .be
        .closeTo(expectedBounds[coordinate], 0.5)
    }
  }
}

describe('sap.m.CheckBox Horizon visual parity', () => {
  it('matches SAPUI5 1.153.0 classes, computed styles and geometry in cozy and compact density', () => {
    cy.viewport(1000, 900)
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-checkbox--visual-parity-matrix&viewMode=story`)
    cy.get('#parity-cozy-unchecked', { timeout: 60000 }).should('exist')
    cy.document().then(document => document.fonts.ready)
    let actual: Record<string, Record<string, unknown>>
    cy.document().then((document) => {
      const style = document.createElement('style')
      style.textContent = '*{pointer-events:none!important}'
      document.head.append(style)
      actual = readMetrics(document, 'parity')
    })
    cy.document().then((document) => {
      document.open()
      document.write(referenceHtml())
      document.close()
    })
    cy.window().should((window) => {
      expect((window as unknown as { sapCheckBoxReferenceReady?: boolean }).sapCheckBoxReferenceReady).to.equal(true)
    })
    cy.document().then(document => document.fonts.ready)
    let reference: Record<string, Record<string, unknown>>
    cy.document().then((document) => {
      reference = readMetrics(document, 'sap')
      for (const key of Object.keys(reference))
        compareMetrics(actual[key]!, reference[key]!, key)
    })
  })
})
