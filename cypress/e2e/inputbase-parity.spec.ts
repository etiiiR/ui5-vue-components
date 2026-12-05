interface InputState {
  id: string
  label: string
  props: Record<string, string | boolean>
}

const inputStates: InputState[] = [
  { id: 'default', label: 'Default', props: { value: 'Quantity' } },
  { id: 'disabled', label: 'Disabled', props: { value: 'Quantity', enabled: false } },
  { id: 'read-only', label: 'Read only', props: { value: 'Quantity', editable: false } },
  { id: 'error', label: 'Error', props: { value: '12', valueState: 'Error', valueStateText: 'Enter a valid quantity.' } },
  { id: 'warning', label: 'Warning', props: { value: '12', valueState: 'Warning', valueStateText: 'This quantity is unusually high.' } },
  { id: 'success', label: 'Success', props: { value: '12', valueState: 'Success', valueStateText: 'Quantity is valid.' } },
  { id: 'information', label: 'Information', props: { value: '12', valueState: 'Information', valueStateText: 'Quantity in stock.' } },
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
const messageStyleProperties = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'color',
  'backgroundColor',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'minWidth',
  'maxWidth',
  'whiteSpace',
  'boxShadow',
  'borderRadius',
  'position',
  'zIndex',
]

function sapReferenceHtml() {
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
        <title>SAPUI5 InputBase visual reference</title>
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
            window.sapInputBaseReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function readControlMetrics(document: Document, prefix: string) {
  const result: Record<string, unknown> = {}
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
        throw new Error(`Missing rendered input base control: ${controlId}`)

      const inputStyle = view.getComputedStyle(input)
      const wrapperStyle = view.getComputedStyle(wrapper)
      const pick = (style: CSSStyleDeclaration) => Object.fromEntries(styleProperties.map(property => [property, style[property as keyof CSSStyleDeclaration]]))
      const bounds = (element: Element) => {
        const rect = element.getBoundingClientRect()
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
      }

      result[`${density}-${id}`] = {
        root: bounds(root),
        input: bounds(input),
        wrapper: bounds(wrapper),
        inputStyle: pick(inputStyle),
        wrapperStyle: pick(wrapperStyle),
        ui5StateClasses: [...root.classList].filter(className => className.startsWith('sapMInputBase')),
      }
    }
  }
  return result
}

function expectControlMetrics(actual: Record<string, unknown>, expected: Record<string, unknown>, key: string) {
  expect(actual.ui5StateClasses, `${key} state classes`).to.deep.equal(expected.ui5StateClasses)
  expect(actual.inputStyle, `${key} input style`).to.deep.equal(expected.inputStyle)
  expect(actual.wrapperStyle, `${key} wrapper style`).to.deep.equal(expected.wrapperStyle)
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

function readValueStateMessage(document: Document, controlId: string) {
  const message = document.getElementById(`${controlId}-message`)
  const view = document.defaultView
  if (!message || !view)
    throw new Error('The focused error input did not render its value-state message')
  const style = view.getComputedStyle(message)
  const iconStyle = view.getComputedStyle(message, '::before')
  const rect = message.getBoundingClientRect()
  const input = document.getElementById(message.id.replace(/-message$/, '-inner'))
  const inputY = input?.getBoundingClientRect().y ?? null
  return {
    classes: [...message.classList],
    text: message.textContent?.trim(),
    bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    scrollY: view.scrollY,
    inputY,
    style: Object.fromEntries(messageStyleProperties.map(property => [property, style[property as keyof CSSStyleDeclaration]])),
    icon: {
      content: iconStyle.content,
      color: iconStyle.color,
      fontFamily: iconStyle.fontFamily,
      fontSize: iconStyle.fontSize,
    },
  }
}

function focusWithoutScrolling(document: Document, id: string) {
  const input = document.getElementById(id) as HTMLInputElement | null
  if (!input || typeof input.focus !== 'function')
    throw new Error(`Missing focus target: ${id}`)
  input.focus({ preventScroll: true })
}

function expectValueStateMessage(actual: ReturnType<typeof readValueStateMessage>, expected: ReturnType<typeof readValueStateMessage>, key: string) {
  expect(actual.classes, `${key} classes`).to.deep.equal(expected.classes)
  expect(actual.text, `${key} text`).to.equal(expected.text)
  expect(actual.style, `${key} style`).to.deep.equal(expected.style)
  expect(actual.icon, `${key} icon`).to.deep.equal(expected.icon)
  for (const coordinate of ['x', 'y', 'width', 'height'] as const)
    expect(actual.bounds[coordinate], `${key} ${coordinate} (scrollY ${actual.scrollY}, inputY ${actual.inputY}; SAP scrollY ${expected.scrollY}, inputY ${expected.inputY})`).to.be.closeTo(expected.bounds[coordinate], 1)
}

describe('sap.m.InputBase Horizon visual parity', () => {
  it('matches pinned SAPUI5 1.153.0 geometry and computed styles for cozy and compact states', () => {
    cy.viewport(1200, 1000)
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-inputbase--default&viewMode=story')
    cy.document().then((document) => {
      document.open()
      document.write(sapReferenceHtml())
      document.close()
    })

    cy.window().should((window) => {
      expect((window as unknown as { sapInputBaseReferenceReady?: boolean }).sapInputBaseReferenceReady).to.equal(true)
    })
    cy.get('#sap-cozy-default-inner').should(($input) => {
      const style = getComputedStyle($input[0])
      expect(style.fontFamily).to.include('72')
      expect(style.fontSize).to.equal('14px')
      expect(style.boxSizing).to.equal('border-box')
    })

    let reference: Record<string, unknown>
    const referenceFocused: Record<string, Record<string, unknown>> = {}
    const referenceMessages: Record<string, ReturnType<typeof readValueStateMessage>> = {}
    cy.document().then((document) => {
      reference = readControlMetrics(document, 'sap')
    })
    cy.document().then(document => focusWithoutScrolling(document, 'sap-cozy-default-inner'))
    cy.get('#sap-cozy-default').should('have.class', 'sapMFocus')
    cy.document().then((document) => {
      referenceFocused.cozy = (readControlMetrics(document, 'sap')['cozy-default'] as Record<string, unknown>)
    })
    cy.document().then(document => focusWithoutScrolling(document, 'sap-compact-default-inner'))
    cy.get('#sap-compact-default').should('have.class', 'sapMFocus')
    cy.document().then((document) => {
      referenceFocused.compact = (readControlMetrics(document, 'sap')['compact-default'] as Record<string, unknown>)
    })
    cy.document().then(document => focusWithoutScrolling(document, 'sap-cozy-error-inner'))
    cy.get('#sap-cozy-error-message').should('be.visible')
    cy.document().then((document) => {
      referenceMessages.cozy = readValueStateMessage(document, 'sap-cozy-error')
    })
    cy.document().then(document => focusWithoutScrolling(document, 'sap-compact-error-inner'))
    cy.get('#sap-compact-error-message').should('be.visible')
    cy.document().then((document) => {
      referenceMessages.compact = readValueStateMessage(document, 'sap-compact-error')
    })

    cy.visit('http://localhost:6006/iframe.html?id=sap-m-inputbase--visual-parity-matrix&viewMode=story')
    cy.get('#parity-cozy-default-inner').should(($input) => {
      const style = getComputedStyle($input[0])
      expect(style.fontFamily).to.include('72')
      expect(style.fontSize).to.equal('14px')
      expect(style.boxSizing).to.equal('border-box')
    }).then(() => {
      cy.document().then((document) => {
        const candidate = readControlMetrics(document, 'parity')
        for (const key of Object.keys(reference)) {
          expectControlMetrics(candidate[key] as Record<string, unknown>, reference[key] as Record<string, unknown>, key)
        }
      })
    })

    cy.document().then(document => focusWithoutScrolling(document, 'parity-cozy-default-inner'))
    cy.get('#parity-cozy-default').should('have.class', 'sapMFocus')
    cy.document().then((document) => {
      const actual = readControlMetrics(document, 'parity')['cozy-default'] as Record<string, unknown>
      expectControlMetrics(actual, referenceFocused.cozy, 'focused cozy')
    })

    cy.document().then(document => focusWithoutScrolling(document, 'parity-compact-default-inner'))
    cy.get('#parity-compact-default').should('have.class', 'sapMFocus')
    cy.document().then((document) => {
      const actual = readControlMetrics(document, 'parity')['compact-default'] as Record<string, unknown>
      expectControlMetrics(actual, referenceFocused.compact, 'focused compact')
    })

    cy.document().then(document => focusWithoutScrolling(document, 'parity-cozy-error-inner'))
    cy.get('#parity-cozy-error-message').should('be.visible')
    cy.document().then((document) => {
      expectValueStateMessage(readValueStateMessage(document, 'parity-cozy-error'), referenceMessages.cozy, 'cozy error message')
    })

    cy.document().then(document => focusWithoutScrolling(document, 'parity-compact-error-inner'))
    cy.get('#parity-compact-error-message').should('be.visible')
    cy.document().then((document) => {
      expectValueStateMessage(readValueStateMessage(document, 'parity-compact-error'), referenceMessages.compact, 'compact error message')
    })
  })
})
