describe('sap.ui.table context menu', () => {
  it('opens the configured IContextMenu with the clicked cell as opener', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTableDataCell', { timeout: 60000 }).should('exist')

    cy.get('.sapUiTableDataCell').first().then(($cell) => {
      const calls: Array<{ context: unknown, modelName?: string } | { event: MouseEvent, opener: HTMLElement }> = []
      const menu = {
        setBindingContext(context: unknown, modelName?: string) {
          calls.push({ context, modelName })
        },
        openAsContextMenu(event: MouseEvent, opener: HTMLElement) {
          calls.push({ event, opener })
        },
      }
      const table = $cell.closest('.sapUiTable')[0] as any
      table.__vueParentComponent.exposed.setContextMenu(menu)
      const event = new $cell[0].ownerDocument.defaultView!.MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
      })

      $cell[0].dispatchEvent(event)

      expect(calls).to.have.length(2)
      expect((calls[0] as { context: unknown }).context).not.to.equal(undefined)
      expect(calls[1]).to.deep.equal({ event, opener: $cell[0] })
      expect(event.defaultPrevented).to.equal(true)
    })
  })

  it('opens the configured IContextMenu from the row selector and row action cells', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    const cases = [
      {
        story: 'sap-ui-table-table--basic',
        cell: '.sapUiTableRowSelectionCell[data-ui5-row-index="0"]',
      },
      {
        story: 'sap-ui-table-table--row-action-keyboard-navigation',
        cell: '.sapUiTableRowActionCell[data-ui5-row-index="0"]',
      },
    ]

    cases.forEach(({ story, cell }) => {
      cy.visit(`${storybookUrl}/iframe.html?id=${story}&viewMode=story`)
      cy.get(cell, { timeout: 60000 }).should('exist').then(($opener) => {
        const calls: Array<{ context: unknown, modelName?: string } | { event: MouseEvent, opener: HTMLElement }> = []
        const menu = {
          setBindingContext(context: unknown, modelName?: string) {
            calls.push({ context, modelName })
          },
          openAsContextMenu(event: MouseEvent, opener: HTMLElement) {
            calls.push({ event, opener })
          },
        }
        const target = $opener[0]
        const table = target.closest('.sapUiTable') as HTMLElement & { __vueParentComponent: { exposed: { setContextMenu: (value: unknown) => unknown } } }
        table.__vueParentComponent.exposed.setContextMenu(menu)
        const event = new target.ownerDocument.defaultView!.MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          button: 2,
        })

        target.dispatchEvent(event)

        expect(calls).to.have.length(2)
        const context = (calls[0] as { context: { getObject?: () => unknown } }).context
        expect(context.getObject?.()).to.have.property('ProductId', 'HT-1000')
        expect(calls[1]).to.deep.equal({ event, opener: target })
        expect(event.defaultPrevented).to.equal(true)
      })
    })
  })

  it('honors beforeOpenContextMenu cancellation in a real cell context-menu event', () => {
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')
    cy.visit(`${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTableDataCell', { timeout: 60000 }).first().then(($cell) => {
      const target = $cell[0]
      const table = target.closest('.sapUiTable') as HTMLElement & {
        __vueParentComponent: {
          exposed: {
            setContextMenu: (value: unknown) => unknown
            attachEvent: (name: string, handler: (event: { getParameter: (name: string) => unknown, preventDefault: () => void }) => void) => unknown
          }
        }
      }
      const opened: Array<{ event: MouseEvent, opener: HTMLElement }> = []
      const boundContexts: unknown[] = []
      const beforeOpenRows: unknown[] = []
      const menu = {
        setBindingContext(context: unknown) {
          boundContexts.push(context)
        },
        openAsContextMenu(event: MouseEvent, opener: HTMLElement) {
          opened.push({ event, opener })
        },
      }
      table.__vueParentComponent.exposed.setContextMenu(menu)
      table.__vueParentComponent.exposed.attachEvent('beforeOpenContextMenu', (event) => {
        beforeOpenRows.push(event.getParameter('rowIndex'))
        event.preventDefault()
      })
      const event = new target.ownerDocument.defaultView!.MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
      })

      target.dispatchEvent(event)

      expect(boundContexts).to.have.length(1)
      expect(beforeOpenRows).to.deep.equal([0])
      expect(opened).to.have.length(0)
    })
  })
})
