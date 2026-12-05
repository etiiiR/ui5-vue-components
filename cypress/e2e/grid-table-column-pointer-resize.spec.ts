describe('sap.ui.table pointer column resizing', () => {
  it('shows the SAP resize guide during drag and commits the width on release', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const productIdHeader = () => cy.get('th.sapUiTableHeaderDataCell:visible')
      .filter((_, element) => element.textContent?.includes('Product Id'))
      .first()
    let initialWidth = 0

    productIdHeader().then(($header) => {
      const header = $header[0]
      const resizer = header.querySelector<HTMLElement>('.ui5-grid-table-column-resizer')!
      initialWidth = header.getBoundingClientRect().width
      const startX = header.getBoundingClientRect().right
      const PointerEventCtor = header.ownerDocument.defaultView!.PointerEvent
      Object.defineProperty(resizer, 'setPointerCapture', { configurable: true, value: () => {} })
      const dispatch = (type: string, clientX: number) => resizer.dispatchEvent(new PointerEventCtor(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX,
        pointerId: 17,
        pointerType: 'mouse',
      }))

      dispatch('pointerdown', startX)
      dispatch('pointermove', startX + 24)
      expect(header.getBoundingClientRect().width).to.be.closeTo(initialWidth, 0.5)
    })

    cy.get('.sapUiTableColRszActive')
      .should('be.visible')
      .and('have.css', 'position', 'absolute')
      .and('have.css', 'cursor', 'col-resize')
    cy.get('.sapUiTableResizing').should('exist')

    productIdHeader().then(($header) => {
      const resizer = $header[0].querySelector<HTMLElement>('.ui5-grid-table-column-resizer')!
      const rect = $header[0].getBoundingClientRect()
      const PointerEventCtor = $header[0].ownerDocument.defaultView!.PointerEvent
      resizer.dispatchEvent(new PointerEventCtor('pointerup', {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: rect.right + 24,
        pointerId: 17,
        pointerType: 'mouse',
      }))
    })

    productIdHeader().should(($header) => {
      expect($header[0].getBoundingClientRect().width).to.be.closeTo(initialWidth + 24, 1)
    })
    cy.get('.sapUiTableColRszActive').should('not.exist')
    cy.get('.sapUiTableResizing').should('not.exist')
  })
})
