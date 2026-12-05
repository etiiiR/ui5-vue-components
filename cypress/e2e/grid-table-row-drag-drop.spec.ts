describe('sap.ui.table rows drag and drop configuration', () => {
  it('reorders adjacent rows with Ctrl+ArrowDown', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--row-drag-drop&viewMode=story')
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')
    cy.get('tr.sapUiTableContentRow').eq(0).find('.sapUiTableDataCell').first().trigger('keydown', {
      key: 'ArrowDown',
      code: 'ArrowDown',
      ctrlKey: true,
    })
    cy.get('body').should(($body) => {
      expect($body[0].dataset.rowDrop).to.equal('0:1:After')
    })
  })

  it('drags row aggregation items and reports the UI5 relative drop position', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--row-drag-drop&viewMode=story')
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')
    cy.get('tr.sapUiTableTr.sapUiTableContentRow[data-ui5-row-index="0"]').should('have.attr', 'draggable', 'true')

    cy.get('tr.sapUiTableTr.sapUiTableContentRow[data-ui5-row-index="0"]').then(($source) => {
      cy.get('tr.sapUiTableTr.sapUiTableContentRow[data-ui5-row-index="1"]').then(($target) => {
        const dataTransfer = new DataTransfer()
        const source = $source[0]
        const target = $target[0]
        const targetBounds = target.getBoundingClientRect()
        const dragStart = new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer })
        const dragOver = new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          dataTransfer,
          clientY: targetBounds.bottom - 1,
        })
        const drop = new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer,
          clientY: targetBounds.bottom - 1,
        })

        source.dispatchEvent(dragStart)
        expect(dragStart.defaultPrevented).to.equal(false)
        expect(dataTransfer.getData('text/plain')).to.equal('0')
        target.dispatchEvent(dragOver)
        expect(dragOver.defaultPrevented).to.equal(true)

        cy.wrap(target).should('have.attr', 'data-drop-position', 'After').then(() => {
          target.dispatchEvent(drop)
          expect(drop.defaultPrevented).to.equal(true)
        })
      })
    })

    cy.get('body').should(($body) => {
      expect($body[0].dataset.rowDrop).to.equal('0:1:After')
    })
  })

  it('redirects a drop at the edge of an empty visible row to the last data row', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--row-drag-drop&viewMode=story')
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    cy.get('.sapUiTableCtrl tbody > tr.sapUiTableContentRow').then(($rows) => {
      const source = $rows[0]!
      const lastDataRow = $rows[2]!
      const emptyTarget = $rows[3]!
      const dataTransfer = new DataTransfer()
      const emptyBounds = emptyTarget.getBoundingClientRect()
      source.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer }))
      emptyTarget.dispatchEvent(new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer,
        clientY: emptyBounds.top + 1,
      }))

      cy.wrap(lastDataRow).should('have.attr', 'data-drop-position', 'Before').then(() => {
        emptyTarget.dispatchEvent(new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer,
          clientY: emptyBounds.top + 1,
        }))
      })
    })

    cy.get('body').should(($body) => {
      expect($body[0].dataset.rowDrop).to.equal('0:2:Before')
    })
  })
})
