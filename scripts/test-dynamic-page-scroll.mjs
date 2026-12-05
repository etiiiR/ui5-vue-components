/* eslint unused-imports/no-unused-vars: off */
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')

const productCount = JSON.parse(await readFile(new URL('../src/data/products.json', import.meta.url), 'utf8')).length

const profile = await mkdtemp(join(tmpdir(), 'dynamic-page-scroll-'))
const browser = spawn(process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(callback) {
  for (let i = 0; i < 200; i++) {
    const value = await callback().catch(() => false)
    if (value)
      return value
    await delay(100)
  }
  throw new Error('Timed out waiting for DynamicPage')
}
let client
try {
  const port = await until(async () => Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]))
  const target = (await CDP.List({ port })).find(item => item.type === 'page')
  client = await CDP({ port, target: target.id })
  await client.Page.enable()
  await client.Runtime.enable()
  const errors = []
  client.Runtime.exceptionThrown(event => errors.push(event.exceptionDetails.text))
  async function evaluate(expression) {
    const result = await client.Runtime.evaluate({ expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails)
      throw new Error(result.exceptionDetails.text)
    return result.result.value
  }
  for (const width of [1200, 600, 360]) {
    await client.Emulation.setDeviceMetricsOverride({ width, height: 800, deviceScaleFactor: 1, mobile: false })
    for (const density of ['cozy', 'compact']) {
      for (const mode of ['scrolling', 'pinned-scrolling', 'preserved-scrolling']) {
        await client.Page.navigate({ url: `${process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'}/iframe.html?id=layout-dynamicpage--${mode}&viewMode=story&globals=ui5Density%3A${density}` })
        await until(() => evaluate('!!document.querySelector(".sapFDynamicPageHeader")'))
        await delay(150)
        for (const offset of [0, 40, 160, 800, 0]) {
          await evaluate(`document.querySelector('.sapFDynamicPageContentWrapper').scrollTop=${offset}`)
          await delay(80)
          const state = await evaluate(`(()=>{
            const page=document.querySelector('.sapFDynamicPage');
            const title=page.querySelector('.sapFDynamicPageTitleWrapper');
            const header=page.querySelector('.sapFDynamicPageHeader');
            const scroller=page.querySelector('.sapFDynamicPageContentWrapper');
            const t=title.getBoundingClientRect(),h=header.getBoundingClientRect();
            return {scroll:scroller.scrollTop,titleBottom:t.bottom,titleContentBottom:page.querySelector('.sapFDynamicPageTitle').getBoundingClientRect().bottom,headerTop:h.top,snapped:title.classList.contains('sapFDynamicPageTitleSnapped'),pinned:page.classList.contains('sapFDynamicPageHeaderPinned'),titleOwnsPoint:title.contains(document.elementFromPoint(t.left+40,t.top+10)),headerOwnsPoint:header.contains(document.elementFromPoint(h.left+40,h.top+5))};
          })()`)
          assert.equal(state.titleOwnsPoint, true, `${mode}/${density}/${width}/${offset}: content overlaps title`)
          if (mode === 'pinned-scrolling') {
            assert.equal(state.pinned, true)
            assert.ok(Math.abs(state.headerTop - state.titleContentBottom) < 1, `pinned header scrolled away: ${JSON.stringify(state)}`)
            assert.equal(state.headerOwnsPoint, true, 'content overlaps pinned header')
          }
          if (mode === 'scrolling')
            assert.equal(state.snapped, offset >= 160, `incorrect snapping: ${JSON.stringify(state)}`)
          if (mode === 'preserved-scrolling')
            assert.equal(state.snapped, false)
        }
        process.stdout.write(`${width}/${density}/${mode}: scrolling, stacking and header state passed\n`)
      }
      await client.Page.navigate({ url: `${process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'}/iframe.html?id=layout-dynamicpage--expanded&viewMode=story&globals=ui5Density%3A${density}` })
      await until(() => evaluate(`document.querySelectorAll(".sapFDynamicPage .sapMTableTBody > .sapMListTblRow").length === ${productCount}`))
      await delay(150)
      const table = await evaluate(`(()=>{
        const table=document.querySelector('.sapFDynamicPage .sapMListTbl');
        const headers=[...table.querySelectorAll('thead [role=columnheader]')].map(e=>e.getBoundingClientRect().toJSON());
        const rows=[...table.querySelectorAll('tbody > .sapMListTblRow')].map(e=>({display:getComputedStyle(e).display,rect:e.getBoundingClientRect().toJSON(),cells:[...e.querySelectorAll('[role=gridcell]')].map(c=>({display:getComputedStyle(c).display,rect:c.getBoundingClientRect().toJSON()}))}));
        return {headers,rows,popins:table.querySelectorAll('.sapMListTblSubRow').length};
      })()`)
      assert.equal(table.headers.length, width >= 1024 ? 4 : width >= 600 ? 3 : 2, 'responsive column count')
      assert.equal(table.popins, width >= 1024 ? 0 : productCount, 'responsive pop-in row count')
      for (const row of table.rows) {
        assert.equal(row.display, 'table-row', 'ListBase styles must preserve table row layout')
        assert.equal(row.cells.length, table.headers.length)
        row.cells.forEach((cell, index) => {
          assert.equal(cell.display, 'table-cell')
          assert.ok(Math.abs(cell.rect.left - table.headers[index].left) < 1, 'body columns align with headers')
          assert.ok(cell.rect.top >= row.rect.top - 1 && cell.rect.bottom <= row.rect.bottom + 1, 'cell content stays inside its row')
        })
      }
      process.stdout.write(`${width}/${density}/product-table: column alignment, row layout and responsive pop-ins passed\n`)
      for (const scroll of [500, 800]) {
        await evaluate(`document.querySelector('.sapFDynamicPageContentWrapper').scrollTop=${scroll}`)
        await delay(150)
        const sticky = await evaluate(`(()=>{
          const title=document.querySelector('.sapFDynamicPageTitleWrapper').getBoundingClientRect();
          const toolbar=document.querySelector('.sapMTable > .sapMListHdrTBar').getBoundingClientRect();
          const columns=document.querySelector('.sapMListTblHeader').getBoundingClientRect();
          const pin=document.querySelector('.sapFDynamicPageHeaderPinButton');
          return {titleBottom:title.bottom,toolbarTop:toolbar.top,toolbarBottom:toolbar.bottom,columnsTop:columns.top,pinVisible:pin&&getComputedStyle(pin).display!=='none'&&getComputedStyle(pin).visibility!=='hidden'};
        })()`)
        assert.ok(Math.abs(sticky.toolbarTop - sticky.titleBottom) < 1, `Products toolbar sticks below page title: ${JSON.stringify(sticky)}`)
        assert.ok(Math.abs(sticky.columnsTop - sticky.toolbarBottom) < 1, `column headers stick below Products toolbar: ${JSON.stringify(sticky)}`)
        assert.equal(sticky.pinVisible, false, 'collapsed pin must not peek behind the expand button')
      }
      process.stdout.write(`${width}/${density}: Products toolbar, column headers and collapsed pin passed\n`)
      await evaluate(`document.querySelector('.sapFDynamicPageTitle .sapFDynamicPageToggleHeaderIndicator').click()`)
      await delay(150)
      await evaluate(`document.querySelector('.sapFDynamicPageHeaderPinButton').click()`)
      await delay(150)
      await evaluate(`document.querySelector('.sapFDynamicPageContentWrapper').scrollTop=600`)
      await delay(150)
      const pinnedTable = await evaluate(`(()=>{
        const title=document.querySelector('.sapFDynamicPageTitleWrapper');
        const toolbar=document.querySelector('.sapMTable > .sapMListHdrTBar').getBoundingClientRect();
        const columns=document.querySelector('.sapMListTblHeader').getBoundingClientRect();
        return {headerInTitle:!!title.querySelector('.sapFDynamicPageHeader'),titleBottom:title.getBoundingClientRect().bottom,toolbarTop:toolbar.top,toolbarBottom:toolbar.bottom,columnsTop:columns.top};
      })()`)
      assert.equal(pinnedTable.headerInTitle, true, 'pinned header belongs to the fixed title area')
      assert.ok(Math.abs(pinnedTable.toolbarTop - pinnedTable.titleBottom) < 1, `pinned header must not cover Products: ${JSON.stringify(pinnedTable)}`)
      assert.ok(Math.abs(pinnedTable.columnsTop - pinnedTable.toolbarBottom) < 1, 'pinned table column headers remain below Products')
    }
  }
  assert.deepEqual(errors, [])
  const shot = await client.Page.captureScreenshot({ format: 'png' })
  await writeFile('/private/tmp/dynamic-page-scroll-result.png', Buffer.from(shot.data, 'base64'))
}
finally {
  await client?.close()
  browser.kill()
  await delay(300)
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}
