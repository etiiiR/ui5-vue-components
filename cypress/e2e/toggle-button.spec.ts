function storybookUrl() {
  return String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
}

describe('sap.m.ToggleButton interaction parity', () => {
  beforeEach(() => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-togglebutton--default&viewMode=story`)
    cy.get('.sapMToggleButton', { timeout: 30000 }).should('be.visible')
  })

  it('toggles aria-pressed and SAP pressed styling on pointer activation', () => {
    cy.get('.sapMToggleButton').as('toggle')
    cy.get('@toggle').should('have.attr', 'aria-pressed', 'false')
    cy.get('@toggle').find('.sapMBtnInner').should('not.have.class', 'sapMToggleBtnPressed')
    cy.get('@toggle').click()
    cy.get('@toggle').should('have.attr', 'aria-pressed', 'true')
    cy.get('@toggle').find('.sapMBtnInner').should('have.class', 'sapMToggleBtnPressed')
    cy.get('@toggle').click()
    cy.get('@toggle').should('have.attr', 'aria-pressed', 'false')
  })

  it('toggles from Enter and Space and ignores disabled activation', () => {
    cy.get('.sapMToggleButton').focus().type('{enter}')
    cy.get('.sapMToggleButton').should('have.attr', 'aria-pressed', 'true')
    cy.get('.sapMToggleButton').focus().type(' ')
    cy.get('.sapMToggleButton').should('have.attr', 'aria-pressed', 'false')

    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-togglebutton--disabled&viewMode=story`)
    cy.get('.sapMToggleButton').should('be.disabled').and('have.attr', 'aria-pressed', 'false')
  })

  it('uses SAP selected colors from the active Horizon theme when pressed', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-togglebutton--pressed&viewMode=story`)
    cy.get('.sapMBtnInner.sapMToggleBtnPressed').should(($inner) => {
      const style = getComputedStyle($inner[0])
      const ownerDocument = $inner[0].ownerDocument
      const expectedColor = (property: string, cssProperty: 'backgroundColor' | 'borderTopColor' | 'color') => {
        const probe = ownerDocument.createElement('span')
        probe.style[cssProperty] = `var(${property})`
        ownerDocument.body.append(probe)
        const color = getComputedStyle(probe)[cssProperty]
        probe.remove()
        return color
      }
      expect(style.backgroundColor).to.equal(expectedColor('--sapButton_Selected_Background', 'backgroundColor'))
      expect(style.borderTopColor).to.equal(expectedColor('--sapButton_Selected_BorderColor', 'borderTopColor'))
      expect(style.color).to.equal(expectedColor('--sapButton_Selected_TextColor', 'color'))
    })
  })
})
