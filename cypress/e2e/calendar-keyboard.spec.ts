function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.ui.unified.Calendar browser keyboard behavior', () => {
  it('selects a pointer-activated adjacent-month date while preserving the displayed month and focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-unified-calendar--standard&viewMode=story`)
    cy.get('.ui5-vue-calendar', { timeout: 60000 }).should('be.visible')

    const focusedAprilDate = '.ui5-vue-calendar [data-date="2026-04-15"]'
    const adjacentMarchDate = '.ui5-vue-calendar [data-date="2026-03-30"]'
    cy.get(focusedAprilDate).focus()
    cy.get(adjacentMarchDate).click()

    cy.get('.ui5-vue-calendar .sapUiCalHeadB1').should('contain.text', 'April')
    cy.get(adjacentMarchDate).should('have.class', 'sapUiCalItemSel')
    cy.get(focusedAprilDate).should('have.attr', 'tabindex', '0').should(($day) => {
      expect($day[0].ownerDocument.activeElement).to.equal($day[0])
    })
  })

  it('moves roving focus by day and opens/cancels the month picker without losing focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-unified-calendar--standard&viewMode=story`)
    cy.get('.ui5-vue-calendar', { timeout: 60000 }).should('be.visible')

    const april15 = '.ui5-vue-calendar [data-date="2026-04-15"]'
    const april16 = '.ui5-vue-calendar [data-date="2026-04-16"]'
    cy.get(april15).focus().should(($day) => {
      expect($day[0].ownerDocument.activeElement).to.equal($day[0])
    })
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.get(april16).should('have.attr', 'tabindex', '0').should(($day) => {
      expect($day[0].ownerDocument.activeElement).to.equal($day[0])
    })

    cy.get(april16).trigger('keydown', { key: 'F4', code: 'F4', keyCode: 115, which: 115 })
    cy.get('.ui5-vue-calendar .sapUiCalMonthPicker').should('exist')
    cy.get('.ui5-vue-calendar .sapUiCalMonthPicker [tabindex="0"]').should('exist')

    cy.get('.ui5-vue-calendar').trigger('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27 })
    cy.get('.ui5-vue-calendar .sapUiCalMonthPicker').should('not.exist')
    cy.get(april16).should('have.attr', 'tabindex', '0').should(($day) => {
      expect($day[0].ownerDocument.activeElement).to.equal($day[0])
    })
  })

  it('keeps focus on the current date when the next date is disabled', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-unified-calendar--disabled-dates&viewMode=story`)
    cy.get('.ui5-vue-calendar', { timeout: 60000 }).should('be.visible')

    const april17 = '.ui5-vue-calendar [data-date="2026-04-17"]'
    cy.get('.ui5-vue-calendar [data-date="2026-04-18"]')
      .should('have.attr', 'aria-disabled', 'true')
      .and('have.attr', 'tabindex', '-1')
    cy.get(april17).focus()
    cy.press(Cypress.Keyboard.Keys.RIGHT)
    cy.get(april17).should('have.attr', 'tabindex', '0').should(($day) => {
      expect($day[0].ownerDocument.activeElement).to.equal($day[0])
    })
  })

  it('leaves disabled Alt and Meta navigation shortcuts unhandled', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-unified-calendar--standard&viewMode=story`)
    cy.get('.ui5-vue-calendar', { timeout: 60000 }).should('be.visible')

    const dispatchKey = (selector: string, key: string, modifiers: { altKey?: boolean, metaKey?: boolean }) => {
      cy.get(selector).then(($target) => {
        const target = $target[0]
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
        target.dispatchEvent(event)
        expect(target.ownerDocument.activeElement).to.equal(target)
        cy.wrap(target).should('have.attr', 'tabindex', '0')
      })
    }
    const april15 = '.ui5-vue-calendar [data-date="2026-04-15"]'
    cy.get(april15).focus()
    dispatchKey(april15, 'ArrowRight', { altKey: true })
    dispatchKey(april15, 'Home', { altKey: true })
    dispatchKey(april15, 'End', { altKey: true })

    cy.get('.ui5-vue-calendar .sapUiCalHeadB1').click()
    const april = '.ui5-vue-calendar .sapUiCalMonthPicker [data-picker-value="3"]'
    cy.get(april).should('have.attr', 'tabindex', '0')
    dispatchKey(april, 'ArrowRight', { altKey: true })
    dispatchKey(april, 'ArrowRight', { metaKey: true })
    dispatchKey(april, 'Home', { altKey: true })
    dispatchKey(april, 'End', { metaKey: true })
  })
})
