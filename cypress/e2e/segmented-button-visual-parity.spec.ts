describe('sap.m.SegmentedButton Horizon visual parity', () => {
  it('matches the OpenUI5 1.153 two-segment sample geometry and styling', () => {
    const referenceUrl = 'https://ui5.sap.com/1.153.0/test-resources/sap/m/SegmentedButton.html'
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

    cy.viewport(1440, 1000)
    cy.origin('https://ui5.sap.com', { args: { referenceUrl } }, ({ referenceUrl }) => {
      cy.visit(referenceUrl)
      cy.get('#SegmentedCnt2.sapMSegB', { timeout: 60000 }).should('be.visible')
      cy.screenshot('segmented-button-openui5-two-segments')
      return cy.get('#SegmentedCnt2').then(($root) => {
        const root = $root[0]!
        const segment = root.querySelector<HTMLElement>('.sapMSegBBtn')!
        const inner = root.querySelector<HTMLElement>('.sapMSegBBtnInner')!
        const rect = root.getBoundingClientRect()
        const segmentRect = segment.getBoundingClientRect()
        const innerRect = inner.getBoundingClientRect()
        const innerStyle = getComputedStyle(inner)
        return {
          rootWidth: rect.width,
          rootHeight: rect.height,
          segmentWidth: segmentRect.width,
          segmentHeight: segmentRect.height,
          innerWidth: innerRect.width,
          innerHeight: innerRect.height,
          borderWidth: innerStyle.borderTopWidth,
          borderColor: innerStyle.borderTopColor,
          selectedBackground: getComputedStyle(root.querySelector<HTMLElement>('.sapMSegBBtnSel .sapMSegBBtnInner')!).backgroundColor,
          fontFamily: innerStyle.fontFamily,
          fontSize: innerStyle.fontSize,
          lineHeight: innerStyle.lineHeight,
        }
      })
    }).then((reference) => {
      cy.origin('http://localhost:6006', { args: { storybookUrl, reference } }, ({ storybookUrl, reference }) => {
        cy.visit(`${storybookUrl}/iframe.html?id=sap-m-segmentedbutton--open-ui-5-parity&viewMode=story`)
        cy.get('#SegmentedCnt2.sapMSegB', { timeout: 30000 }).should('be.visible')
        cy.screenshot('segmented-button-vue-two-segments')
        cy.get('#SegmentedCnt2').then(($root) => {
          const root = $root[0]!
          const segment = root.querySelector<HTMLElement>('.sapMSegBBtn')!
          const inner = root.querySelector<HTMLElement>('.sapMSegBBtnInner')!
          const rect = root.getBoundingClientRect()
          const segmentRect = segment.getBoundingClientRect()
          const innerRect = inner.getBoundingClientRect()
          const innerStyle = getComputedStyle(inner)
          expect(rect.width).to.be.closeTo(reference.rootWidth, 1, 'control width')
          expect(rect.height).to.be.closeTo(reference.rootHeight, 1, 'control height')
          expect(segmentRect.width).to.be.closeTo(reference.segmentWidth, 1, 'segment width')
          expect(segmentRect.height).to.be.closeTo(reference.segmentHeight, 1, 'segment height')
          expect(innerRect.width).to.be.closeTo(reference.innerWidth, 1, 'button inner width')
          expect(innerRect.height).to.be.closeTo(reference.innerHeight, 1, 'button inner height')
          expect(innerStyle.borderTopWidth).to.equal(reference.borderWidth, 'border width')
          expect(innerStyle.borderTopColor).to.equal(reference.borderColor, 'border color')
          expect(getComputedStyle(root.querySelector<HTMLElement>('.sapMSegBBtnSel .sapMSegBBtnInner')!).backgroundColor).to.equal(reference.selectedBackground, 'selected background')
          expect(innerStyle.fontFamily).to.equal(reference.fontFamily, 'font family')
          expect(innerStyle.fontSize).to.equal(reference.fontSize, 'font size')
          expect(innerStyle.lineHeight).to.equal(reference.lineHeight, 'line height')
        })
      })
    })
  })
})
