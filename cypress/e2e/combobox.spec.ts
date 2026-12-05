function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.ComboBox', () => {
  it('filters suggestions and selects an item with the keyboard while retaining input focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-combobox--default&viewMode=story`)
    cy.get('.sapMComboBox input[role="combobox"]', { timeout: 60000 }).should('be.visible').as('input')
    cy.get('@input').clear().type('Notebook')
    cy.get('.sapMComboBoxBasePicker [role="option"]').should('have.length', 2)
    cy.get('@input').should('have.attr', 'aria-activedescendant')
    cy.get('.sapMComboBoxBasePicker [role="option"].sapMLIBFocused').should('exist')
    cy.get('@input').type('{enter}')
    cy.get('@input').should('have.value', 'Notebook Basic 15').and('have.attr', 'aria-expanded', 'false')
    cy.get('@input').then($input => cy.document().its('activeElement').should('equal', $input[0]))
  })

  it('closes an open picker on Escape without losing the typed value or input focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-combobox--default&viewMode=story`)
    cy.get('.sapMComboBox input[role="combobox"]', { timeout: 60000 }).should('be.visible').as('input')
    cy.get('@input').clear().type('Notebook')
    cy.get('.sapMComboBoxBasePicker').should('be.visible')
    cy.get('@input').type('{esc}')
    cy.get('.sapMComboBoxBasePicker').should('not.exist')
    cy.get('@input').should('have.value', 'Notebook')
    cy.get('@input').then($input => cy.document().its('activeElement').should('equal', $input[0]))
  })

  it('selects the current input text when F4 opens the picker', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-combobox--default&viewMode=story`)
    cy.get('.sapMComboBox input[role="combobox"]', { timeout: 60000 }).should('be.visible').as('input')
    cy.get('@input').clear().type('Notebook')
    cy.get('@input').trigger('keydown', { key: 'Escape' })
    cy.get('.sapMComboBoxBasePicker').should('not.exist')
    cy.get('@input').trigger('keydown', { key: 'F4' })
    cy.get('@input').should('have.attr', 'aria-expanded', 'true').then(($input) => {
      const input = $input[0] as HTMLInputElement
      expect(input.selectionStart).to.equal(0)
      expect(input.selectionEnd).to.equal(input.value.length)
    })
    cy.get('@input').then($input => cy.document().its('activeElement').should('equal', $input[0]))
  })

  it('omits disabled items from the rendered picker list', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-combobox--disabled-options&viewMode=story`)
    cy.get('.sapMComboBoxBasePicker [role="option"]', { timeout: 60000 }).should('have.length', 4)
    cy.get('.sapMComboBoxBasePicker [role="option"]').should('not.contain.text', 'Discontinued Notebook')
  })

  it('opens by F4 and commits a clicked item through the Basic table row model', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')
    cy.get('.sapMComboBox input[role="combobox"]').filter(':visible').first().as('supplier')
    cy.get('@supplier').trigger('keydown', { key: 'F4' })
    cy.get('.sapMComboBoxBasePicker [role="listbox"]').should('be.visible')
    cy.get('.sapMComboBoxBasePicker [role="option"]').last().click()
    cy.get('@supplier').should('not.have.value', '')
  })

  it('uses the full-screen phone dialog to filter and select without editing the field first', () => {
    cy.viewport(390, 844)
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-combobox--default&viewMode=story`)
    cy.get('#supplier-combo-box input[role="combobox"]', { timeout: 60000 }).should('be.visible').as('input')
    cy.get('@input').trigger('keydown', { key: 'F4' }).should('have.attr', 'aria-haspopup', 'dialog')
    cy.get('#supplier-combo-box-popup.sapMDialog[aria-modal="true"]').should('be.visible')
    cy.get('#supplier-combo-box-popup-input').clear().type('Notebook')
    cy.get('#supplier-combo-box-popup [role="option"]').should('have.length', 2)
    cy.get('@input').should('have.value', 'Very Best Screens')
    cy.get('#supplier-combo-box-popup [role="option"]').first().click()
    cy.get('@input').should('have.value', 'Notebook Basic 15').and('have.attr', 'aria-expanded', 'false')
    cy.get('#supplier-combo-box-popup.sapMDialog').should('not.exist')
    cy.get('@input').then($input => cy.document().its('activeElement').should('equal', $input[0]))
  })
})
