describe('sap.m.MultiComboBox Horizon visual parity', () => {
  it('matches OpenUI5 1.153 Cozy success-state geometry and field styling', () => {
    const referenceUrl = 'https://ui5.sap.com/1.153.0/test-resources/sap/m/MultiComboBoxBasic.html'
    const storybookUrl = String(Cypress.expose('storybookUrl') || 'http://localhost:6006')

    cy.viewport(1440, 1000)
    cy.origin('https://ui5.sap.com', { args: { referenceUrl } }, ({ referenceUrl }) => {
      cy.visit(referenceUrl)
      cy.get('#MultiComboBoxSuccess .sapMInputBaseContentWrapper', { timeout: 60000 }).should('be.visible')
      cy.screenshot('multi-combo-box-openui5-success')
      return cy.get('#MultiComboBoxSuccess').then(($root) => {
        const root = $root[0]!
        const wrapper = root.querySelector<HTMLElement>('.sapMInputBaseContentWrapper')!
        const input = root.querySelector<HTMLInputElement>('.sapMInputBaseInner')!
        const rect = root.getBoundingClientRect()
        const wrapperRect = wrapper.getBoundingClientRect()
        const wrapperStyle = getComputedStyle(wrapper)
        const inputStyle = getComputedStyle(input)
        return {
          rootWidth: rect.width,
          rootHeight: rect.height,
          wrapperWidth: wrapperRect.width,
          wrapperHeight: wrapperRect.height,
          borderWidth: wrapperStyle.borderTopWidth,
          borderStyle: wrapperStyle.borderTopStyle,
          borderColor: wrapperStyle.borderTopColor,
          radius: wrapperStyle.borderRadius,
          fontFamily: inputStyle.fontFamily,
          fontSize: inputStyle.fontSize,
          inputHeight: input.getBoundingClientRect().height,
        }
      })
    }).then((reference) => {
      cy.origin('http://localhost:6006', { args: { storybookUrl, reference } }, ({ storybookUrl, reference }) => {
        cy.visit(`${storybookUrl}/iframe.html?id=sap-m-multicombobox--visual-parity&viewMode=story`)
        cy.get('#MultiComboBoxSuccess .sapMInputBaseContentWrapper', { timeout: 30000 }).should('be.visible')
        cy.screenshot('multi-combo-box-vue-success')
        cy.get('#MultiComboBoxSuccess').then(($root) => {
          const root = $root[0]!
          const wrapper = root.querySelector<HTMLElement>('.sapMInputBaseContentWrapper')!
          const input = root.querySelector<HTMLInputElement>('.sapMInputBaseInner')!
          const rect = root.getBoundingClientRect()
          const wrapperRect = wrapper.getBoundingClientRect()
          const wrapperStyle = getComputedStyle(wrapper)
          const inputStyle = getComputedStyle(input)
          expect(rect.width).to.be.closeTo(reference.rootWidth, 1, 'control width')
          expect(rect.height).to.be.closeTo(reference.rootHeight, 1, 'control height')
          expect(wrapperRect.width).to.be.closeTo(reference.wrapperWidth, 1, 'field width')
          expect(wrapperRect.height).to.be.closeTo(reference.wrapperHeight, 1, 'field height')
          expect(wrapperStyle.borderTopWidth).to.equal(reference.borderWidth, 'border width')
          expect(wrapperStyle.borderTopStyle).to.equal(reference.borderStyle, 'border style')
          expect(wrapperStyle.borderTopColor).to.equal(reference.borderColor, 'border color')
          expect(wrapperStyle.borderRadius).to.equal(reference.radius, 'border radius')
          expect(inputStyle.fontFamily).to.equal(reference.fontFamily, 'font family')
          expect(inputStyle.fontSize).to.equal(reference.fontSize, 'font size')
          expect(input.getBoundingClientRect().height).to.be.closeTo(reference.inputHeight, 1, 'input height')
        })
      })
    })
  })
})
