describe('sap.m.Toolbar visual parity', () => {
  it('exposes the toolbar role only with two visible interactive controls', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbar--accessibility-role-threshold&viewMode=story`)
    cy.get('[data-cy="single-interactive"]').should('be.visible').and('not.have.attr', 'role')
    cy.get('[data-cy="multiple-interactive"]').should('be.visible').and('have.attr', 'role', 'toolbar')
  })

  it('matches SAP Horizon cozy toolbar height, layout and design classes', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(900, 300)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbar--default&viewMode=story`)
    cy.get('.sapMTB', { timeout: 60000 }).should('have.length', 1).then(($toolbars) => {
      const toolbar = $toolbars[0]
      const rect = toolbar.getBoundingClientRect()
      expect(rect.height).to.equal(44)
      expect(toolbar.classList.contains('sapMTBStandard')).to.equal(true)
      expect(toolbar.classList.contains('sapMTB-Auto-CTX')).to.equal(true)
      expect(toolbar.querySelectorAll('.sapMBtn')).to.have.length(2)
      expect(toolbar.querySelector('.sapMTBSpacerFlex')).to.not.equal(null)
    })
  })

  it('keeps flexible and fixed ToolbarSpacer sizing in cozy and compact densities', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(900, 300)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbarspacer--flexible&viewMode=story`)
    cy.get('.sapMTBSpacer.sapMTBSpacerFlex', { timeout: 60000 }).should('be.visible').then(($spacers) => {
      const spacer = $spacers[0]
      const view = spacer.ownerDocument.defaultView!
      expect(Number.parseFloat(view.getComputedStyle(spacer).width)).to.be.greaterThan(0)

      spacer.ownerDocument.documentElement.classList.add('sapUiSizeCompact')
      spacer.ownerDocument.body.classList.add('sapUiSizeCompact')
      expect(Number.parseFloat(view.getComputedStyle(spacer).width)).to.be.greaterThan(0)
    })

    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbarspacer--fixed-width&viewMode=story`)
    cy.get('.sapMTBSpacer', { timeout: 60000 }).should('be.visible').then(($spacers) => {
      const spacer = $spacers[0]
      const view = spacer.ownerDocument.defaultView!
      expect(spacer.classList.contains('sapMTBSpacerFlex')).to.equal(false)
      expect(spacer.getBoundingClientRect().width).to.equal(64)

      spacer.ownerDocument.documentElement.classList.add('sapUiSizeCompact')
      spacer.ownerDocument.body.classList.add('sapUiSizeCompact')
      expect(spacer.getBoundingClientRect().width).to.equal(64)
      expect(view.getComputedStyle(spacer).width).to.equal('64px')
    })
  })

  it('matches the SAP ToolbarSeparator dimensions in cozy and compact densities', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(900, 300)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbarseparator--overflow-toolbar&viewMode=story`)
    cy.get('.sapMTBSeparator.sapMTBSeparatorOverflowToolbar', { timeout: 60000 }).should('be.visible').then(($separators) => {
      const separator = $separators[0]
      const document = separator.ownerDocument
      const getStyle = () => document.defaultView!.getComputedStyle(separator)
      const style = getStyle()
      expect(style.height).to.equal('1px')
      expect(style.marginTop).to.equal('6px')
      expect(style.marginRight).to.equal('3px')

      document.documentElement.classList.add('sapUiSizeCompact')
      document.body.classList.add('sapUiSizeCompact')
      expect(getStyle().height).to.equal('1px')
      expect(getStyle().marginTop).to.equal('6px')
      expect(getStyle().marginRight).to.equal('3px')
    })
  })

  it('renders inherited string tooltips on toolbar controls in the browser', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(900, 300)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbarspacer--with-tooltip&viewMode=story`)
    cy.get('.sapMTBSpacer').should('have.attr', 'title', 'Toolbar spacing')

    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-toolbarseparator--with-tooltip&viewMode=story`)
    cy.get('.sapMTBSeparator').should('have.attr', 'title', 'Toolbar section boundary')
  })
})
