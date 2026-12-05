function storybookUrl() {
  const exposedUrl = Cypress.expose('storybookUrl')
  const configuredBaseUrl = Cypress.config('baseUrl')
  return String(exposedUrl || (configuredBaseUrl && configuredBaseUrl !== 'http://localhost:3333' ? configuredBaseUrl : 'http://127.0.0.1:6006'))
}

describe('sap.m.Select keyboard interaction', () => {
  it('uses ariaLabelledBy for the Select and its listbox', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--labelled-by&viewMode=story`)
    cy.get('#labelled-by-select[role="combobox"]', { timeout: 60000 })
      .should('have.attr', 'aria-labelledby', 'supplier-label')
      .and('not.have.attr', 'aria-label')
    cy.get('#labelled-by-select').click()
    cy.get('[role="listbox"]')
      .should('have.attr', 'aria-labelledby', 'supplier-label')
      .and('not.have.attr', 'aria-label')
  })

  it('keeps focus on the ComboBox when its picker is opened by clicking it', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const comboBoxInput = '.sapMComboBox input[aria-label="Supplier"]'
    cy.get(comboBoxInput)
      .filter(':visible')
      .first()
      .click()
      .should('have.attr', 'aria-expanded', 'false')
      .should(($select) => {
        expect($select[0].ownerDocument.activeElement).to.equal($select[0])
      })
    cy.get('.sapMComboBoxBaseArrow').filter(':visible').first().click()
    cy.get(comboBoxInput).filter(':visible').first().should('have.attr', 'aria-expanded', 'true').should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
    })
  })

  it('renders Additional Categories as the MultiInput used by the SAP Basic sample', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    cy.get('.sapMMultiInput')
      .filter(':visible')
      .first()
      .should('exist')
      .and('not.have.class', 'sapMSlt')
      .find('.ui5-input-base-icon')
      .should('not.exist')

    cy.get('.sapMMultiInput')
      .filter(':visible')
      .first()
      .find('.sapMTokenizer')
      .should('exist')
    cy.get('.sapMMultiInput').filter(':visible').first().find('input[aria-label="Additional Categories"]').should('exist')
  })

  it('selects an Additional Categories suggestion with the keyboard and creates a SAP token', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const inputSelector = '.sapMMultiInput:visible input[aria-label="Additional Categories"]'
    cy.get(inputSelector).first().should('have.attr', 'aria-haspopup', 'dialog')
    cy.get(inputSelector).first().focus().type('Acc')
    cy.get(inputSelector).first().should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
      expect($input.attr('aria-expanded'), 'a matching text opens the SAP suggestions popup').to.equal('true')
    })
    cy.get('.sapMSuggestionsPopover').should('be.visible')
    cy.get('.sapMSuggestionsPopover [role="option"]').contains('Accessories').should('be.visible')

    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.get(inputSelector).first().should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
    })
    cy.press(Cypress.Keyboard.Keys.ENTER)

    cy.get('.sapMMultiInput:visible').first().find('.sapMToken').should('contain.text', 'Accessories')
    cy.get(inputSelector).first().should('have.value', '').should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
    })
  })

  it('commits and reverts the Basic table Main Category with keyboard focus retained on the Select', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const mainCategory = '.sapMSlt[aria-label="Main Category"]'
    let initialSelection = ''
    let committedSelection = ''
    cy.get(mainCategory).filter(':visible').first().focus().then(($select) => {
      initialSelection = $select.find('.sapMSltLabel').text().trim()
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'true')
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($select) => {
      committedSelection = $select.find('.sapMSltLabel').text().trim()
      expect(committedSelection).not.to.equal(initialSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).to.equal(committedSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })
  })

  it('keeps pointer-opened Basic table Main Category focused through Enter and Escape', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const mainCategory = '.sapMSlt[aria-label="Main Category"]'
    let initialSelection = ''
    cy.get(mainCategory).filter(':visible').first().then(($select) => {
      initialSelection = $select.find('.sapMSltLabel').text().trim()
    }).click()

    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'true').should(($select) => {
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.get(mainCategory).filter(':visible').first().should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).not.to.equal(initialSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).to.equal(initialSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).not.to.equal(initialSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })
  })

  it('keeps focus when Enter confirms the current item after pointer opening and Escape reverts a later change', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const mainCategory = '.sapMSlt[aria-label="Main Category"]'
    let initialSelection = ''
    cy.get(mainCategory).filter(':visible').first().then(($select) => {
      initialSelection = $select.find('.sapMSltLabel').text().trim()
    }).click()

    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'true')
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).to.equal(initialSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.DOWN)
    let changedSelection = ''
    cy.get(mainCategory).filter(':visible').first().should(($select) => {
      changedSelection = $select.find('.sapMSltLabel').text().trim()
      expect(changedSelection).not.to.equal(initialSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get(mainCategory).filter(':visible').first().should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).to.equal(initialSelection)
      expect($select.find('.sapMSltLabel').text().trim()).not.to.equal(changedSelection)
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })
  })

  it('opens and closes the Basic table Main Category with F4 and Alt+Arrow keys', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const mainCategory = '.sapMSlt[aria-label="Main Category"]'
    cy.get(mainCategory).filter(':visible').first().focus()
    cy.get(mainCategory).filter(':visible').first().trigger('keydown', { key: 'F4' })
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'true')
    cy.get(mainCategory).filter(':visible').first().should(($select) => {
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.get(mainCategory).filter(':visible').first().trigger('keydown', { key: 'F4' })
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false')

    cy.get(mainCategory).filter(':visible').first().trigger('keydown', { key: 'ArrowDown', altKey: true })
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'true')
    cy.get(mainCategory).filter(':visible').first().trigger('keydown', { key: 'ArrowUp', altKey: true })
    cy.get(mainCategory).filter(':visible').first().should('have.attr', 'aria-expanded', 'false')
  })

  it('uses real arrow, Enter, and Escape keys on the table ComboBox', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const comboBoxInput = '.sapMComboBox input[aria-label="Supplier"]'
    let initialSelection = ''
    let expectedSelection = ''

    cy.get(comboBoxInput)
      .filter(':visible')
      .first()
      .focus()
      .should(($input) => {
        expect($input[0].ownerDocument.activeElement).to.equal($input[0])
        initialSelection = ($input[0] as HTMLInputElement).value
      })

    cy.get(comboBoxInput).filter(':visible').first().trigger('keydown', { key: 'ArrowUp' })
    cy.get(comboBoxInput).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
      expect(($input[0] as HTMLInputElement).value).not.to.equal(initialSelection)
    })

    cy.get(comboBoxInput).filter(':visible').first().trigger('keydown', { key: 'Escape' })
    cy.get(comboBoxInput).filter(':visible').first().should(($input) => {
      expect(($input[0] as HTMLInputElement).value).to.equal(initialSelection)
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
    })

    cy.get(comboBoxInput).filter(':visible').first().focus()
    cy.get(comboBoxInput).filter(':visible').first().trigger('keydown', { key: 'F4' })
    cy.get(comboBoxInput).filter(':visible').first().should('have.attr', 'aria-expanded', 'true')
    cy.get(comboBoxInput).filter(':visible').first().trigger('keydown', { key: 'ArrowUp' })
    cy.get(comboBoxInput).filter(':visible').first().should(($input) => {
      const activeOptionId = $input.attr('aria-activedescendant')
      const activeOption = activeOptionId ? $input[0].ownerDocument.getElementById(activeOptionId) : null
      expect(activeOption).not.to.equal(null)
      expectedSelection = activeOption?.textContent?.trim() ?? ''
    })

    cy.get(comboBoxInput).filter(':visible').first().trigger('keydown', { key: 'Enter' })
    cy.get(comboBoxInput).filter(':visible').first().should('have.attr', 'aria-expanded', 'false').should(($input) => {
      expect($input[0].ownerDocument.activeElement).to.equal($input[0])
      expect(($input[0] as HTMLInputElement).value).to.equal(expectedSelection)
    })
  })

  it('moves the selected option to the first and last item with Home and End', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--secondary-values&viewMode=story`)
    cy.get('[role="combobox"]', { timeout: 60000 }).should('be.visible').focus()

    cy.get('[role="combobox"]').trigger('keydown', { key: 'End' })
    cy.get('.sapMSltLabel').should('contain.text', 'Cedar Express Basel')
    cy.get('[role="combobox"]').trigger('keydown', { key: 'Home' })
    cy.get('.sapMSltLabel').should('contain.text', 'Market Hall Bern')
  })

  it('closes on Escape while keeping DOM focus on the select', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--default&viewMode=story`)
    cy.get('[role="combobox"]', { timeout: 60000 }).should('be.visible')

    cy.get('[role="combobox"]').focus()
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'true')
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'false')
    cy.get('[role="combobox"]').should('not.have.attr', 'aria-activedescendant')
    cy.get('[role="combobox"]').should(($select) => {
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })
  })

  it('lets Tab move beyond the Select after Escape closes its picker', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--default&viewMode=story`)
    cy.get('[role="combobox"]', { timeout: 60000 }).should('be.visible').then(($select) => {
      const nextControl = $select[0].ownerDocument.createElement('button')
      nextControl.id = 'select-after-escape-tab-target'
      nextControl.textContent = 'Next control'
      $select[0].insertAdjacentElement('afterend', nextControl)
    })

    cy.get('[role="combobox"]').focus()
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'true')
    cy.press(Cypress.Keyboard.Keys.ESC)
    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'false')
    cy.get('[role="combobox"]').should(($select) => {
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.get('#select-after-escape-tab-target').should(($button) => {
      expect($button[0].ownerDocument.activeElement).to.equal($button[0])
    })
  })

  it('commits keyboard selection with Enter and reverts it with Escape while retaining focus', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--default&viewMode=story`)
    cy.get('[role="combobox"]', { timeout: 60000 }).should('be.visible').focus()

    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'true')
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.get('.sapMSltLabel').should('contain.text', 'Smartcards')
    cy.press(Cypress.Keyboard.Keys.ENTER)

    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'false')
    cy.get('.sapMSltLabel').should('contain.text', 'Smartcards')
    cy.get('[role="combobox"]').should(($select) => {
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })

    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.press(Cypress.Keyboard.Keys.DOWN)
    cy.get('.sapMSltLabel').should('contain.text', 'Technocom')
    cy.press(Cypress.Keyboard.Keys.ESC)

    cy.get('[role="combobox"]').should('have.attr', 'aria-expanded', 'false')
    cy.get('.sapMSltLabel').should('contain.text', 'Smartcards')
    cy.get('[role="combobox"]').should(($select) => {
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })
  })

  it('selects the next matching Basic table category when a character is typed', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    cy.get('.sapUiTable', { timeout: 60000 }).should('exist')

    const mainCategory = '.sapMSlt[aria-label="Main Category"]'
    cy.get(mainCategory).filter(':visible').first().focus().trigger('keypress', { key: 'A', charCode: 65, which: 65 })
    cy.get(mainCategory).filter(':visible').first().should(($select) => {
      expect($select.find('.sapMSltLabel').text().trim()).to.equal('Accessories')
      expect($select[0].ownerDocument.activeElement).to.equal($select[0])
    })
  })

  it('renders value-state styling and accessibility for an Error Select', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--error&viewMode=story`)
    cy.get('[role="combobox"]', { timeout: 60000 })
      .should('be.visible')
      .and('have.class', 'sapMSltState')
      .and('have.class', 'sapMSltError')
      .and('have.attr', 'aria-invalid', 'true')
      .should(($select) => {
        const select = $select[0]
        const descriptionId = select.getAttribute('aria-describedby')
        const description = descriptionId ? select.ownerDocument.getElementById(descriptionId) : null
        expect(description?.textContent).to.equal('Error Select a valid supplier.')
        expect(select.querySelector('.sapMSltLabel')?.classList.contains('sapMSltLabelError')).to.equal(true)
        expect(select.querySelector('.sapMSltArrow')?.classList.contains('sapMSltArrowState')).to.equal(true)
      })
  })

  it('opens the SAP value-state message on focus and closes it on blur', () => {
    cy.visit(`${storybookUrl()}/iframe.html?id=sap-m-select--error&viewMode=story`)
    cy.get('[role="combobox"]', { timeout: 60000 }).focus()
    cy.get('.sapMValueStateMessageError', { timeout: 5000 })
      .should('be.visible')
      .and('contain.text', 'Select a valid supplier.')
      .should(($message) => {
        const messageRect = $message[0].getBoundingClientRect()
        const selectRect = $message[0].ownerDocument.querySelector('[role="combobox"]')!.getBoundingClientRect()
        expect(messageRect.bottom <= selectRect.top || messageRect.top >= selectRect.bottom).to.equal(true)
        expect(messageRect.left).to.be.at.least(0)
      })

    cy.get('[role="combobox"]').blur()
    cy.get('.sapMValueStateMessageError').should('not.exist')
  })
})
