const storybookUrl = Cypress.config('baseUrl') || 'http://localhost:6006'

describe('sap.ui.table DataStateIndicator plugin', () => {
  beforeEach(() => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--data-state-indicator&viewMode=story`)
    cy.get('.sapUiTableBefore > .sapMMsgStrip', { timeout: 20000 }).should('be.visible')
  })

  it('renders the Horizon MessageStrip before the table header with accessible type and close labels', () => {
    cy.get('.sapUiTableBefore > .sapMMsgStrip').then(($strip) => {
      const strip = $strip[0]
      const style = getComputedStyle(strip)
      const bounds = strip.getBoundingClientRect()
      const header = strip.ownerDocument.querySelector('.sapUiTableColHdrTr')!.getBoundingClientRect()

      expect(style.boxSizing).to.equal('border-box')
      expect(style.borderTopWidth).to.equal('1px')
      expect(style.borderRadius).not.to.equal('0px')
      expect(Number.parseFloat(style.minHeight)).to.be.at.least(32)
      expect(bounds.bottom).to.be.at.most(header.top)
      expect(strip.getAttribute('role')).to.equal('note')
      expect(strip.getAttribute('data-sap-ui-ms-closable')).to.equal('true')
      expect(strip.querySelector('.sapMMsgStripIcon')).not.to.equal(null)
      expect(strip.querySelector('.sapMMsgStripMessage')?.textContent).to.equal('Name is required')
      expect(strip.querySelector('.sapMMsgStripCloseButton')?.getAttribute('aria-label')).to.equal('Error Message Strip Close')

      const labelledBy = strip.ownerDocument.querySelector('.sapUiTable')?.getAttribute('aria-labelledby')?.split(' ')
      expect(labelledBy).to.include(strip.id)
    })
  })

  it('closes the strip and removes its table association', () => {
    cy.get('.sapMMsgStripCloseButton').click()
    cy.get('.sapUiTableBefore > .sapMMsgStrip').should('not.exist')
    cy.get('.sapUiTable').should(($table) => {
      expect($table.attr('aria-labelledby') ?? '').not.to.contain('data-state-message')
    })
  })

  it('shows filter state and restores the indicator on clear', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--data-state-indicator-filtering&viewMode=story`)
    cy.get('.sapMMsgStrip .sapMLnk', { timeout: 20000 }).should('have.text', 'Filter Items').click()
    cy.get('.sapUiTableExt .sapMTB-Info-CTX').should('be.visible').and('contain.text', 'Filtered By: Errors').and('have.attr', 'role', 'toolbar').then(($toolbar) => {
      expect($toolbar).to.have.class('sapMIBar-CTX')
      expect(getComputedStyle($toolbar[0]).paddingLeft).to.equal('16px')
      const labelledBy = $toolbar.attr('aria-labelledby')
      expect(labelledBy).to.equal($toolbar.find('.sapMText').attr('id'))
    })
    cy.get('.sapMMsgStrip').should('have.attr', 'data-sap-ui-ms-closable', 'false')
    cy.get('.sapMMsgStrip .sapMLnk').should('have.text', 'Clear Filter').click()
    cy.get('.sapUiTableExt .sapMTB-Info-CTX').should('not.exist')
    cy.get('.sapMMsgStrip .sapMLnk').should('have.text', 'Filter Items')
  })
})
