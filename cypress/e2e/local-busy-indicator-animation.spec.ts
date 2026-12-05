function expectBusyAnimation(selector: string) {
  let firstAnimationTime = 0

  cy.get(selector).should(($indicator) => {
    const dot = $indicator[0].querySelector<HTMLElement>('.sapUiLocalBusyIndicatorAnimation > div')
    expect(dot, 'first SAP busy dot').not.to.equal(null)
    const style = getComputedStyle(dot!)
    expect(style.animationName).to.equal('sapUiBusyAnimationStandard')
    expect(style.animationDuration).to.equal('1.8s')

    const animation = dot!.getAnimations().find(candidate => candidate.animationName === 'sapUiBusyAnimationStandard')
    expect(animation?.playState).to.equal('running')
    expect(animation?.currentTime).to.be.a('number')
    firstAnimationTime = Number(animation?.currentTime)
  })

  cy.wait(250)
  cy.get(selector).should(($indicator) => {
    const dot = $indicator[0].querySelector<HTMLElement>('.sapUiLocalBusyIndicatorAnimation > div')
    const animation = dot?.getAnimations().find(candidate => candidate.animationName === 'sapUiBusyAnimationStandard')
    expect(Number(animation?.currentTime), 'busy animation timeline advances').to.be.greaterThan(firstAnimationTime)
  })
}

describe('shared SAP LocalBusyIndicator animation', () => {
  it('animates as a standalone reusable control', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-core-localbusyindicator--medium&viewMode=story')
    expectBusyAnimation('.sapUiLocalBusyIndicator')
  })

  it('animates inside sap.m.InputBase busy state', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-m-inputbase--busy&viewMode=story')
    expectBusyAnimation('.sapUiLocalBusyIndicator')
  })

  it('animates inside sap.ui.table.Table busy state', () => {
    cy.visit('http://localhost:6006/iframe.html?id=sap-ui-table-table--basic&viewMode=story')
    cy.get('.sapUiTable').then(($table) => {
      const api = ($table[0] as any).__vueParentComponent.exposed
      api.setEnableBusyIndicator(true)
      api.setBusy(true)
    })
    expectBusyAnimation('.ui5-grid-table-busy')
  })
})
