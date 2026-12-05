describe('sap.m.ListBase swipe actions', () => {
  it('opens the configured action slot after a touch swipe and closes it with swipeOut', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(800, 600)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listbase--swipe-actions&viewMode=story`)
    cy.get('#listbase-swipe-actions .sapMLIB', { timeout: 20000 }).should('be.visible').then(($item) => {
      const item = $item[0]!
      const rect = item.getBoundingClientRect()
      const PointerEventCtor = item.ownerDocument.defaultView!.PointerEvent
      item.dispatchEvent(new PointerEventCtor('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: rect.right - 20, clientY: rect.top + 20, bubbles: true, cancelable: true }))
      item.dispatchEvent(new PointerEventCtor('pointerup', { pointerId: 1, pointerType: 'touch', clientX: rect.left + 20, clientY: rect.top + 20, bubbles: true, cancelable: true }))
    })
    cy.get('#listbase-swipe-actions-swp').should('be.visible').and('contain.text', 'Archive Notebook')
    cy.get('#listbase-swipe-out').click()
    cy.get('#listbase-swipe-actions-swp').should('not.exist')
  })

  it('swipes a slotted ListItemBase control and closes it with swipeOut', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(800, 600)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-listbase--swipe-slotted-actions&viewMode=story`)
    cy.get('#listbase-slotted-swipe-row', { timeout: 20000 }).should('be.visible').then(($item) => {
      const item = $item[0]!
      const rect = item.getBoundingClientRect()
      const PointerEventCtor = item.ownerDocument.defaultView!.PointerEvent
      item.dispatchEvent(new PointerEventCtor('pointerdown', { pointerId: 2, pointerType: 'touch', clientX: rect.right - 20, clientY: rect.top + 20, bubbles: true, cancelable: true }))
      item.dispatchEvent(new PointerEventCtor('pointerup', { pointerId: 2, pointerType: 'touch', clientX: rect.left + 20, clientY: rect.top + 20, bubbles: true, cancelable: true }))
    })
    cy.get('#listbase-slotted-swipe-actions-swp').should('be.visible').and('contain.text', 'Archive Notebook')
    cy.get('#listbase-slotted-swipe-out').click()
    cy.get('#listbase-slotted-swipe-actions-swp').should('not.exist')
  })
})
