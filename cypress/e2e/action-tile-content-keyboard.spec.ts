describe('sap.m.ActionTileContent attribute link keyboard behavior', () => {
  const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

  beforeEach(() => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-actiontilecontent--with-button-link-attribute&viewMode=story`)
    cy.get('.sapMATC a[role="button"]', { timeout: 60000 }).should('be.visible')
  })

  it('focuses the button-role link and activates it with Enter and Space', () => {
    cy.get('.sapMATC a[role="button"]')
      .should('have.attr', 'tabindex', '0')
      .and('not.have.attr', 'href')

    cy.get('.sapMATC a[role="button"]').then(($link) => {
      const link = $link[0]!
      link.addEventListener('click', () => {
        const count = Number(link.getAttribute('data-keyboard-click-count') || 0)
        link.setAttribute('data-keyboard-click-count', String(count + 1))
      })
    })

    cy.get('.sapMATC a[role="button"]').focus().should('have.focus').type('{enter}')
    cy.get('.sapMATC a[role="button"]').should('have.attr', 'data-keyboard-click-count', '1')

    cy.get('.sapMATC a[role="button"]').type(' ')
    cy.get('.sapMATC a[role="button"]').should('have.attr', 'data-keyboard-click-count', '2')
  })

  it('cancels a pending Space activation when Escape is pressed', () => {
    cy.get('.sapMATC a[role="button"]').then(($link) => {
      $link[0]!.addEventListener('click', () => {
        const count = Number($link[0]!.getAttribute('data-keyboard-click-count') || 0)
        $link[0]!.setAttribute('data-keyboard-click-count', String(count + 1))
      })
    })

    cy.get('.sapMATC a[role="button"]')
      .focus()
      .trigger('keydown', { key: ' ', bubbles: true, cancelable: true })
      .trigger('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      .trigger('keyup', { key: ' ', bubbles: true, cancelable: true })
    cy.get('.sapMATC a[role="button"]').should('not.have.attr', 'data-keyboard-click-count')
  })
})
