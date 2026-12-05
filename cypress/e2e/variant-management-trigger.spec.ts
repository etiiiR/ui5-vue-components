describe('sap.m.VariantManagement trigger', () => {
  it('opens from the view title and supports the SAP F4 keyboard shortcut', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)

    cy.get('.sapMVarMngmt', { timeout: 20000 }).as('variantManagement')
    cy.get('@variantManagement').find('.sapMVarMngmtTitle').invoke('prop', 'tagName').should('not.eq', 'BUTTON')
    cy.get('@variantManagement').find('.sapMVarMngmtTitle').click()
    cy.get('.sapMVarMngmtPopover').should('be.visible')
    cy.get('.sapMVarMngmtPopover [role="option"]').should('have.length', 2)
    cy.contains('.sapMVarMngmtItem', 'Standard').click()
    cy.get('@variantManagement').find('.sapMVarMngmtTitle').should('contain.text', 'Standard')

    cy.get('@variantManagement').find('.sapMBtn').focus().trigger('keyup', { key: 'F4', keyCode: 115, which: 115, bubbles: true })
    cy.get('.sapMVarMngmtPopover').should('be.visible')
  })

  it('returns keyboard focus to the trigger after Escape closes the view list', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)

    cy.get('.sapMVarMngmt', { timeout: 60000 }).should('be.visible')
    cy.get('.sapMVarMngmt .sapMBtn').focus().trigger('keyup', { key: 'F4', keyCode: 115, which: 115, bubbles: true })
    cy.get('.sapMVarMngmtPopover').should('be.visible')
    cy.get('.sapMVarMngmtPopover').trigger('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    cy.get('.sapMVarMngmtPopover').should('not.exist')
    cy.get('.sapMVarMngmt .sapMBtn').should('have.focus')
  })

  it('matches the SAP Horizon Manage Views table geometry in Cozy', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 800)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)

    cy.get('.sapMVarMngmt', { timeout: 20000 }).find('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Manage').click()
    cy.get('.sapMVarMngmtManageDialog.sapMDialogOpen').should('be.visible').then(($dialog) => {
      const dialog = $dialog[0]!
      const subHeader = dialog.querySelector('.sapMDialogSubHeader')!
      const search = subHeader.querySelector('.sapMSF')!
      const header = dialog.querySelector('.sapMVarMngmtManageList .sapMTableTH')!
      const favoriteColumn = dialog.querySelector('.sapMVarMngmtManageFavoriteColumn')!
      const nameColumn = dialog.querySelector('.sapMVarMngmtManageNameColumn')!
      const centeredHeaders = [...dialog.querySelectorAll('.sapMVarMngmtManageDefaultHeader, .sapMVarMngmtManageExecuteHeader')]
      const defaultLabel = dialog.querySelector('.sapMVarMngmtManageDefaultHeader .sapMColumnHeaderContent')!

      expect(dialog.getBoundingClientRect().height).to.be.closeTo(375, 1)
      expect(search.getBoundingClientRect().top).to.be.closeTo(subHeader.getBoundingClientRect().top, 0.01)
      expect(header.getBoundingClientRect().height).to.be.closeTo(47, 1)
      expect(favoriteColumn.getBoundingClientRect().width).to.be.closeTo(56, 1)
      expect(nameColumn.getBoundingClientRect().width).to.be.closeTo(256, 1)
      expect(dialog.querySelector('.sapMVarMngmtManageExecuteHeader')?.getBoundingClientRect().height).to.be.closeTo(47, 1)
      expect(defaultLabel.getBoundingClientRect().height).to.be.lessThan(20)
      centeredHeaders.forEach((cell) => {
        const content = cell.querySelector('.sapMColumnHeaderContent')!
        const cellRect = cell.getBoundingClientRect()
        const contentRect = content.getBoundingClientRect()
        expect(Math.abs((cellRect.left + cellRect.right) / 2 - (contentRect.left + contentRect.right) / 2)).to.be.lessThan(1)
      })
    })
  })

  it('keeps Manage Views default radios fully inside their controls in RTL', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)
    cy.get('html').then(($html) => {
      $html[0]!.dir = 'rtl'
      $html[0]!.classList.add('sapUiRtl')
    })

    cy.get('.sapMVarMngmt', { timeout: 60000 }).find('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Manage').click()
    cy.get('.sapMVarMngmtManageDialog.sapMDialogOpen .sapMRb').each(($radio) => {
      const radio = $radio[0]!
      const root = radio.getBoundingClientRect()
      const circle = radio.querySelector('.sapMRbBOut')!.getBoundingClientRect()

      expect(circle.left).to.be.at.least(root.left)
      expect(circle.right).to.be.at.most(root.right)
    })
  })

  it('rolls back Manage Views edits when Cancel is pressed', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)

    cy.get('.sapMVarMngmt', { timeout: 60000 }).should('be.visible')
    cy.get('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Manage').click()
    cy.get('.sapMVarMngmtManageDialog.sapMDialogOpen').should('be.visible')
    cy.get('.sapMVarMngmtManageList tbody tr').eq(1).find('.sapMVarMngmtManageNameCell input').clear().type('Renamed before cancel')
    cy.get('.sapMVarMngmtManageList tbody tr').eq(1).find('.sapUiIconPointer').click()
    cy.get('.sapMVarMngmtManageDialog.sapMDialogOpen .sapMDialogFooter button').contains('Cancel').click()
    cy.get('.sapMVarMngmtManageDialog.sapMDialogOpen').should('not.exist')

    cy.get('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Manage').click()
    cy.get('.sapMVarMngmtManageList tbody tr').eq(1).find('.sapMVarMngmtManageNameCell input').should('have.value', 'My View')
    cy.get('.sapMVarMngmtManageList tbody tr').eq(1).find('.sapUiIconPointer').should('have.attr', 'aria-label', 'Favorite icon checked')
  })

  it('opens Save As with the selected view focused and closes on Cancel', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 800)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)

    cy.get('.sapMVarMngmt', { timeout: 60000 }).should('be.visible')
    cy.get('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Save As').click()
    cy.get('.sapMVarMngmtSaveDialog.sapMDialogOpen .sapMInputBaseInner').should('have.focus')
    cy.get('.sapMVarMngmtSaveDialog.sapMDialogOpen').should('be.visible').within(($dialog) => {
      const dialog = $dialog[0]!
      const input = dialog.querySelector<HTMLInputElement>('.sapMInputBaseInner')!
      expect(input.value).to.equal('My View')
      expect(input.selectionStart).to.equal(0)
      expect(input.selectionEnd).to.equal(input.value.length)
      expect(getComputedStyle(dialog).boxSizing).to.equal('content-box')
      expect(dialog.getBoundingClientRect().width).to.be.closeTo(442, 1)
      expect(dialog.getBoundingClientRect().height).to.be.closeTo(315, 0.5)
    })
    cy.get('.sapMVarMngmtSaveDialog.sapMDialogOpen .sapMDialogFooter button').contains('Cancel').click()
    cy.get('.sapMVarMngmtSaveDialog.sapMDialogOpen').should('not.exist')
  })

  it('mirrors the Save As dialog and form columns in RTL', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.viewport(1280, 800)
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-variantmanagement--basic&viewMode=story`)
    cy.get('html').then(($html) => {
      $html[0]!.dir = 'rtl'
      $html[0]!.classList.add('sapUiRtl')
    })

    cy.get('.sapMVarMngmt', { timeout: 60000 }).should('be.visible')
    cy.get('.sapMVarMngmtTitle').click()
    cy.contains('.sapMVarMngmtFooter button', 'Save As').click()
    cy.get('.sapMVarMngmtSaveDialog.sapMDialogOpen').should('be.visible').then(($dialog) => {
      const dialog = $dialog[0]!
      expect(dialog.style.left).to.equal('auto')
      expect(dialog.style.right).to.match(/^\d+px$/)
      dialog.querySelectorAll<HTMLElement>('.sapMVarMngmtSaveAsGrid > div').forEach((column) => {
        expect(getComputedStyle(column).float).to.equal('right')
        const checkbox = column.querySelector<HTMLElement>('.sapMCb')!
        expect(checkbox.getBoundingClientRect().left).to.be.greaterThan(column.getBoundingClientRect().left + column.getBoundingClientRect().width / 2)
      })
    })
  })
})
