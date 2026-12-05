import productRows from '../../src/data/products.json'

const products = productRows.slice(0, 10).map(({ Name, ProductId }) => ({ Name, ProductId }))

const styleProperties = [
  'boxSizing',
  'display',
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
  'borderRadius',
]

function sapGridTableReferenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 Table editable cell visual reference</title>
        <script id="sap-ui-bootstrap" src="https://sapui5.hana.ondemand.com/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#f5f6f7}#reference-table{width:724px;height:420px}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="reference-page"><div id="reference-table"></div></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            sap.ui.require(['sap/m/plugins/ColumnAIAction'], function (ColumnAIAction) {
              const table = new sap.ui.table.Table({
              width: '724px',
              height: '420px',
              visibleRowCount: 10,
              selectionMode: 'MultiToggle',
              enableColumnReordering: false,
              extension: [new sap.m.OverflowToolbar({
                style: 'Clear',
                content: [new sap.m.Title({ text: 'Products' })]
              })],
              columns: [
                new sap.ui.table.Column({
                  width: '11rem',
                  label: new sap.m.Label({ text: 'Product Name' }),
                  template: new sap.m.Text({ text: '{Name}', wrapping: false }),
                  dependents: [new ColumnAIAction()]
                }),
                new sap.ui.table.Column({
                  width: '11rem',
                  label: new sap.m.Label({ text: 'Product Id' }),
                  template: new sap.m.Input({ value: '{ProductId}' })
                })
              ]
              });
              table.setModel(new sap.ui.model.json.JSONModel({ ProductCollection: ${JSON.stringify(products)} }));
              table.bindRows('/ProductCollection');
              table.placeAt('reference-table');
              sap.ui.getCore().applyChanges();
              window.sapGridTableInputReferenceReady = true;
            });
          });
        </script>
      </body>
    </html>`
}

function readEditableCellMetrics(document: Document) {
  const view = document.defaultView
  const table = document.querySelector<HTMLElement>('.sapUiTable')
  const inputRoot = table?.querySelector<HTMLElement>('.sapUiTableContentRow .sapMInputBase')
  const row = inputRoot?.closest<HTMLElement>('tr.sapUiTableContentRow')
  const cell = inputRoot?.closest<HTMLElement>('td.sapUiTableDataCell')
  const inputWrapper = inputRoot?.querySelector<HTMLElement>('.sapMInputBaseContentWrapper')
  const input = inputRoot?.querySelector<HTMLInputElement>('input')
  const missing = Object.entries({ view, table, row, cell, inputRoot, inputWrapper, input })
    .filter(([, value]) => !value)
    .map(([name]) => name)
  if (missing.length)
    throw new Error(`The editable Product Id cell is missing: ${missing.join(', ')}`)

  const bounds = (element: Element) => {
    const rect = element.getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  }
  const style = (element: Element) => {
    const computed = view.getComputedStyle(element)
    return Object.fromEntries(styleProperties.map((property) => {
      const value = computed[property as keyof CSSStyleDeclaration]
      if (property === 'textAlign' && (value === 'start' || value === 'end')) {
        const direction = computed.direction
        return [property, value === 'start' ? direction === 'rtl' ? 'right' : 'left' : direction === 'rtl' ? 'left' : 'right']
      }
      return [property, value]
    }))
  }
  return {
    row: bounds(row),
    cell: bounds(cell),
    inputRoot: bounds(inputRoot),
    inputWrapper: bounds(inputWrapper),
    input: bounds(input),
    inputWrapperStyle: style(inputWrapper),
    inputStyle: style(input),
    value: input.value,
  }
}

function expectSameBounds(actual: Record<string, unknown>, expected: Record<string, unknown>, elementName: string, coordinates = ['x', 'y', 'width', 'height']) {
  const actualBounds = actual[elementName] as Record<string, number>
  const expectedBounds = expected[elementName] as Record<string, number>
  for (const coordinate of coordinates) {
    expect(actualBounds[coordinate], `${elementName}.${coordinate}`)
      .to
      .be
      .closeTo(expectedBounds[coordinate], 0.5)
  }
}

describe('sap.ui.table editable Input Horizon visual parity', () => {
  it('matches the SAPUI5 1.153.0 Basic Product Id cell geometry and computed styles', () => {
    cy.viewport(756, 488)
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--basic&viewMode=story')
    cy.document().then((document) => {
      document.open()
      document.write(sapGridTableReferenceHtml())
      document.close()
    })
    cy.window().should((window) => {
      expect((window as unknown as { sapGridTableInputReferenceReady?: boolean }).sapGridTableInputReferenceReady).to.equal(true)
    })
    cy.get('.sapUiTable .sapMInputBase').should('have.length', 10)
    cy.get('.sapUiTable .sapMInputBase input').should(($inputs) => {
      expect(getComputedStyle($inputs[0]).fontFamily).to.include('72')
    })

    let reference: ReturnType<typeof readEditableCellMetrics>
    cy.document().then((document) => {
      reference = readEditableCellMetrics(document)
    })

    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--basic&viewMode=story')
    cy.get('#basic-products-table .sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="1"] .sapMInputBase')
      .should('have.length', 10)
      .then(() => {
        cy.document().then((document) => {
          const actual = readEditableCellMetrics(document)
          expect(actual.value).to.equal(reference.value)
          expect(actual.inputWrapperStyle).to.deep.equal(reference.inputWrapperStyle)
          expect(actual.inputStyle).to.deep.equal(reference.inputStyle)
          expectSameBounds(actual, reference, 'row', ['x', 'y', 'height'])
          for (const elementName of ['cell', 'inputRoot', 'inputWrapper', 'input'])
            expectSameBounds(actual, reference, elementName)
        })
      })
  })
})
