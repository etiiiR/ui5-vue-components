const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

describe('sap.m.ObjectAttribute', () => {
  const visitStory = (story: string) => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-objectattribute--${story}&viewMode=story`)
    return cy.document()
  }

  it('renders standard title and text in the SAP structure', () => {
    visitStory('basic').should((document) => {
      const root = document.querySelector('.sapMObjectAttributeDiv')
      expect(root?.classList.contains('sapUiHidden')).to.equal(false)
      expect(root?.querySelector('.sapMText')?.textContent).to.equal('Customer: Northwind Traders')
      expect(root?.getAttribute('dir')).to.equal(null)
    })
  })

  it('fires press by click, Enter and Space with SAP keyboard timing and focus', () => {
    visitStory('interactive').should((document) => {
      const link = document.querySelector('.sapMObjectAttributeText')
      expect(link?.getAttribute('tabindex')).to.equal('0')
      expect(link?.getAttribute('role')).to.equal('link')
      expect(link?.getAttribute('aria-haspopup')).to.equal('dialog')
      expect(link?.closest('.sapMObjectAttributeDiv')?.getAttribute('data-press-count')).to.equal('0')
    })

    const previewDocument = () => cy.document()
    const expectPressCount = (count: number) => previewDocument().should((document) => {
      expect(document.querySelector('.sapMObjectAttributeDiv')?.getAttribute('data-press-count')).to.equal(String(count))
    })

    previewDocument().then((document) => {
      const link = document.querySelector('.sapMObjectAttributeText') as HTMLElement
      link.focus()
      expect(document.activeElement).to.equal(link)
      link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    })
    expectPressCount(1)
    previewDocument().then((document) => {
      const link = document.querySelector('.sapMObjectAttributeText') as HTMLElement
      link.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true }))
      const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
      link.dispatchEvent(space)
      expect(space.defaultPrevented).to.equal(true)
    })
    expectPressCount(1)
    previewDocument().then((document) => {
      document.querySelector('.sapMObjectAttributeText')?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }))
    })
    expectPressCount(2)
    previewDocument().then((document) => {
      document.querySelector('.sapMObjectAttributeText')?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
    expectPressCount(3)
  })

  it('uses the inherited hidden placeholder when visible is false', () => {
    visitStory('invisible').should((document) => {
      expect(document.querySelector('#sap-ui-invisible-object-attribute-invisible.sapUiHiddenPlaceholder')?.getAttribute('aria-hidden')).to.equal('true')
      expect(document.querySelector('#object-attribute-invisible.sapMObjectAttributeDiv')).to.equal(null)
    })
  })
})
