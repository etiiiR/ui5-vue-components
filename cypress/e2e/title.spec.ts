const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

describe('sap.m.Title', () => {
  const visitStory = (story: string) => {
    cy.visit(`${storybookUrl}/iframe.html?id=sap-m-title--${story}&viewMode=story`)
    return cy.document()
  }

  it('renders semantic heading level, visual style, and SAP classes', () => {
    visitStory('basic').should((document) => {
      const title = document.querySelector('.sapMTitle')
      expect(Boolean(title)).to.equal(true)
      expect(title?.tagName).to.equal('H2')
      expect(title?.textContent).to.equal('Products')
      expect(title?.classList.contains('sapMTitleStyleAuto')).to.equal(true)
      expect(title?.classList.contains('sapMTitleNoWrap')).to.equal(true)
    })
  })

  it('renders Auto level with accessible heading semantics from titleStyle', () => {
    visitStory('auto-level').should((document) => {
      const title = document.querySelector('.sapMTitle')
      expect(title?.tagName).to.equal('DIV')
      expect(title?.getAttribute('role')).to.equal('heading')
      expect(title?.getAttribute('aria-level')).to.equal('3')
      expect(title?.classList.contains('sapMTitleStyleH3')).to.equal(true)
    })
  })

  it('renders RTL text direction and wrapped title state', () => {
    visitStory('right-to-left').should((document) => {
      expect(document.querySelector('.sapMTitle .sapUiSelectable')?.getAttribute('dir')).to.equal('rtl')
    })
    visitStory('wrapping').should((document) => {
      const title = document.querySelector('.sapMTitle') as HTMLElement | null
      expect(title?.classList.contains('sapMTitleWrap')).to.equal(true)
      expect(title?.style.width).to.equal('14rem')
    })
  })

  it('uses OpenUI5 physical alignment for RTL End', () => {
    visitStory('rtl-end-aligned').should((document) => {
      const title = document.querySelector('.sapMTitle') as HTMLElement | null
      expect(title?.getAttribute('dir')).to.equal(null)
      expect(title?.style.textAlign).to.equal('left')
    })
  })

  it('renders the inherited hidden placeholder when visible is false', () => {
    visitStory('invisible').should((document) => {
      expect(document.querySelector('#sap-ui-invisible-title-invisible.sapUiHiddenPlaceholder')?.getAttribute('aria-hidden')).to.equal('true')
      expect(document.querySelector('#title-invisible.sapMTitle')).to.equal(null)
    })
  })

  it('preserves consumer class, style, data, and ARIA overrides', () => {
    visitStory('consumer-attributes').should((document) => {
      const title = document.querySelector('[data-testid="consumer-title"]') as HTMLElement | null
      expect(title?.classList.contains('consumer-title-class')).to.equal(true)
      expect(title?.style.color).to.equal('rgb(255, 0, 0)')
      expect(title?.getAttribute('aria-describedby')).to.equal('consumer-title-description')
    })
  })

  it('renders the SAP default content aggregation VNode in the title content area', () => {
    visitStory('content-aggregation').should((document) => {
      const title = document.querySelector('.sapMTitle')
      const link = document.querySelector('#title-content-aggregation-inner a')
      expect(title?.tagName).to.equal('H2')
      expect(link?.getAttribute('href')).to.equal('/products')
      expect(link?.textContent).to.equal('Products link')
      expect(title?.textContent).not.to.contain('Fallback title')
    })
  })

  it('uses the associated core title text, semantic level and tooltip', () => {
    visitStory('core-title-association').should((document) => {
      const title = document.querySelector('#title-core-association')
      expect(title?.tagName).to.equal('H1')
      expect(title?.getAttribute('title')).to.equal('Associated core tooltip')
      expect(document.querySelector('#title-core-association-inner')?.textContent).to.equal('Associated core title')
    })
  })
})
