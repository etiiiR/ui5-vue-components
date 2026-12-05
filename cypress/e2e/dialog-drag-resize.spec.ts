describe('sap.m.Dialog drag and resize', () => {
  it('matches the SAP 1 rem keyboard step and supports pointer move and resize', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--standard&viewMode=story&args=draggable:true;resizable:true`)

    const dialog = '#dialog-demo'
    cy.get(dialog).should('have.class', 'sapMDialogDraggable').and('have.class', 'sapMDialogResizable')
    cy.get(`${dialog} .sapMDialogDragAndResizeHandler`).focus({ force: true }).then(($handle) => {
      const before = $handle[0]!.closest<HTMLElement>('.sapMDialog')!.getBoundingClientRect()
      cy.wrap($handle).trigger('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true, force: true })
      cy.get(dialog).should(($el) => {
        expect(Number.parseFloat($el.css('left'))).to.equal(before.left + 16)
      })

      const moved = $handle[0]!.closest<HTMLElement>('.sapMDialog')!.getBoundingClientRect()
      cy.wrap($handle).trigger('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true, force: true })
      cy.get(dialog).should(($el) => {
        expect($el[0]!.getBoundingClientRect().height).to.equal(moved.height + 16)
      })
    })

    cy.get(`${dialog} .sapMDialogHeader`).then(($header) => {
      const rect = $header[0]!.getBoundingClientRect()
      const before = Cypress.$(dialog)[0]!.getBoundingClientRect()
      cy.wrap($header).trigger('pointerdown', { pointerId: 1, button: 0, clientX: rect.x + 20, clientY: rect.y + 12, bubbles: true, cancelable: true, force: true })
      cy.window().trigger('pointermove', { pointerId: 1, clientX: rect.x + 40, clientY: rect.y + 32, bubbles: true, cancelable: true })
      cy.window().trigger('pointerup', { pointerId: 1, clientX: rect.x + 40, clientY: rect.y + 32, bubbles: true, cancelable: true })
      cy.get(dialog).should(($el) => {
        expect(Number.parseFloat($el.css('left'))).to.be.closeTo(before.left + 20, 1)
        expect(Number.parseFloat($el.css('top'))).to.be.closeTo(before.top + 20, 1)
      })
    })

    cy.get(`${dialog} .sapMDialogResizeHandle`).then(($handle) => {
      const rect = $handle[0]!.getBoundingClientRect()
      const before = Cypress.$(dialog)[0]!.getBoundingClientRect()
      cy.wrap($handle).trigger('pointerdown', { pointerId: 2, button: 0, clientX: rect.x + 4, clientY: rect.y + 4, bubbles: true, cancelable: true })
      cy.window().trigger('pointermove', { pointerId: 2, clientX: rect.x + 24, clientY: rect.y + 24, bubbles: true, cancelable: true })
      cy.window().trigger('pointerup', { pointerId: 2, clientX: rect.x + 24, clientY: rect.y + 24, bubbles: true, cancelable: true })
      cy.get(dialog).should(($el) => {
        expect($el[0]!.getBoundingClientRect().width).to.be.closeTo(before.width + 20, 1)
        expect($el[0]!.getBoundingClientRect().height).to.be.closeTo(before.height + 20, 1)
      })
    })
  })

  it('resizes from the RTL inline-end edge while keeping the opposite edge fixed', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-dialog--standard&viewMode=story&args=draggable:true;resizable:true`)

    const dialog = '#dialog-demo'
    cy.document().then((document) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.add('sapUiRtl')
      document.body.dir = 'rtl'
      document.body.classList.add('sapUiRtl')
    })

    cy.get(`${dialog} .sapMDialogResizeHandle`).then(($handle) => {
      const handleRect = $handle[0]!.getBoundingClientRect()
      const before = Cypress.$(dialog)[0]!.getBoundingClientRect()
      const startX = handleRect.x + handleRect.width / 2
      const startY = handleRect.y + handleRect.height / 2
      const movedX = startX + 20
      cy.wrap($handle).trigger('pointerdown', { pointerId: 3, button: 0, clientX: startX, clientY: startY, bubbles: true, cancelable: true })
      cy.window().trigger('pointermove', { pointerId: 3, clientX: movedX, clientY: startY, bubbles: true, cancelable: true })
      cy.get(dialog).should(($el) => {
        const after = $el[0]!.getBoundingClientRect()
        expect(after.left).to.be.closeTo(before.right - (before.width + startX - movedX), 1)
        expect(after.right).to.be.closeTo(before.right, 1)
        expect(after.width).to.be.closeTo(before.width + startX - movedX, 1)
      })
      cy.window().trigger('pointerup', { pointerId: 3, clientX: movedX, clientY: startY, bubbles: true, cancelable: true })
    })
  })
})
