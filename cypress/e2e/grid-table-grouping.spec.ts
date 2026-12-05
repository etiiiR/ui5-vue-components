function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://localhost:6006'))
}

describe('sap.ui.table JSON grouping', () => {
  beforeEach(() => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--grouped-rows&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')
    cy.get('[role="treegrid"]').should('exist')
  })

  it('renders sorted group headers and expands or collapses from the group selector', () => {
    cy.get('.sapUiTableCtrl .sapUiTableGroupHeaderRow').should('have.length', 2)
    cy.get('.sapUiTableGroupHeaderRow .sapUiTableGroupHeaderText').should('have.length', 2).then(($titles) => {
      expect([...$titles].map(title => title.textContent?.trim())).to.deep.equal(['Notebooks - 2', 'Storage - 2'])
    })
    cy.get('.sapUiTableGroupIconOpen').first().should(($icon) => {
      const iconGlyph = getComputedStyle($icon[0], '::before')
      expect(iconGlyph.content).not.to.equal('none')
      expect(iconGlyph.fontFamily).to.contain('SAP-icons')
    })
    cy.get('.sapUiTableRowSelectable .sapUiTableRowSelectionCell').first().should(($cell) => {
      expect(getComputedStyle($cell[0], '::after').display).to.equal('flex')
    })

    cy.get('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="0"] .sapUiTableRowSelectionCell')
      .first()
      .focus()
      .trigger('keydown', { key: 'F4' })

    cy.get('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="0"] .sapUiTableRowSelectionCell')
      .first()
      .should('have.attr', 'aria-expanded', 'false')
    cy.get('.sapUiTableCtrl .sapUiTableGroupHeaderRow').should('have.length', 2)
    cy.get('.sapUiTableCtrl').should(($table) => {
      const content = $table.text()
      expect(content).to.contain('ITelO Vault')
      expect(content).to.contain('Portable DVD Player')
      expect(content).not.to.contain('Notebook Basic 15')
      expect(content).not.to.contain('Notebook Professional 15')
    })

    cy.get('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="0"] .sapUiTableRowSelectionCell')
      .first()
      .trigger('keypress', { key: '+' })
    cy.get('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="0"] .sapUiTableRowSelectionCell')
      .first()
      .should('have.attr', 'aria-expanded', 'true')
      .trigger('keydown', { key: 'ArrowLeft' })
      .should('have.attr', 'aria-expanded', 'false')
      .trigger('keydown', { key: 'ArrowDown', altKey: true })
      .should('have.attr', 'aria-expanded', 'true')
      .trigger('keydown', { key: 'ArrowUp', altKey: true })
      .should('have.attr', 'aria-expanded', 'false')
    cy.get('.sapUiTableCtrl').should(($table) => {
      expect($table.text()).not.to.contain('Notebook Basic 15')
      expect($table.text()).not.to.contain('Notebook Professional 15')
    })
  })

  it('extends and contracts keyboard selection across group headers', () => {
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="2"]')
      .focus()
      .click()
      .trigger('keydown', { key: 'Shift', shiftKey: true })
      .trigger('keydown', { key: 'ArrowDown', shiftKey: true })

    cy.get('.sapUiTableContentRow[data-ui5-row-index="2"]')
      .should('have.attr', 'aria-selected', 'true')
    cy.get('.sapUiTableContentRow[data-ui5-row-index="4"]')
      .should('have.attr', 'aria-selected', 'true')
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="4"]')
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })
    cy.get('.sapUiTableGroupHeaderRow[data-ui5-group-row-index="3"]')
      .should('not.have.attr', 'aria-selected')

    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="4"]')
      .trigger('keydown', { key: 'ArrowUp', shiftKey: true })
    cy.get('.sapUiTableContentRow[data-ui5-row-index="2"]')
      .should('have.attr', 'aria-selected', 'true')
    cy.get('.sapUiTableContentRow[data-ui5-row-index="4"]')
      .should('have.attr', 'aria-selected', 'false')
    cy.get('.sapUiTableRowSelectionCell[data-ui5-row-index="2"]')
      .should(($cell) => {
        expect($cell[0].ownerDocument.activeElement).to.equal($cell[0])
      })
  })
})
