const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

Cypress.on('uncaught:exception', (error) => {
  if (error.name.includes('SB_MANAGER_UNIVERSAL-STORE_0001') || error.message.includes('UniversalStoreFollowerTimeoutError'))
    return false
})

describe('sap.m.NewsContent', () => {
  it('renders the basic story with SAP NewsContent structure and text', () => {
    cy.visit(`${storybookUrl}/?path=/story/sap-m-newscontent--default`)
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap).find('.sapMNwC', { timeout: 60000 }).should('have.attr', 'role', 'presentation').and('have.attr', 'aria-label', 'New product launch\nRead the latest news').then(($root) => {
      expect(getComputedStyle($root[0]).height).to.equal('58px')
    })
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').then(cy.wrap).find('.sapMNwCCTxt .sapMFT').should('contain.text', 'New product launch')
  })

  it('renders the SAP hidden placeholder for inherited visible=false', () => {
    cy.visit(`${storybookUrl}/?path=/story/sap-m-newscontent--invisible`)
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap).find('#sap-ui-invisible-news-content-invisible.sapUiHiddenPlaceholder').should('have.attr', 'aria-hidden', 'true')
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').then(cy.wrap).find('#news-content-invisible.sapMNwC').should('not.exist')
  })

  it('applies the SAP line clamp to the text area that has the available height', () => {
    cy.visit(`${storybookUrl}/?path=/story/sap-m-newscontent--long-content-only`)
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap).find('.sapMNwCCTxt.sapMNwCExtend .sapMFT', { timeout: 60000 }).should(($text) => {
      expect(Number.parseInt(($text[0] as HTMLElement).style.webkitLineClamp, 10)).to.be.greaterThan(0)
    })

    cy.visit(`${storybookUrl}/?path=/story/sap-m-newscontent--long-content-with-subheader`)
    cy.get('iframe#storybook-preview-iframe').its('0.contentDocument.body').should('not.be.empty').then(cy.wrap).find('.sapMNwCSbh.sapMNwCExtend .sapMFT', { timeout: 60000 }).should(($text) => {
      expect(Number.parseInt(($text[0] as HTMLElement).style.webkitLineClamp, 10)).to.be.greaterThan(0)
    })
  })

  it('fires press on click, Enter, and Space while preserving keyboard focus', () => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-newscontent--interactive&viewMode=story`)
    const previewDocument = () => cy.document()
    const expectPressCount = (count: number) => previewDocument().should((document) => {
      expect(document.querySelector('.sapMNwC')?.getAttribute('data-press-count')).to.equal(String(count))
    })

    expectPressCount(0)
    previewDocument().then((document) => {
      const root = document.querySelector('.sapMNwC') as HTMLElement
      expect(root.getAttribute('tabindex')).to.equal('0')
      expect(root.classList.contains('sapMPointer')).to.equal(true)
      root.focus()
      expect(document.activeElement).to.equal(root)
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expectPressCount(1)
    previewDocument().then((document) => {
      const root = document.querySelector('.sapMNwC') as HTMLElement
      expect(document.activeElement).to.equal(root)
      root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }))
    })
    expectPressCount(2)
    previewDocument().then((document) => {
      const root = document.querySelector('.sapMNwC') as HTMLElement
      root.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
    expectPressCount(3)
  })
})
