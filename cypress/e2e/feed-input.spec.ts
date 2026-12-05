describe('sap.m.FeedInput', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  it('renders the SAP composition and disabled submit state', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-feedinput--default&viewMode=story`)
    cy.get('.sapMFeedInBase', { timeout: 60000 }).should('have.attr', 'role', 'group').and('have.attr', 'aria-label', 'Your Input')
    cy.get('.sapMFeedInFigure').should('exist')
    cy.get('.sapMFeedInContainer .sapMTextAreaInner').should('have.attr', 'placeholder', 'Post something here')
    cy.get('#storybook-root .sapMFeedInContainer > .sapMBtn').should('be.disabled')
  })

  it('enables, posts and clears the entered value', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-feedinput--default&viewMode=story`)
    cy.get('.sapMFeedInContainer .sapMTextAreaInner', { timeout: 60000 }).type('A new feed entry')
    cy.get('.sapMFeedInContainer > .sapMBtn').should('be.enabled').click()
    cy.get('.sapMFeedInContainer .sapMTextAreaInner').should('have.value', '')
    cy.get('.sapMFeedInContainer > .sapMBtn').should('be.disabled')
  })

  it('hides the avatar at the SAP narrow-screen breakpoint and with showIcon=false', () => {
    cy.viewport(375, 700)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-feedinput--default&viewMode=story`)
    cy.get('.sapMFeedInFigure', { timeout: 60000 }).should('not.be.visible')

    cy.viewport(900, 700)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-feedinput--no-icon&viewMode=story`)
    cy.get('.sapMFeedInNoIcon').should('exist')
    cy.get('.sapMFeedInFigure').should('not.exist')
  })
})
