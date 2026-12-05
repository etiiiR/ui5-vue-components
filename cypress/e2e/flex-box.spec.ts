describe('sap.m.FlexBox', () => {
  it('renders the column Storybook state with flex layout classes and children', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/?path=/story/sap-m-flexbox--column`)
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap).find('.sapMFlexBox.sapMVBox', { timeout: 60000 }).should('have.css', 'display', 'flex').and('have.css', 'flex-direction', 'column')
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').then(cy.wrap).find('.sapMFlexItem', { timeout: 60000 }).should('have.length', 3)
  })
})
