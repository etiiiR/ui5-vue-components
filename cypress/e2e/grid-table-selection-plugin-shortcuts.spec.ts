function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.ui.table SelectionPlugin keyboard shortcuts', () => {
  it('routes shortcuts to the deprecated plugin when a dependent SelectionPlugin also exists', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--selection-plugin-keyboard-shortcuts&viewMode=story`)
    cy.get('[data-selection-plugin-dependent="true"]', { timeout: 60000 }).should('exist')
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .focus()
      .trigger('keydown', { key: 'a', ctrlKey: true })
    cy.get('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]').should('have.length', 3)

    cy.get('.sapUiTableDataCell[data-ui5-row-index="0"][data-ui5-column-index="0"]')
      .trigger('keydown', { key: 'a', ctrlKey: true, shiftKey: true })
    cy.get('.ui5-grid-table-scroll tr.sapUiTableContentRow[aria-selected="true"]').should('have.length', 0)
  })
})
