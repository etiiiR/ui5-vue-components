interface InputState {
  id: string
  label: string
  props: Record<string, string | boolean>
}

const inputStates: InputState[] = [
  { id: 'default', label: 'Default', props: { value: 'Product ID' } },
  { id: 'disabled', label: 'Disabled', props: { value: 'Product ID', enabled: false } },
  { id: 'read-only', label: 'Read only', props: { value: 'Product ID', editable: false } },
  { id: 'error', label: 'Error', props: { value: '12', valueState: 'Error', valueStateText: 'Enter a valid product ID.' } },
  { id: 'warning', label: 'Warning', props: { value: '12', valueState: 'Warning', valueStateText: 'This product is nearly out of stock.' } },
  { id: 'success', label: 'Success', props: { value: '12', valueState: 'Success', valueStateText: 'The product ID is valid.' } },
  { id: 'information', label: 'Information', props: { value: '12', valueState: 'Information', valueStateText: 'Product ID from the catalog.' } },
  { id: 'value-help', label: 'Value help', props: { value: 'HT-1000', showValueHelp: true } },
]

const styleProperties = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'color',
  'backgroundColor',
  'textAlign',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderTopStyle',
  'borderTopColor',
  'borderBottomWidth',
  'borderBottomStyle',
  'borderBottomColor',
  'outlineWidth',
  'outlineStyle',
  'outlineColor',
  'boxShadow',
  'borderRadius',
  'boxSizing',
]

function sapInputReferenceHtml() {
  const sections = ['cozy', 'compact'].map((density) => {
    const rows = inputStates.map(({ id, label }) => `
      <div style="display:flex;align-items:center;gap:20px;min-height:56px;border-bottom:1px solid #ddd">
        <span style="flex:0 0 110px">${label}</span>
        <span id="sap-target-${density}-${id}" style="display:contents"></span>
      </div>`).join('')
    return `
      <section class="${density === 'compact' ? 'sapUiSizeCompact' : ''}" style="margin-bottom:28px;padding:20px;background:#fff">
        <h2 style="margin:0.83em 0;font-size:1.5em;font-weight:bold">${density === 'compact' ? 'Compact' : 'Cozy'} — SAPUI5 1.153.0</h2>
        ${rows}
      </section>`
  }).join('')

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 Input visual reference</title>
        <script id="sap-ui-bootstrap" src="https://sapui5.hana.ondemand.com/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style>
      </head>
      <body class="sapUiBody">
        <main style="box-sizing:border-box;min-height:100vh;padding:24px;background:#f5f6f7;font-family:var(--sapFontFamily);font-size:var(--sapFontSize)">
          ${sections}
        </main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const states = ${JSON.stringify(inputStates)};
            for (const density of ['cozy', 'compact']) {
              for (const state of states) {
                new sap.m.Input({ id: 'sap-' + density + '-' + state.id, width: '12rem', ...state.props })
                  .placeAt('sap-target-' + density + '-' + state.id);
              }
            }
            sap.ui.getCore().applyChanges();
            window.sapInputReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function readInputMetrics(document: Document, prefix: string) {
  const result: Record<string, Record<string, unknown>> = {}
  const view = document.defaultView
  if (!view)
    throw new Error('The visual reference document has no window')

  for (const density of ['cozy', 'compact']) {
    for (const { id } of inputStates) {
      const controlId = `${prefix}-${density}-${id}`
      const root = document.getElementById(controlId)
      const input = document.getElementById(`${controlId}-inner`)
      const wrapper = root?.querySelector<HTMLElement>('.sapMInputBaseContentWrapper')
      if (!root || !input || !wrapper)
        throw new Error(`Missing rendered Input control: ${controlId}`)

      const pickStyle = (element: Element) => {
        const style = view.getComputedStyle(element)
        return Object.fromEntries(styleProperties.map(property => [property, style[property as keyof CSSStyleDeclaration]]))
      }
      const bounds = (element: Element) => {
        const rect = element.getBoundingClientRect()
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
      }
      const icon = root.querySelector<HTMLElement>('.sapMInputBaseIconContainer .sapUiIcon')
      result[`${density}-${id}`] = {
        classes: [...root.classList].filter(name => name.startsWith('sapMInput')).sort(),
        root: bounds(root),
        input: bounds(input),
        wrapper: bounds(wrapper),
        inputStyle: pickStyle(input),
        wrapperStyle: pickStyle(wrapper),
        icon: icon ? { bounds: bounds(icon), style: pickStyle(icon) } : null,
      }
    }
  }
  return result
}

function expectInputMetrics(actual: Record<string, unknown>, expected: Record<string, unknown>, key: string) {
  expect(actual.classes, `${key} state classes`).to.deep.equal(expected.classes)
  expect(actual.inputStyle, `${key} input style`).to.deep.equal(expected.inputStyle)
  expect(actual.wrapperStyle, `${key} wrapper style`).to.deep.equal(expected.wrapperStyle)
  expect(actual.icon, `${key} icon`).to.deep.equal(expected.icon)
  for (const elementName of ['root', 'input', 'wrapper']) {
    const expectedBounds = expected[elementName] as Record<string, number>
    const actualBounds = actual[elementName] as Record<string, number>
    for (const coordinate of ['x', 'y', 'width', 'height']) {
      expect(actualBounds[coordinate], `${key} ${elementName}.${coordinate}`)
        .to
        .be
        .closeTo(expectedBounds[coordinate], 0.5)
    }
  }
}

describe('sap.m.Input Horizon visual parity', () => {
  it('matches pinned SAPUI5 1.153.0 states and geometry in cozy and compact density', () => {
    cy.viewport(1400, 1200)
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--visual-parity-matrix&viewMode=story')
    cy.document().then((document) => {
      document.open()
      document.write(sapInputReferenceHtml())
      document.close()
    })

    cy.window().should((window) => {
      expect((window as unknown as { sapInputReferenceReady?: boolean }).sapInputReferenceReady).to.equal(true)
    })
    cy.get('#sap-cozy-default-inner').should(($input) => {
      expect(getComputedStyle($input[0]).fontFamily).to.include('72')
      expect(getComputedStyle($input[0]).fontSize).to.equal('14px')
    })

    let reference: Record<string, Record<string, unknown>>
    let focusedReference: Record<string, unknown>
    cy.document().then((document) => {
      reference = readInputMetrics(document, 'sap')
    })
    cy.document().then(document => document.getElementById('sap-cozy-default-inner')?.focus({ preventScroll: true }))
    cy.get('#sap-cozy-default').should('have.class', 'sapMFocus')
    cy.document().then((document) => {
      focusedReference = readInputMetrics(document, 'sap')['cozy-default']!
    })

    cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--visual-parity-matrix&viewMode=story')
    cy.get('#parity-cozy-default-inner').should(($input) => {
      expect(getComputedStyle($input[0]).fontFamily).to.include('72')
      expect(getComputedStyle($input[0]).fontSize).to.equal('14px')
    }).then(() => {
      cy.document().then((document) => {
        const candidate = readInputMetrics(document, 'parity')
        for (const key of Object.keys(reference))
          expectInputMetrics(candidate[key]!, reference[key]!, key)
      })
    })

    cy.document().then(document => document.getElementById('parity-cozy-default-inner')?.focus({ preventScroll: true }))
    cy.get('#parity-cozy-default').should('have.class', 'sapMFocus')
    cy.document().then((document) => {
      const actual = readInputMetrics(document, 'parity')['cozy-default']!
      expectInputMetrics(actual, focusedReference, 'focused cozy default')
    })
  })
})
