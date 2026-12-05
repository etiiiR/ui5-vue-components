function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.Label rendering', () => {
  it('renders a visible default Label with SAP classes and text', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-label--basic&viewMode=story`, {
      onBeforeLoad: (window) => {
        const browserWindow = window as Window & { labelRuntimeErrors: string[] }
        browserWindow.labelRuntimeErrors = []
        window.addEventListener('error', event => browserWindow.labelRuntimeErrors.push(event.message))
        window.addEventListener('unhandledrejection', event => browserWindow.labelRuntimeErrors.push(String(event.reason)))
        for (const level of ['error', 'warn'] as const) {
          const original = window.console[level].bind(window.console)
          window.console[level] = (...args: unknown[]) => {
            browserWindow.labelRuntimeErrors.push(args.map(String).join(' '))
            original(...args)
          }
        }
      },
    })
    cy.get('.sapMLabel', { timeout: 60000 }).should(($label) => {
      expect($label).to.have.length(1)
      expect($label).to.have.class('sapMLabelMaxWidth')
      expect($label).to.contain.text('Product Name')
    })
  })

  it('renders the inherited invisible-control placeholder', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-label--invisible&viewMode=story`)
    cy.get('#sap-ui-invisible-label-invisible.sapUiHiddenPlaceholder')
      .should('have.attr', 'aria-hidden', 'true')
      .and('have.attr', 'data-sap-ui', 'sap-ui-invisible-label-invisible')
    cy.get('#label-invisible.sapMLabel').should('not.exist')
  })
})
