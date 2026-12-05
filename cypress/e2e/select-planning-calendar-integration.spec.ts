function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.Select PlanningCalendar integration', () => {
  it('changes the calendar view by keyboard and retains focus on the Select', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-planningcalendar--default&viewMode=story`)
    cy.get('.sapMPlanCal', { timeout: 60000 }).should('be.visible')

    const viewSelect = '.sapMPlanCal .sapMSlt'
    cy.get(viewSelect).should('have.attr', 'aria-expanded', 'false')
    cy.get('.sapMPlanCalIntervalHeader').should('have.length', 12)

    cy.get(viewSelect).focus().type('{enter}')
    cy.get(viewSelect)
      .should('have.attr', 'aria-expanded', 'true')
      .should(($select) => {
        expect($select[0].ownerDocument.activeElement).to.equal($select[0])
      })

    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get(viewSelect)
      .should('have.attr', 'aria-expanded', 'false')
      .find('.sapMSltLabel')
      .should('have.text', 'Week')
      .should(($label) => {
        expect($label[0].ownerDocument.activeElement).to.equal($label[0].parentElement)
      })
    cy.get('.sapMPlanCalIntervalHeader').should('have.length', 7)
  })
})
