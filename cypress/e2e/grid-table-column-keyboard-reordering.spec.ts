describe('sap.ui.table column reordering', () => {
  it('moves columns with Ctrl+ArrowLeft and Ctrl+ArrowRight', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const header = (label: string) => cy.get('th.sapUiTableHeaderDataCell:visible')
      .filter((_, element) => {
        return element.textContent?.includes(label)
      })
      .first()
    const assertPosition = (productIdFirst: boolean) => cy.get('th.sapUiTableHeaderDataCell:visible').should(($headers) => {
      const idHeader = [...$headers].find(element => element.textContent?.includes('Product Id'))
      const nameHeader = [...$headers].find(element => element.textContent?.includes('Product Name'))
      expect(idHeader != null, 'Product Id header exists').to.equal(true)
      expect(nameHeader != null, 'Product Name header exists').to.equal(true)
      const idLeft = idHeader!.getBoundingClientRect().left
      const nameLeft = nameHeader!.getBoundingClientRect().left
      if (productIdFirst)
        expect(idLeft).to.be.lessThan(nameLeft)
      else
        expect(idLeft).to.be.greaterThan(nameLeft)
    })

    assertPosition(false)
    header('Product Id').should('have.attr', 'draggable', 'true').then(($header) => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowLeft', ctrlKey: true, bubbles: true, cancelable: true })
      $header[0].dispatchEvent(event)
      expect(event.defaultPrevented, 'Ctrl+ArrowLeft is handled by the table').to.equal(true)
    })
    assertPosition(true)

    header('Product Id').then(($header) => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight', ctrlKey: true, bubbles: true, cancelable: true })
      $header[0].dispatchEvent(event)
      expect(event.defaultPrevented, 'Ctrl+ArrowRight is handled by the table').to.equal(true)
    })
    assertPosition(false)
    header('Details').should('have.attr', 'data-ui5-column-index', '7')
  })

  it('does not move a column into the middle of a multi-column header span', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--multi-header&viewMode=story`)

    cy.get('thead tr:last-child th.sapUiTableHeaderDataCell[data-ui5-column-index="2"]').then(($header) => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowLeft', ctrlKey: true, bubbles: true, cancelable: true })
      $header[0].dispatchEvent(event)
      expect(event.defaultPrevented, 'Ctrl+ArrowLeft is handled by the table').to.equal(true)
    })
    cy.get('thead tr:first-child th.sapUiTableHeaderDataCell').should('have.attr', 'colspan', '2')
    cy.get('thead tr:last-child th.sapUiTableHeaderDataCell').should(($headers) => {
      expect([...$headers].map(header => header.textContent?.trim())).to.deep.equal(['Product', 'Supplier', ''])
    })
  })

  it('moves columns through the native drag-and-drop header path', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const header = (label: string) => cy.get('th.sapUiTableHeaderDataCell:visible')
      .filter((_, element) => element.textContent?.includes(label))
      .first()
    const assertProductIdFirst = (productIdFirst: boolean) => cy.get('th.sapUiTableHeaderDataCell:visible').should(($headers) => {
      const productId = [...$headers].find(element => element.textContent?.includes('Product Id'))
      const productName = [...$headers].find(element => element.textContent?.includes('Product Name'))
      expect(productId, 'Product Id header exists').not.to.equal(undefined)
      expect(productName, 'Product Name header exists').not.to.equal(undefined)
      if (productIdFirst)
        expect(productId!.getBoundingClientRect().left).to.be.lessThan(productName!.getBoundingClientRect().left)
      else
        expect(productId!.getBoundingClientRect().left).to.be.greaterThan(productName!.getBoundingClientRect().left)
    })

    assertProductIdFirst(false)
    header('Product Name').then(($source) => {
      const source = $source[0] as HTMLElement
      const view = source.ownerDocument.defaultView!
      const DataTransferCtor = view.DataTransfer
      const DragEventCtor = view.DragEvent
      const transfer = new DataTransferCtor()
      source.dispatchEvent(new DragEventCtor('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer }))
      header('Product Id').then(($target) => {
        $target[0].dispatchEvent(new DragEventCtor('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }))
      })
    })
    assertProductIdFirst(true)
  })

  it('resizes columns with Shift+Arrow in LTR and RTL', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://127.0.0.1:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const productIdHeader = () => cy.get('th.sapUiTableHeaderDataCell:visible')
      .filter((_, element) => element.textContent?.includes('Product Id'))
      .first()
    const dispatchResize = (key: 'ArrowLeft' | 'ArrowRight', expectedDelta: number) => productIdHeader().then(($header) => {
      const before = $header[0].getBoundingClientRect().width
      const event = new KeyboardEvent('keydown', { key, shiftKey: true, bubbles: true, cancelable: true })
      $header[0].dispatchEvent(event)
      expect(event.defaultPrevented, 'Shift+Arrow is handled by the table').to.equal(true)
      return cy.wrap($header).should(($current) => {
        const delta = $current[0].getBoundingClientRect().width - before
        expect(delta).to.be.closeTo(expectedDelta, 1)
      })
    })

    dispatchResize('ArrowRight', 16)
    cy.get('html').then(($html) => {
      $html[0].setAttribute('dir', 'rtl')
    })
    cy.wait(50)
    dispatchResize('ArrowLeft', 16)
  })
})
