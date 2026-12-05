function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

function visitStory(storyId: string) {
  cy.visit(`${storybookUrl()}/iframe.html?id=${storyId}&viewMode=story`)
  cy.get('.sapMComboBoxTextField', { timeout: 60000 }).should('be.visible')
}

describe('sap.m.ComboBoxTextField', () => {
  it('renders the SAP combobox input semantics and arrow button in Edge', () => {
    visitStory('sap-m-comboboxtextfield--default')

    cy.get('.sapMComboBoxTextField input').should(($input) => {
      expect($input.attr('role'), $input[0].outerHTML).to.equal('combobox')
    })
    cy.get('.sapMComboBoxTextField input').should('have.attr', 'aria-haspopup', 'dialog')
    cy.get('.sapMComboBoxTextField input').should('have.attr', 'aria-autocomplete', 'both')
    cy.get('.sapMComboBoxTextField input').should('have.attr', 'aria-expanded', 'false')
    cy.get('.sapMComboBoxTextField input').should('have.attr', 'autocomplete', 'off')
    cy.get('.sapMComboBoxTextField .sapMInputBaseIconContainer .sapMInputBaseIcon')
      .should('be.visible')
      .and('have.attr', 'aria-label', 'Select options')
      .and('not.have.attr', 'tabindex')
  })

  it('moves the caret to the end when Enter is pressed and can hide the arrow', () => {
    visitStory('sap-m-comboboxtextfield--default')

    cy.get('.sapMComboBoxTextField input')
      .focus()
      .type('{home}')
      .then(($input) => {
        expect(($input[0] as HTMLInputElement).selectionStart).to.equal(0)
      })
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get('.sapMComboBoxTextField input').should(($input) => {
      expect(($input[0] as HTMLInputElement).selectionStart).to.equal(($input[0] as HTMLInputElement).value.length)
    })

    visitStory('sap-m-comboboxtextfield--without-button')
    cy.get('.sapMComboBoxTextField .sapMInputBaseIconContainer').should('not.exist')
  })

  it('keeps associated label text on the arrow icon', () => {
    visitStory('sap-m-comboboxtextfield--labeled')
    cy.get('.sapMComboBoxTextField .sapMInputBaseIcon')
      .should('have.attr', 'aria-labelledby', 'combo-box-text-field-label')
  })
})
