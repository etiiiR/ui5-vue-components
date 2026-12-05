function sapSuggestionReferenceHtml(compact: boolean) {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <link rel="stylesheet" href="https://sapui5.hana.ondemand.com/1.153.0/resources/sap/m/themes/sap_horizon/library.css">
        <script id="sap-ui-bootstrap" src="https://sapui5.hana.ondemand.com/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style>
      </head>
      <body class="${compact ? 'sapUiSizeCompact ' : ''}sapUiBody">
        <div style="padding:24px"><div id="sap-input-target"></div></div>
        <script>
          sap.ui.getCore().attachInit(function () {
            const input = new sap.m.Input({
              id: 'sap-suggestion-input',
              value: 'Notebook',
              showSuggestion: true,
              suggestionItems: [new sap.ui.core.Item({ key: 'HT-1000', text: 'Notebook Basic 15', additionalText: 'Notebook' })]
            });
            input.placeAt('sap-input-target');
            sap.ui.getCore().applyChanges();
            input.showItems();
            window.sapSuggestionReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function sapSuggestionGeometryReferenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <link rel="stylesheet" href="https://sapui5.hana.ondemand.com/1.153.0/resources/sap/m/themes/sap_horizon/library.css">
        <script id="sap-ui-bootstrap" src="https://sapui5.hana.ondemand.com/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-size="cozy" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style>
      </head>
      <body class="sapUiBody">
        <div id="sap-input-target"></div>
        <script>
          sap.ui.getCore().attachInit(function () {
            const input = new sap.m.Input({
              id: 'sap-suggestion-input',
              width: '190px',
              value: 'Notebook',
              showSuggestion: true,
              suggestionItems: [
                new sap.ui.core.ListItem({ key: 'HT-1000', text: 'Notebook Basic 15', additionalText: 'Notebook' }),
                new sap.ui.core.ListItem({ key: 'HT-1001', text: 'Notebook Basic 17', additionalText: 'Notebook' }),
                new sap.ui.core.ListItem({ key: 'HT-1117', text: 'Wireless DSL Router / Repeater and Print Server', additionalText: 'Router' })
              ]
            });
            input.placeAt('sap-input-target');
            sap.ui.getCore().applyChanges();
            input.showItems();
            window.sapSuggestionGeometryReady = true;
          });
        </script>
      </body>
    </html>`
}

function measureSuggestionPopup(document: Document) {
  const anchor = document.querySelector<HTMLElement>('.sapMInputBaseContentWrapper')
  const popup = document.querySelector<HTMLElement>('.sapMSuggestionsPopover')
  const list = document.querySelector<HTMLElement>('.sapMSuggestionsPopover .sapMListUl')
  const row = list?.querySelector<HTMLElement>('.sapMLIB')
  if (!anchor || !popup || !list || !row)
    throw new Error('The open suggestion popup is missing its anchor or list')
  const anchorBounds = anchor.getBoundingClientRect()
  const popupBounds = popup.getBoundingClientRect()
  const listBounds = list.getBoundingClientRect()
  return {
    anchorWidth: anchorBounds.width,
    popupLeftFromAnchor: popupBounds.left - anchorBounds.left,
    popupTopFromAnchorBottom: popupBounds.top - anchorBounds.bottom,
    popupWidth: popupBounds.width,
    popupHeight: popupBounds.height,
    listHeight: listBounds.height,
    rowHeight: row.getBoundingClientRect().height,
    usesDefaultWidth: popup.classList.contains('sapMSuggestionPopoverDefaultWidth'),
  }
}

describe('sap.m.Input suggestion highlighting parity', () => {
  it('matches SAPUI5 1.153.0 highlight typography in cozy and compact open suggestion lists', () => {
    cy.viewport(1280, 720)
    ;(['cozy', 'compact'] as const).forEach((density) => {
      let sapTypography: { fontWeight: string, fontFamily: string, fontSize: string }
      const compact = density === 'compact'
      cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--suggestions-open&viewMode=story')
      cy.document().then((document) => {
        document.open()
        document.write(sapSuggestionReferenceHtml(compact))
        document.close()
      })

      cy.window().should((window) => {
        expect((window as unknown as { sapSuggestionReferenceReady?: boolean }).sapSuggestionReferenceReady).to.equal(true)
      })
      cy.get('.sapMSuggestionsPopover .sapMSLITitleOnly .sapMInputHighlight').should('exist').then(($highlight) => {
        const style = getComputedStyle($highlight[0])
        expect($highlight[0].textContent).to.equal('Notebook')
        expect(style.fontFamily).to.include('72')
        sapTypography = { fontWeight: style.fontWeight, fontFamily: style.fontFamily, fontSize: style.fontSize }
      })

      cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--suggestions-open&viewMode=story')
      cy.document().then((document) => {
        document.documentElement.classList.toggle('sapUiSizeCompact', compact)
        document.body.classList.toggle('sapUiSizeCompact', compact)
      })
      cy.get('.sapMSuggestionsPopover .sapMSLITitleOnly .sapMInputHighlight').should('exist').then(($highlight) => {
        const style = getComputedStyle($highlight[0])
        expect($highlight[0].textContent).to.equal('Notebook')
        expect({ fontWeight: style.fontWeight, fontFamily: style.fontFamily, fontSize: style.fontSize }).to.deep.equal(sapTypography)
      })
    })
  })

  it('matches SAPUI5 1.153.0 suggestion popup sizing and anchor placement', () => {
    cy.viewport(1280, 720)
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--suggestions-open&viewMode=story')
    cy.document().then((document) => {
      document.open()
      document.write(sapSuggestionGeometryReferenceHtml())
      document.close()
    })

    let sapGeometry: ReturnType<typeof measureSuggestionPopup>
    cy.window().should((window) => {
      expect((window as unknown as { sapSuggestionGeometryReady?: boolean }).sapSuggestionGeometryReady).to.equal(true)
      expect((window as unknown as { sap?: { ui?: { version?: string } } }).sap?.ui?.version).to.equal('1.153.0')
    })
    cy.get('.sapMSuggestionsPopover .sapMLIB').should('have.length', 3)
    cy.document().then((document) => {
      sapGeometry = measureSuggestionPopup(document)
    })

    cy.visit('http://localhost:6006/iframe.html?id=sap-m-input--suggestions-open&viewMode=story')
    cy.get('.sapMSuggestionsPopover .sapMLIB').should('have.length', 3)
    cy.document().then((document) => {
      const actual = measureSuggestionPopup(document)
      expect(actual.usesDefaultWidth).to.equal(sapGeometry.usesDefaultWidth)
      for (const key of [
        'anchorWidth',
        'popupLeftFromAnchor',
        'popupTopFromAnchor',
        'popupWidth',
        'popupHeight',
        'listHeight',
        'rowHeight',
      ] as const) {
        expect(actual[key], key).to.be.closeTo(sapGeometry[key], 1)
      }
    })
  })
})
