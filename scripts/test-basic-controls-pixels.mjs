import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const scrollContainerOnly = process.env.UI5_PIXEL_SCROLL_CONTAINER_ONLY === '1' || process.argv.includes('--scroll-container-only')
const listGroupOnly = process.env.UI5_PIXEL_LIST_GROUP_ONLY === '1' || process.argv.includes('--list-base-only')
const displayListItemOnly = listGroupOnly || process.env.UI5_PIXEL_DISPLAY_LIST_ITEM_ONLY === '1' || process.argv.includes('--display-list-item-only')
const listBaseDensities = process.env.UI5_LIST_BASE_DENSITIES?.split(',') ?? ['cozy', 'compact']
const actionListItemOnly = process.env.UI5_PIXEL_ACTION_LIST_ITEM_ONLY === '1' || process.argv.includes('--action-list-item-only')
const groupHeaderListItemOnly = process.env.UI5_PIXEL_GROUP_HEADER_LIST_ITEM_ONLY === '1' || process.argv.includes('--group-header-list-item-only')
const customListItemOnly = process.env.UI5_PIXEL_CUSTOM_LIST_ITEM_ONLY === '1' || process.argv.includes('--custom-list-item-only')
const columnListItemOnly = process.env.UI5_PIXEL_COLUMN_LIST_ITEM_ONLY === '1' || process.argv.includes('--column-list-item-only')
const separatorOnly = process.env.UI5_PIXEL_SEPARATOR_ONLY === '1' || process.argv.includes('--separator-only')
const standardListItemOnly = process.env.UI5_PIXEL_STANDARD_LIST_ITEM_ONLY === '1' || process.argv.includes('--standard-list-item-only') || customListItemOnly || columnListItemOnly
const objectNumberOnly = process.env.UI5_PIXEL_OBJECT_NUMBER_ONLY === '1'
const objectStatusOnly = process.env.UI5_PIXEL_OBJECT_STATUS_ONLY === '1' || process.argv.includes('--object-status-only')
const linkOnly = process.env.UI5_PIXEL_LINK_ONLY === '1' || process.argv.includes('--link-only')
const busyIndicatorOnly = process.env.UI5_PIXEL_BUSY_INDICATOR_ONLY === '1'
const draftIndicatorOnly = process.env.UI5_PIXEL_DRAFT_INDICATOR_ONLY === '1'
const progressIndicatorOnly = process.env.UI5_PIXEL_PROGRESS_INDICATOR_ONLY === '1'
const imageOnly = process.argv.includes('--image-only')
const imageContentOnly = process.env.UI5_PIXEL_IMAGE_CONTENT_ONLY === '1' || process.argv.includes('--image-content-only') || imageOnly
const newsContentOnly = process.env.UI5_PIXEL_NEWS_CONTENT_ONLY === '1' || process.argv.includes('--news-content-only')
const feedContentOnly = process.env.UI5_PIXEL_FEED_CONTENT_ONLY === '1' || process.argv.includes('--feed-content-only')
const tileContentOnly = process.env.UI5_PIXEL_TILE_CONTENT_ONLY === '1' || process.argv.includes('--tile-content-only')
const labelOnly = process.env.UI5_PIXEL_LABEL_ONLY === '1' || process.argv.includes('--label-only') || displayListItemOnly || actionListItemOnly || groupHeaderListItemOnly
const labelComponent = labelOnly ? await fetch(new URL('/packages/ui5-vue/src/Ui5Label.vue', storybookUrl)).then(response => response.text()) : ''
const labelVueRuntimeImport = labelComponent.match(/from "([^"]+\/vue\.js(?:\?[^"]*)?)"/)?.[1]
if (labelOnly && !labelVueRuntimeImport)
  throw new Error('Could not resolve Vue runtime from the active Storybook Vite transform.')
const labelVuePage = labelOnly ? `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#mount{position:absolute;left:24px;top:24px}</style></head><body class="sapUiBody"><div id="mount"></div><script type="module">import {createApp} from ${JSON.stringify(labelVueRuntimeImport)};import Ui5Label from '/packages/ui5-vue/src/Ui5Label.vue';import '/packages/ui5-vue/src/style.css';let app;window.renderVueLabel=(state,density)=>{document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(app)app.unmount();const {parentWidth,...props}=state;document.getElementById('mount').style.width=parentWidth||'';app=createApp(Ui5Label,props);app.mount('#mount')};</script></body></html>` : ''
const textOnly = process.env.UI5_PIXEL_TEXT_ONLY === '1' || process.argv.includes('--text-only')
const messageStripOnly = process.env.UI5_PIXEL_MESSAGE_STRIP_ONLY === '1' || process.argv.includes('--message-strip-only')
const vboxOnly = process.env.UI5_PIXEL_VBOX_ONLY === '1' || process.argv.includes('--vbox-only')
const hboxOnly = process.env.UI5_PIXEL_HBOX_ONLY === '1' || process.argv.includes('--hbox-only')
const objectAttributeOnly = process.env.UI5_PIXEL_OBJECT_ATTRIBUTE_ONLY === '1' || process.argv.includes('--object-attribute-only')
const objectIdentifierOnly = process.env.UI5_PIXEL_OBJECT_IDENTIFIER_ONLY === '1' || process.argv.includes('--object-identifier-only')
const objectMarkerOnly = process.env.UI5_PIXEL_OBJECT_MARKER_ONLY === '1' || process.argv.includes('--object-marker-only')
const segmentedButtonOnly = process.env.UI5_PIXEL_SEGMENTED_BUTTON_ONLY === '1' || process.argv.includes('--segmented-button-only')
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const states = [
  { name: 'basic', level: 'H2', titleStyle: 'Auto', text: 'Products' },
  { name: 'auto-level', level: 'Auto', titleStyle: 'H3', text: 'Products' },
  { name: 'wrapping', level: 'H2', titleStyle: 'Auto', width: '14rem', wrapping: true, text: 'A longer title that wraps onto multiple lines' },
  { name: 'right-to-left', level: 'H2', titleStyle: 'Auto', textDirection: 'RTL', text: 'عنوان الصفحة' },
]
const segmentedButtonStates = [
  { name: 'equal-sized', story: 'basic', props: { selectedKey: 'week', contentMode: 'EqualSized', items: [{ key: 'day', text: 'Day' }, { key: 'week', text: 'Week' }, { key: 'month', text: 'Month' }] } },
  { name: 'content-fit', story: 'content-fit', props: { selectedKey: 'day', contentMode: 'ContentFit', items: [{ key: 'day', text: 'Day' }, { key: 'week', text: 'Week' }, { key: 'month', text: 'Month' }] } },
  { name: 'icons', story: 'icons', props: { selectedKey: 'grid', items: [{ key: 'grid', icon: 'sap-icon://table-view', tooltip: 'Grid view' }, { key: 'chart', icon: 'sap-icon://bar-chart', tooltip: 'Chart view' }] } },
  { name: 'disabled', story: 'disabled', props: { selectedKey: 'week', enabled: false, items: [{ key: 'day', text: 'Day' }, { key: 'week', text: 'Week' }, { key: 'month', text: 'Month' }] } },
]
const failures = []

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}.spacer-example,.toolbar-separator-example{display:flex;width:24rem;align-items:center;border:1px solid var(--sapToolbar_BorderColor);padding:.5rem}#separator-slot{display:contents}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){window.renderTitle=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.title)window.title.destroy();window.title=new sap.m.Title({id:'sap-title-reference',...state});window.title.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderImage=function(mode,density,focusable,source,lazyLoading,useMap,style,className,direction,lightBox){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  document.documentElement.dir=direction||'ltr';document.body.dir=direction||'ltr';
  if(window.sapImage){window.sapImage.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const settings={id:'sap-image-reference',src:source||'${storybookUrl}/pwa-192x192.png',width:'96px',height:'64px',decorative:false,alt:'World map',mode,lazyLoading:Boolean(lazyLoading),useMap:useMap||null};if(focusable)settings.press=function(){};if(lightBox)settings.detailBox=new sap.m.LightBox();
  window.sapImage=new sap.m.Image(settings);
  window.sapImage.placeAt('mount');sap.ui.getCore().applyChanges();if(className)window.sapImage.addStyleClass(className);Object.assign(window.sapImage.getDomRef().style,style||{});};
window.renderLightBox=function(density,source){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  document.documentElement.dir='ltr';document.body.dir='ltr';
  if(window.sapLightBox){window.sapLightBox.close();window.sapLightBox.destroy();}document.getElementById('mount').innerHTML='';
  const item=new sap.m.LightBoxItem({imageSrc:source,title:'World map',subtitle:'Image preview',alt:'World map'});
  window.sapLightBox=new sap.m.LightBox({imageContent:[item]});window.sapLightBox.open();};
window.renderSpacer=function(width,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.spacer)window.spacer.destroy();document.getElementById('mount').innerHTML='<div id="spacer-example" class="spacer-example"><span>Start</span><span id="spacer-end">End</span></div>';
  window.spacer=new sap.m.ToolbarSpacer({id:'sap-spacer-reference',width:width||''});window.spacer.placeAt('mount');sap.ui.getCore().applyChanges();
  const wrapper=document.getElementById('spacer-example');wrapper.insertBefore(window.spacer.getDomRef(),document.getElementById('spacer-end'));};
window.renderSeparator=function(overflow,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.separator)window.separator.destroy();const display=overflow?'block':'flex',child=overflow?' style="display:block"':'';
  document.getElementById('mount').innerHTML='<div id="toolbar-separator-example" class="toolbar-separator-example" style="display:'+display+'"><span'+child+'>Start</span><span id="separator-slot"></span><span id="separator-end"'+child+'>End</span></div>';
  window.separator=new sap.m.ToolbarSeparator({id:'sap-toolbar-separator-reference'});window.separator.placeAt('separator-slot');sap.ui.getCore().applyChanges();
  if(overflow)window.separator.addStyleClass('sapMTBSeparatorOverflowToolbar');
};
window.renderTileAttribute=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.tileAttribute){window.tileAttribute.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='<div id="tile-attribute-example" class="sapMATC" style="width:14rem"><div class="sapMContainer"><span id="tile-attribute-end"></span></div></div>';
  const settings={id:'sap-tile-attribute-reference',label:state.label,key:state.attributeKey};
  if(state.contentConfig)settings.contentConfig=new sap.m.ContentConfig(state.contentConfig);
  window.tileAttribute=new sap.m.TileAttribute(settings);window.tileAttribute.placeAt('mount');sap.ui.getCore().applyChanges();
  const container=document.querySelector('#tile-attribute-example .sapMContainer');container.insertBefore(window.tileAttribute.getDomRef(),document.getElementById('tile-attribute-end'));};
window.renderObjectNumber=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.objectNumber){window.objectNumber.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='<span id="object-number-wrapper" style="display:inline-block"></span>';
  window.objectNumber=new sap.m.ObjectNumber({id:'sap-object-number-reference',number:'1,234.56',unit:'EUR',...state});window.objectNumber.placeAt('mount');sap.ui.getCore().applyChanges();document.getElementById('object-number-wrapper').appendChild(window.objectNumber.getDomRef());};
window.renderObjectAttribute=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.objectAttribute){window.objectAttribute.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.objectAttribute=new sap.m.ObjectAttribute({id:'sap-object-attribute-reference',...state});window.objectAttribute.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderDisplayListItem=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.displayListGroup){window.displayListGroup.destroy();window.displayListGroup=null;sap.ui.getCore().applyChanges();}
  if(window.displayList){window.displayList.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.displayListRun=(window.displayListRun||0)+1;const run=window.displayListRun;
  const {containerWidth,...itemProps}=state;
  window.displayList=new sap.m.List({id:'sap-display-list-reference-'+run,width:containerWidth||'24rem',showUnread:true,items:[new sap.m.DisplayListItem({id:'sap-display-list-item-reference-'+run,...itemProps})]});
  window.displayList.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderDisplayListGroup=function(density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.displayList){window.displayList.destroy();window.displayList=null;}
  if(window.displayListGroup){window.displayListGroup.destroy();window.displayListGroup=null;}
  if(window.boundList){window.boundList.destroy();window.boundList=null;}
  sap.ui.getCore().applyChanges();document.getElementById('mount').innerHTML='';
  window.displayListGroup=new sap.m.List({id:'sap-display-list-group-reference',width:'24rem',showNoData:true});
  window.displayListGroup.addItem(new sap.m.DisplayListItem({id:'sap-display-list-customer-reference',label:'Customer',value:'Northwind Traders'}));
  window.displayListGroup.addItem(new sap.m.DisplayListItem({id:'sap-display-list-supplier-reference',label:'Supplier',value:'Cedar'}));
  window.displayListGroup.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderBoundList=function(density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.displayList){window.displayList.destroy();window.displayList=null;}
  if(window.displayListGroup){window.displayListGroup.destroy();window.displayListGroup=null;}
  if(window.boundList){window.boundList.destroy();window.boundList=null;}
  sap.ui.getCore().applyChanges();document.getElementById('mount').innerHTML='';
  window.boundList=new sap.m.List({id:'sap-bound-list-reference',width:'24rem',headerText:'Products',items:[
    new sap.m.StandardListItem({id:'sap-bound-list-notebook',title:'Notebook Basic 15',description:'Computer system'}),
    new sap.m.StandardListItem({id:'sap-bound-list-comfort',title:'Comfort Easy',description:'Recreation'}),
    new sap.m.StandardListItem({id:'sap-bound-list-screen',title:'Ergo Screen',description:'Flat screen monitor'}),
  ]});
  window.boundList.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderActionListItem=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.actionList){window.actionList.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  var item=new sap.m.ActionListItem({id:'sap-action-list-item-reference',...state.props});
  if(state.actions)item.addAction(new sap.m.ListItemAction({type:sap.m.ListItemActionType.Custom,text:'More actions',icon:'sap-icon://overflow'}));
  window.actionList=new sap.m.List({id:'sap-action-list-reference',width:'24rem',showUnread:Boolean(state.props.unread),itemActionCount:state.actions?1:-1,items:[item]});
  window.actionList.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderGroupHeaderListItem=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.groupHeaderList){window.groupHeaderList.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.groupHeaderList=new sap.m.List({id:'sap-group-header-list-reference',width:'24rem',items:[new sap.m.GroupHeaderListItem({id:'sap-group-header-list-item-reference',...state})]});
  window.groupHeaderList.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderStandardListItem=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.standardList){window.standardList.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.standardList=new sap.m.List({id:'sap-standard-list-reference',width:'24rem',showUnread:true,items:[new sap.m.StandardListItem({id:'sap-standard-list-item-reference',...state})]});
  window.standardList.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderCustomListItem=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.customList){window.customList.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const {contentText,...settings}=state;window.customList=new sap.m.List({id:'sap-custom-list-reference',width:'24rem',showUnread:true,items:[new sap.m.CustomListItem({id:'sap-custom-list-item-reference',...settings,content:[new sap.m.Text({text:contentText})]})]});
  window.customList.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderColumnListItem=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.columnListTable){window.columnListTable.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const columns=[new sap.m.Column({width:'50%',header:new sap.m.Text({text:'Product'})}),new sap.m.Column({width:'50%',header:new sap.m.Text({text:'Price'})})];
  window.columnListTable=new sap.m.Table({id:'sap-column-list-table-reference',width:'36rem',columns,items:[new sap.m.ColumnListItem({id:'sap-column-list-item-reference',...state,cells:[new sap.m.Text({text:'Laptop'}),new sap.m.Text({text:'$ 1,299'})]})]});
  window.columnListTable.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderObjectIdentifier=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.objectIdentifier){window.objectIdentifier.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.objectIdentifier=new sap.m.ObjectIdentifier({id:'sap-object-identifier-reference',...state});window.objectIdentifier.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderObjectMarker=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.objectMarker){window.objectMarker.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.objectMarker=new sap.m.ObjectMarker({id:'sap-object-marker-reference',...state});window.objectMarker.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderObjectStatus=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.objectStatus){window.objectStatus.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.objectStatus=new sap.m.ObjectStatus({id:'sap-object-status-reference',text:'Available',state:'Success',...state});window.objectStatus.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderLink=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.link){window.link.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.link=new sap.m.Link({id:'sap-link-reference',text:'Open details',href:'https://example.com',...state});window.link.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderBusyIndicator=function(settings,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  document.documentElement.dir=settings.dir||'ltr';document.body.dir=settings.dir||'ltr';
  if(window.busyIndicator){window.busyIndicator.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.busyIndicator=new sap.m.BusyIndicator({id:'sap-busy-indicator-reference',...settings.props});window.busyIndicator.placeAt('mount');sap.ui.getCore().applyChanges();
  if(settings.className)window.busyIndicator.addStyleClass(settings.className);
  if(settings.style)Object.assign(window.busyIndicator.getDomRef().style,settings.style);};
window.renderDraftIndicator=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.draftIndicator){window.draftIndicator.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.draftIndicator=new sap.m.DraftIndicator({id:'sap-draft-indicator-reference',minDisplayTime:10000});window.draftIndicator.placeAt('mount');sap.ui.getCore().applyChanges();
  if(state!=='Clear')window.draftIndicator.setState(state);};
window.renderProgressIndicator=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.progressIndicator){window.progressIndicator.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.progressIndicator=new sap.m.ProgressIndicator({id:'sap-progress-indicator-reference',width:'20rem',displayAnimation:false,...state});window.progressIndicator.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderImageContent=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.imageContent){window.imageContent.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.imageContent=new sap.m.ImageContent({id:'sap-image-content-reference',...state});window.imageContent.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderNewsContent=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.newsContent){window.newsContent.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.newsContent=new sap.m.NewsContent({id:'sap-news-content-reference',...state});window.newsContent.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderScrollContainer=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.scrollContainer){window.scrollContainer.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const {consumerOverride,...settings}=state;const HTML=sap.ui.requireSync('sap/ui/core/HTML');const content=new HTML({content:'<div style="width:800px;height:400px;padding:16px">Scrollable content</div>'});
  window.scrollContainer=new sap.m.ScrollContainer({id:'sap-scroll-container-reference',content:[content],...settings});window.scrollContainer.placeAt('mount');sap.ui.getCore().applyChanges();
  if(consumerOverride){const root=window.scrollContainer.getDomRef();root.classList.add('consumer-responsive-scroll');root.style.cssText='width:min(24rem, calc(100vw - 48px));height:10rem;border-radius:8px;outline:2px solid rgb(0, 100, 217)'}};
window.renderSegmentedButton=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.segmentedButton){window.segmentedButton.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const settings={...state,items:state.items.map(item=>new sap.m.SegmentedButtonItem(item))};
  window.segmentedButton=new sap.m.SegmentedButton({id:'sap-segmented-button-reference',...settings});window.segmentedButton.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderFeedContent=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.feedContent){window.feedContent.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const settings={...state};if(settings.interactive){delete settings.interactive;settings.press=function(){}};
  window.feedContent=new sap.m.FeedContent({id:'sap-feed-content-reference',...settings});window.feedContent.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderTileContent=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.tileContentParent){window.tileContentParent.destroy();window.tileContentParent=null;}else if(window.tileContent){window.tileContent.destroy();}window.tileContent=null;sap.ui.getCore().applyChanges();document.getElementById('mount').innerHTML='';
  const settings={id:'sap-tile-content-reference',footer:state.footer,unit:state.unit,footerColor:state.footerColor,frameType:state.frameType,state:state.state,priority:state.priority,priorityText:state.priorityText};
  settings.content=new sap.m.Text({text:state.contentText});window.tileContent=new sap.m.TileContent(settings);
  if(state.mode==='ActionMode'){window.tileContentParent=new sap.m.GenericTile({id:'sap-tile-content-parent-reference',mode:'ActionMode',frameType:state.parentFrameType,tileContent:[window.tileContent]});window.tileContentParent.placeAt('mount');}
  else window.tileContent.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderLabel=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.label){window.label.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const {parentWidth,...settings}=state;document.getElementById('mount').style.width=parentWidth||'';
  window.label=new sap.m.Label({id:'sap-label-reference',...settings});
  if(Object.prototype.hasOwnProperty.call(state,'highlightAccKeysRef'))window.label.setProperty('highlightAccKeysRef',state.highlightAccKeysRef);
  window.label.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderText=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.text){window.text.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.text=new sap.m.Text({id:'sap-text-reference',...state});window.text.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderMessageStrip=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.messageStrip){window.messageStrip.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  const settings={...state};if(settings.link)settings.link=new sap.m.Link(settings.link);
  window.messageStrip=new sap.m.MessageStrip({id:'sap-message-strip-reference',...settings});window.messageStrip.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderVBox=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.vbox){window.vbox.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.vbox=new sap.m.VBox({id:'sap-vbox-reference',width:'12rem',...state});
  window.vbox.addItem(new sap.m.Text({text:'First item'}));window.vbox.addItem(new sap.m.Text({text:'Second item'}));
  window.vbox.placeAt('mount');sap.ui.getCore().applyChanges();};
window.renderHBox=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  if(window.hbox){window.hbox.destroy();sap.ui.getCore().applyChanges();}document.getElementById('mount').innerHTML='';
  window.hbox=new sap.m.HBox({id:'sap-hbox-reference',width:'12rem',...state});
  window.hbox.addItem(new sap.m.Text({text:'First item'}));window.hbox.addItem(new sap.m.Text({text:'Second item'}));
  window.hbox.placeAt('mount');sap.ui.getCore().applyChanges();};
window.sapTitlePixelReferenceReady=true;});
</script></body></html>`

async function waitFor(callback, description, timeout = 45000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}
async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}
async function forcePseudoState(client, selector, forcedPseudoClasses) {
  await client.DOM.enable()
  await client.CSS.enable()
  const { root } = await client.DOM.getDocument()
  const { nodeId } = await client.DOM.querySelector({ nodeId: root.nodeId, selector })
  if (!nodeId)
    throw new Error(`Cannot force ${forcedPseudoClasses.join(',')} state for ${selector}`)
  await client.CSS.forcePseudoState({ nodeId, forcedPseudoClasses })
}
async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, `document.location.href === ${JSON.stringify(url)}`), `navigation to ${url}`)
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page ${url}`)
  await evaluate(client, 'document.documentElement.style.overflowY = "scroll"')
}
async function touchScrollOffsets(client, selector) {
  const swipe = async (axis) => {
    const point = await evaluate(client, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');el.scrollTo(0,0);const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
    const start = { x: point.x, y: point.y, id: 1 }
    await client.Input.dispatchTouchEvent({ type: 'touchStart', touchPoints: [start] })
    for (let step = 1; step <= 5; step++) {
      const move = { ...start, [axis === 'vertical' ? 'y' : 'x']: point[axis === 'vertical' ? 'y' : 'x'] - step * 24 }
      await client.Input.dispatchTouchEvent({ type: 'touchMove', touchPoints: [move] })
      await delay(20)
    }
    await client.Input.dispatchTouchEvent({ type: 'touchEnd', touchPoints: [] })
    await delay(150)
    return evaluate(client, `(() => {const el=document.querySelector(${JSON.stringify(selector)});return {left:el.scrollLeft,top:el.scrollTop}})()`)
  }
  return { horizontal: await swipe('horizontal'), vertical: await swipe('vertical') }
}
async function capture(client, selector = '.sapMTitle') {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const data = await evaluate(client, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const r=el.getBoundingClientRect(),s=getComputedStyle(el),inner=el.querySelector('.sapUiSelectable'),spacer=el.querySelector('.sapMTBSpacer'),sr=spacer?.getBoundingClientRect(),ss=spacer&&getComputedStyle(spacer),separator=el.querySelector('.sapMTBSeparator'),qr=separator?.getBoundingClientRect(),qs=separator&&getComputedStyle(separator),label=el.querySelector('.sapMATCLabel'),value=el.querySelector('.sapMATCValue'),content=value?.firstElementChild,lr=label?.getBoundingClientRect(),vr=value?.getBoundingClientRect(),cr=content?.getBoundingClientRect(),ls=label&&getComputedStyle(label),vs=value&&getComputedStyle(value),cs=content&&getComputedStyle(content);const rules=[];const collect=(list,href)=>{for(const rule of list){if(rule.selectorText&&rule.selectorText.includes('sapMTBSeparator')){try{if(separator?.matches(rule.selectorText))rules.push({href,css:rule.cssText})}catch{}}if(rule.cssRules)collect(rule.cssRules,href)}};for(const sheet of document.styleSheets){try{collect(sheet.cssRules,sheet.href)}catch{}}return {viewport:{innerWidth,rootClientWidth:document.documentElement.clientWidth,rootScrollWidth:document.documentElement.scrollWidth,bodyClientWidth:document.body.clientWidth,bodyHeight:document.body.getBoundingClientRect().height},text:el.textContent,x:r.x,y:r.y,width:r.width,height:r.height,rootClass:el.className,parentClass:el.parentElement?.className,htmlClass:document.documentElement.className,hover:el.matches(':hover'),hoverSelector:el.matches('html.sap-desktop .sapMList .sapMLIB.sapMALI:hover:not(.sapMLIBActive)>.sapMLIBContent'),style:{fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,backgroundColor:s.backgroundColor,whiteSpace:s.whiteSpace,textOverflow:s.textOverflow,border:s.border,padding:s.padding,display:s.display,computedHeight:s.height,boxSizing:s.boxSizing,rootFontSize:getComputedStyle(document.documentElement).fontSize},children:[...el.children].map(child=>({className:child.className,text:child.textContent,x:child.getBoundingClientRect().x,y:child.getBoundingClientRect().y,height:child.getBoundingClientRect().height,backgroundColor:getComputedStyle(child).backgroundColor,computedHeight:getComputedStyle(child).height,childStyles:[...child.children].map(n=>({className:n.className,text:n.textContent,x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y,height:n.getBoundingClientRect().height,fontFamily:getComputedStyle(n).fontFamily,fontSize:getComputedStyle(n).fontSize,lineHeight:getComputedStyle(n).lineHeight,color:getComputedStyle(n).color,fontWeight:getComputedStyle(n).fontWeight,letterSpacing:getComputedStyle(n).letterSpacing,whiteSpace:getComputedStyle(n).whiteSpace,margin:getComputedStyle(n).margin}))})),dir:inner?.getAttribute('dir'),spacer:spacer&&{x:sr.x,width:sr.width,height:sr.height,className:spacer.className,flex:ss.flex},separator:separator&&{x:qr.x,y:qr.y,width:qr.width,height:qr.height,className:separator.className,margin:qs.margin,background:qs.background,widthCss:qs.widthCss,heightCss:qs.heightCss,rootClasses:document.documentElement.className,bodyClasses:document.body.className,parentClass:separator.parentElement.className,rootFontSize:getComputedStyle(document.documentElement).fontSize,direction:qs.direction,rules},tileAttribute:label&&{label:{x:lr.x,y:lr.y,width:lr.width,height:lr.height,text:label.textContent,style:{fontSize:ls.fontSize,lineHeight:ls.lineHeight,color:ls.color}},value:{x:vr.x,y:vr.y,width:vr.width,height:vr.height,text:value.textContent,style:{fontSize:vs.fontSize,lineHeight:vs.lineHeight,color:vs.color}},content:content&&{tag:content.tagName,className:content.className,text:content.textContent,x:cr.x,y:cr.y,width:cr.width,height:cr.height,style:{fontFamily:cs.fontFamily,fontSize:cs.fontSize,lineHeight:cs.lineHeight,color:cs.color,textDecoration:cs.textDecoration,whiteSpace:cs.whiteSpace}}}}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  // Preserve the control's subpixel origin so SAP and Vue captures align even
  // when their surrounding story layouts place them at different viewport offsets.
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  const html = await evaluate(client, `document.querySelector(${JSON.stringify(selector)})?.outerHTML ?? ''`)
  return { ...data, html, png: Buffer.from(shot.data, 'base64') }
}
async function captureViewport(client) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const viewportInfo = await evaluate(client, `(() => {const describe=selector=>{const el=document.querySelector(selector);if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {x:r.x,y:r.y,width:r.width,height:r.height,position:s.position,background:s.backgroundColor,opacity:s.opacity,boxShadow:s.boxShadow,transform:s.transform}};return {width:innerWidth,height:innerHeight,body:{width:document.body.getBoundingClientRect().width,height:document.body.getBoundingClientRect().height,background:getComputedStyle(document.body).backgroundColor},html:{width:document.documentElement.clientWidth,height:document.documentElement.clientHeight},popup:describe('.sapMLightBox'),overlay:describe('.sapMLightBoxOverlay'),blockLayer:describe('.sapUiBLy')}})()`)
  // Popup images can be omitted from Edge's page-surface capture; capture the composed viewport.
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: false, captureBeyondViewport: true, clip: { x: 0, y: 0, width: viewportInfo.width, height: viewportInfo.height, scale: 1 } })
  return { ...viewportInfo, png: Buffer.from(shot.data, 'base64') }
}
async function captureObjectIdentifierIcons(client) {
  return evaluate(client, `(() => {const root=document.querySelector('.sapMObjectIdentifier'),area=root?.querySelector('.sapMObjectIdentifierIcons'),item=area?.firstElementChild,icon=item?.firstElementChild;const describe=el=>{if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {tag:el.tagName,className:el.className,x:r.x,y:r.y,width:r.width,height:r.height,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,verticalAlign:s.verticalAlign,display:s.display,padding:s.padding,margin:s.margin,beforeContent:getComputedStyle(el,'::before').content}};return {area:describe(area),item:describe(item),icon:describe(icon),topRow:describe(root?.querySelector('.sapMObjectIdentifierTopRow'))}})()`)
}
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-title-pixels-'))
const profile = join(tempRoot, 'edge-profile')
let edge, client, server
try {
  server = (await import('node:http')).createServer(async (request, response) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname
    if (pathname === '/' || pathname === '/reference.html' || (labelOnly && pathname === '/vue.html')) {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end(pathname === '/vue.html' ? labelVuePage : referenceHtml)
      return
    }
    if (labelOnly) {
      try {
        const upstream = await fetch(new URL(request.url || '/', storybookUrl))
        const headers = new Headers(upstream.headers)
        headers.delete('content-encoding')
        headers.delete('content-length')
        response.writeHead(upstream.status, Object.fromEntries(headers))
        response.end(Buffer.from(await upstream.arrayBuffer()))
      }
      catch (error) {
        response.writeHead(502, { 'content-type': 'text/plain' })
        response.end(String(error))
      }
      return
    }
    response.writeHead(404)
    response.end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', '--lang=en-US', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    if (!existsSync(portFile))
      return false
    const value = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(value) && value > 0 ? value : false
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'warning' || type === 'error') {
      const message = args.map(arg => arg.value ?? arg.description ?? '').join(' ')
      if (message)
        process.stderr.write(`[Edge ${type}] ${message}\n`)
    }
  })
  await client.Page.setDeviceMetricsOverride(viewport)
  await navigate(client, `http://127.0.0.1:${server.address().port}/`)
  await waitFor(() => evaluate(client, 'window.sapTitlePixelReferenceReady === true'), 'SAPUI5 1.153 Title bootstrap')
  const referenceCaptures = new Map()
  let referenceTouchScroll = null
  if (segmentedButtonOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of segmentedButtonStates) {
        await evaluate(client, `renderSegmentedButton(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMSegB .sapMSegBBtnInner"))'), `SAP SegmentedButton ${state.name}`)
        referenceCaptures.set(`${density}/segmented-button-${state.name}`, await capture(client, '.sapMSegB'))
      }
    }
  }
  const tileAttributeStates = [
    { name: 'text-value', label: 'Revenue', attributeKey: 1, contentConfig: { type: 'Text', text: '$ 125,000' } },
    { name: 'link-value', label: 'Details', attributeKey: 2, contentConfig: { type: 'Link', text: 'View details', href: '#details' } },
    { name: 'without-label', label: null, attributeKey: 3, contentConfig: { type: 'Text', text: 'Available' } },
  ]
  if (!objectNumberOnly && !objectStatusOnly && !linkOnly && !busyIndicatorOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly && !separatorOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of states) {
        await evaluate(client, `renderTitle(${JSON.stringify(state)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, `(() => {const title=document.querySelector('.sapMTitle');return title&&getComputedStyle(title).fontFamily.includes('72')})()`), 'SAP Title theme CSS')
        referenceCaptures.set(`${density}/${state.name}`, await capture(client))
      }
    }
    for (const density of ['cozy', 'compact']) {
      for (const state of [{ name: 'flexible', width: '' }, { name: 'fixed-width', width: '4rem' }]) {
        await evaluate(client, `renderSpacer(${JSON.stringify(state.width)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/spacer-${state.name}`, await capture(client, '.spacer-example'))
      }
    }
    for (const density of ['cozy', 'compact']) {
      for (const state of [{ name: 'basic', overflow: false }, { name: 'overflow-toolbar', overflow: true }]) {
        await evaluate(client, `renderSeparator(${JSON.stringify(state.overflow)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, '(() => {const root=document.querySelector(".sapMTBSeparator");return root&&getComputedStyle(document.querySelector(".toolbar-separator-example")).fontFamily.includes("72")})()'), `SAP ToolbarSeparator ${state.name}`)
        referenceCaptures.set(`${density}/separator-${state.name}`, await capture(client, '.toolbar-separator-example'))
      }
    }
    for (const density of ['cozy', 'compact']) {
      for (const state of tileAttributeStates) {
        await evaluate(client, `renderTileAttribute(${JSON.stringify(state)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/tile-attribute-${state.name}`, await capture(client, '.sapMElementWrapper'))
      }
    }
  }
  if (separatorOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of [{ name: 'basic', overflow: false }, { name: 'overflow-toolbar', overflow: true }]) {
        await evaluate(client, `renderSeparator(${JSON.stringify(state.overflow)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, '(() => {const root=document.querySelector(".sapMTBSeparator");return root&&getComputedStyle(document.querySelector(".toolbar-separator-example")).fontFamily.includes("72")})()'), `SAP ToolbarSeparator ${state.name}`)
        referenceCaptures.set(`${density}/separator-${state.name}`, await capture(client, '.toolbar-separator-example'))
      }
    }
  }
  const objectAttributeStates = [
    { name: 'basic', story: 'basic', props: { title: 'Customer', text: 'Northwind Traders' } },
    { name: 'active', story: 'active', props: { title: 'Customer', text: 'Northwind Traders', active: true, ariaHasPopup: 'Dialog' } },
    { name: 'text-only', story: 'text-only', props: { title: null, text: 'Northwind Traders', active: true, reactiveAreaMode: 'Overlay' } },
  ]
  if (objectAttributeOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectAttributeStates) {
        await evaluate(client, `renderObjectAttribute(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectAttributeDiv"))'), `SAP ObjectAttribute ${state.name}`)
        referenceCaptures.set(`${density}/object-attribute-${state.name}`, await capture(client, '.sapMObjectAttributeDiv'))
      }
    }
  }
  const objectIdentifierStates = [
    { name: 'basic', story: 'basic', props: { title: 'Notebook Basic 15', text: 'HT-1000' } },
    { name: 'active', story: 'active-title', props: { title: 'Notebook Basic 15', text: 'HT-1000', titleActive: true } },
    { name: 'badges', story: 'with-badges', props: { title: 'Notebook Basic 15', text: 'HT-1000', badgeAttachments: true, badgeNotes: true, badgePeople: true } },
    { name: 'title-only', story: 'title-only', props: { title: 'Notebook Basic 15', text: '' } },
  ]
  if (objectIdentifierOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectIdentifierStates) {
        await evaluate(client, `renderObjectIdentifier(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectIdentifier"))'), `SAP ObjectIdentifier ${state.name}`)
        const captured = await capture(client, '.sapMObjectIdentifier')
        captured.icons = state.name === 'badges' ? await captureObjectIdentifierIcons(client) : undefined
        referenceCaptures.set(`${density}/object-identifier-${state.name}`, captured)
      }
    }
  }
  const objectMarkerStates = [
    { name: 'basic', story: 'basic', expectedText: 'Locked', props: { type: 'Locked' } },
    { name: 'flagged', story: 'flagged', props: { type: 'Flagged' } },
    { name: 'named-lock', story: 'named-lock', expectedText: 'Locked by Alex Morgan', props: { type: 'LockedBy', additionalInfo: 'Alex Morgan' } },
    { name: 'draft-text', story: 'draft', expectedText: 'Draft', props: { type: 'Draft' } },
    { name: 'icon-and-text', story: 'icon-and-text', expectedText: 'Unsaved Changes', props: { type: 'Unsaved', visibility: 'IconAndText' } },
  ]
  if (objectMarkerOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectMarkerStates) {
        await evaluate(client, `renderObjectMarker(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectMarker"))'), `SAP ObjectMarker ${state.name}`)
        referenceCaptures.set(`${density}/object-marker-${state.name}`, await capture(client, '.sapMObjectMarker'))
      }
    }
  }
  // The hosted SAP reference below is 1.153; Currency/Unit display modes need a 1.154 reference.
  const objectNumberStates = [
    { name: 'default', props: {} },
    { name: 'error', props: { state: 'Error' } },
    { name: 'warning', props: { state: 'Warning' } },
    { name: 'information', props: { state: 'Information' } },
    { name: 'inverted', props: { state: 'Success', inverted: true } },
    { name: 'active', props: { active: true } },
    { name: 'empty-indicator', props: { number: null, unit: null, emptyIndicatorMode: 'On' } },
    { name: 'right-to-left', props: { textDirection: 'RTL' } },
  ]
  if (objectNumberOnly) {
    await evaluate(client, `renderTitle(${JSON.stringify(states[0])},'cozy')`)
    await waitFor(() => evaluate(client, `(() => {const title=document.querySelector('.sapMTitle');return title&&getComputedStyle(title).fontFamily.includes('72')})()`), 'SAPUI5 theme CSS before ObjectNumber reference')
  }
  if (!objectStatusOnly && !linkOnly && !busyIndicatorOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectNumberStates) {
        await evaluate(client, `renderObjectNumber(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, '(() => {const number=document.querySelector(".sapMObjectNumber");return number&&getComputedStyle(number).fontFamily.includes("72")})()'), 'SAP ObjectNumber theme CSS')
        referenceCaptures.set(`${density}/object-number-${state.name}`, await capture(client, '.sapMObjectNumber'))
      }
    }
  }
  const objectStatusStates = [
    { name: 'success', story: 'success', props: {} },
    { name: 'error', story: 'error', props: { state: 'Error' } },
    { name: 'warning', story: 'warning', props: { state: 'Warning' } },
    { name: 'information', story: 'information', props: { state: 'Information' } },
    { name: 'indication-01', story: 'indication-01', props: { state: 'Indication01' } },
    { name: 'indication-02', story: 'indication-02', props: { state: 'Indication02' } },
    { name: 'indication-03', story: 'indication-03', props: { state: 'Indication03' } },
    { name: 'indication-04', story: 'indication-04', props: { state: 'Indication04' } },
    { name: 'indication-05', story: 'indication-05', props: { state: 'Indication05' } },
    { name: 'indication-06', story: 'indication-06', props: { state: 'Indication06' } },
    { name: 'indication-07', story: 'indication-07', props: { state: 'Indication07' } },
    { name: 'indication-08', story: 'indication-08', props: { state: 'Indication08' } },
    { name: 'indication-09', story: 'indication-09', props: { state: 'Indication09' } },
    { name: 'indication-10', story: 'indication-10', props: { state: 'Indication10' } },
    { name: 'indication-11', story: 'indication-11', props: { state: 'Indication11' } },
    { name: 'indication-12', story: 'indication-12', props: { state: 'Indication12' } },
    { name: 'indication-13', story: 'indication-13', props: { state: 'Indication13' } },
    { name: 'indication-14', story: 'indication-14', props: { state: 'Indication14' } },
    { name: 'indication-15', story: 'indication-15', props: { state: 'Indication15' } },
    { name: 'indication-16', story: 'indication-16', props: { state: 'Indication16' } },
    { name: 'indication-17', story: 'indication-17', props: { state: 'Indication17' } },
    { name: 'indication-18', story: 'indication-18', props: { state: 'Indication18' } },
    { name: 'indication-19', story: 'indication-19', props: { state: 'Indication19' } },
    { name: 'indication-20', story: 'indication-20', props: { state: 'Indication20' } },
    { name: 'inverted', story: 'inverted', props: { inverted: true } },
    { name: 'with-icon', story: 'with-icon', props: { icon: 'sap-icon://accept' } },
    { name: 'active', story: 'active', props: { active: true } },
    { name: 'with-title', story: 'with-title', props: { title: 'Stock' } },
    { name: 'right-to-left', story: 'right-to-left', props: { title: 'Stock', textDirection: 'RTL' } },
    { name: 'empty-indicator', story: 'empty-indicator', props: { text: '', state: 'None', emptyIndicatorMode: 'On' } },
  ]
  if (objectStatusOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectStatusStates) {
        await evaluate(client, `renderObjectStatus(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/object-status-${state.name}`, await capture(client, '.sapMObjStatus'))
      }
    }
  }
  const linkStates = [
    { name: 'default', story: 'default', props: {} },
    { name: 'subtle', story: 'subtle', props: { subtle: true } },
    { name: 'emphasized', story: 'emphasized', props: { emphasized: true } },
    { name: 'disabled', story: 'disabled', props: { enabled: false } },
    { name: 'right-to-left', story: 'right-to-left', props: { text: 'فتح التفاصيل', textDirection: 'RTL' } },
    { name: 'empty-indicator', story: 'empty-indicator', props: { text: '', emptyIndicatorMode: 'On' } },
    { name: 'icons', story: 'with-icons', props: { text: 'Open details', icon: 'sap-icon://sys-help', endIcon: 'sap-icon://slim-arrow-right' } },
    { name: 'wrapping', story: 'wrapping', props: { text: 'A long link that wraps when the available width is narrow', href: 'https://example.com', width: '8rem', wrapping: true } },
    { name: 'action', story: 'action', props: { text: 'Run action', href: null, accessibleRole: 'Button' } },
    { name: 'overlay', story: 'overlay', props: { reactiveAreaMode: 'Overlay' } },
    { name: 'focused', story: 'default', interaction: ['focus'] },
    { name: 'hover', story: 'default', interaction: ['hover'] },
    { name: 'pressed', story: 'default', interaction: ['active'] },
  ].filter(state => !process.env.UI5_LINK_STATE_ONLY || process.env.UI5_LINK_STATE_ONLY === state.name)
  if (!objectNumberOnly && !objectStatusOnly && !busyIndicatorOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of linkStates) {
        await evaluate(client, `renderLink(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        if (state.interaction)
          await forcePseudoState(client, '.sapMLnk', state.interaction)
        referenceCaptures.set(`${density}/link-${state.name}`, await capture(client, '.sapMLnk'))
      }
    }
  }
  const busyIndicatorStates = [
    { name: 'default', story: 'default', props: { text: 'Loading data' } },
    { name: 'without-text', story: 'without-text', props: { text: '' } },
    { name: 'custom-icon', story: 'custom-icon', props: { text: 'Loading data', customIcon: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 44 44%22%3E%3Ccircle cx=%2222%22 cy=%2222%22 r=%2218%22 fill=%22%230a6ed1%22/%3E%3C/svg%3E', customIconRotationSpeed: 0, customIconDensityAware: false, customIconWidth: '32px', customIconHeight: '28px' } },
    { name: 'long-text-rtl', story: 'long-text-rtl', dir: 'rtl', props: { text: 'Loading a large collection of records for the selected workspace', textDirection: 'RTL' } },
    { name: 'style-override', story: 'style-override', className: 'busy-indicator-visual-override', style: { padding: '4px', border: '1px solid rgb(10, 110, 209)' }, props: { text: 'Loading data' } },
  ]
  if (busyIndicatorOnly || (!objectNumberOnly && !objectStatusOnly && !linkOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly)) {
    for (const density of ['cozy', 'compact']) {
      for (const state of busyIndicatorStates) {
        await evaluate(client, `renderBusyIndicator(${JSON.stringify({ props: state.props, dir: state.dir, className: state.className, style: state.style })},${JSON.stringify(density)})`)
        if (!state.props.customIcon) {
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMBusyIndicatorBusyArea .sapUiLocalBusyIndicator"))'), 'SAP BusyIndicator animation')
          await evaluate(client, 'document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 500 })')
        }
        referenceCaptures.set(`${density}/busy-indicator-${state.name}`, await capture(client, '.sapMBusyIndicator'))
      }
    }
  }
  const draftIndicatorStates = [
    { name: 'clear', story: 'clear', state: 'Clear' },
    { name: 'saving', story: 'saving', state: 'Saving' },
    { name: 'saved', story: 'saved', state: 'Saved' },
  ]
  if (draftIndicatorOnly || (!objectNumberOnly && !objectStatusOnly && !linkOnly && !busyIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly)) {
    for (const density of ['cozy', 'compact']) {
      for (const state of draftIndicatorStates) {
        await evaluate(client, `renderDraftIndicator(${JSON.stringify(state.state)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMDraftIndicator .sapMLabel"))'), `SAP DraftIndicator ${state.name}`)
        await waitFor(() => evaluate(client, 'getComputedStyle(document.querySelector(".sapMDraftIndicator")).fontFamily.includes("72")'), 'SAP DraftIndicator Horizon CSS')
        if (state.state !== 'Clear')
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMDraftIndicator .sapMLabel")?.textContent)'), `SAP DraftIndicator text ${state.name}`)
        referenceCaptures.set(`${density}/draft-indicator-${state.name}`, await capture(client, '.sapMDraftIndicator'))
      }
    }
  }
  const progressIndicatorStates = [
    { name: 'default', story: 'default', props: { percentValue: 45, displayValue: '45%' } },
    { name: 'half', story: 'half', props: { percentValue: 50, displayValue: '50%' } },
    { name: 'success', story: 'success', props: { percentValue: 72, displayValue: '72%', state: 'Success' } },
    { name: 'warning', story: 'warning', props: { percentValue: 20, displayValue: '20%', state: 'Warning' } },
    { name: 'error', story: 'error', props: { percentValue: 80, displayValue: '80%', state: 'Error' } },
    { name: 'display-only', story: 'display-only', props: { percentValue: 40, displayValue: '40%', displayOnly: true } },
  ]
  if (progressIndicatorOnly || (!objectNumberOnly && !objectStatusOnly && !linkOnly && !busyIndicatorOnly && !draftIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly)) {
    for (const density of ['cozy', 'compact']) {
      for (const state of progressIndicatorStates) {
        await evaluate(client, `renderProgressIndicator(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, '(() => {const indicator=document.querySelector(".sapMPI");return indicator&&getComputedStyle(indicator).fontFamily.includes("72")})()'), 'SAP ProgressIndicator theme CSS')
        referenceCaptures.set(`${density}/progress-indicator-${state.name}`, await capture(client, '.sapMPI'))
      }
    }
  }
  const imageContentStates = [
    { name: 'icon', story: 'default', props: { src: 'sap-icon://world', description: 'World map' } },
    { name: 'image', story: 'data-image', props: { src: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2264%22 height=%2264%22%3E%3Crect width=%2264%22 height=%2264%22 fill=%22orange%22/%3E%3C/svg%3E', description: 'Orange square' } },
  ]
  const imageStates = [
    { name: 'image', story: 'default', mode: 'Image' },
    { name: 'focus', story: 'interactive', mode: 'Image', focusable: true },
    { name: 'lazy-map', story: 'lazy-map', mode: 'Image', lazyLoading: true, useMap: 'stores' },
    { name: 'background', story: 'background-mode', mode: 'Background' },
    { name: 'inline-svg', story: 'inline-svg', mode: 'InlineSvg', source: `${storybookUrl}/favicon.svg` },
    { name: 'lightbox', story: 'light-box', mode: 'Image', detailBox: true },
    { name: 'rtl-style-overrides', story: 'style-overrides', mode: 'Image', className: 'image-style-override', direction: 'rtl', style: { borderRadius: '12px', opacity: '0.72' } },
  ]
  if (imageOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of imageStates) {
        await evaluate(client, `renderImage(${JSON.stringify(state.mode)},${JSON.stringify(density)},${Boolean(state.focusable)},${JSON.stringify(state.source || null)},${Boolean(state.lazyLoading)},${JSON.stringify(state.useMap || null)},${JSON.stringify(state.style || null)},${JSON.stringify(state.className || null)},${JSON.stringify(state.direction || 'ltr')},${Boolean(state.detailBox)})`)
        const loaded = state.mode === 'InlineSvg'
          ? 'Boolean(document.querySelector("#sap-image-reference svg"))'
          : state.mode === 'Image'
            ? `document.querySelector("#sap-image-reference${state.detailBox ? '-inner' : ''}")?.complete && document.querySelector("#sap-image-reference${state.detailBox ? '-inner' : ''}")?.naturalWidth > 0`
            : 'window.sapImage?._oImage?.complete && window.sapImage?._oImage?.naturalWidth > 0'
        await waitFor(() => evaluate(client, `Boolean(${loaded})`), `SAP Image ${state.name} source load`)
        if (state.lazyLoading || state.useMap) {
          const semanticState = await evaluate(client, `(() => {const image=document.querySelector('#sap-image-reference');return {loading:image.getAttribute('loading'),usemap:image.getAttribute('usemap'),focusable:image.classList.contains('sapMImgFocusable')}})()`)
          if (semanticState.loading !== (state.lazyLoading ? 'lazy' : null) || semanticState.usemap !== (state.useMap ? `#${state.useMap}` : null) || semanticState.focusable !== Boolean(state.useMap))
            failures.push(`SAP Image ${state.name} semantics differ from requested API state: ${JSON.stringify(semanticState)}`)
        }
        if (state.focusable)
          await evaluate(client, 'document.querySelector("#sap-image-reference").focus()')
        referenceCaptures.set(`${density}/image-${state.name}`, await capture(client, state.detailBox ? '.sapMLightBoxImage' : '#sap-image-reference'))
      }
    }
  }
  if (imageOnly) {
    for (const density of ['cozy', 'compact']) {
      await evaluate(client, `renderLightBox(${JSON.stringify(density)},${JSON.stringify(`${storybookUrl}/pwa-192x192.png`)})`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMLightBox .sapMImg")?.complete && document.querySelector(".sapMLightBox .sapMImg")?.naturalWidth > 0)'), `SAP LightBox ${density} image load`)
      await delay(350)
      referenceCaptures.set(`${density}/lightbox-popup`, await captureViewport(client))
    }
  }
  if (imageContentOnly && !imageOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of imageContentStates) {
        await evaluate(client, `renderImageContent(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        const ready = state.props.src.startsWith('sap-icon://')
          ? 'Boolean(document.querySelector(".sapMImageContentImageIcon.sapUiIcon"))'
          : 'Boolean(document.querySelector(".sapMImageContentImageIcon")?.complete && document.querySelector(".sapMImageContentImageIcon")?.naturalWidth > 0)'
        await waitFor(() => evaluate(client, ready), `SAP ImageContent ${state.name} renderer`)
        referenceCaptures.set(`${density}/image-content-${state.name}`, await capture(client, '.sapMImageContent'))
      }
    }
  }
  const newsContentStates = [
    { name: 'headline-and-subheader', story: 'default', props: { contentText: 'New product launch', subheader: 'Read the latest news' } },
    { name: 'long-content-only', story: 'long-content-only', props: { contentText: 'SAP unveils a new digital platform to connect customers, partners, and developers with the latest product updates and important company announcements', subheader: null } },
    { name: 'long-content-with-subheader', story: 'long-content-with-subheader', props: { contentText: 'SAP unveils a new digital platform to connect customers, partners, and developers with the latest product updates', subheader: 'Read the complete announcement and learn what this change means for your business' } },
  ]
  if (newsContentOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of newsContentStates) {
        await evaluate(client, `renderNewsContent(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/news-content-${state.name}`, await capture(client, '.sapMNwC'))
      }
    }
  }
  const scrollContainerStates = [
    { name: 'bidirectional', story: 'default', props: { width: '24rem', height: '12rem', horizontal: true, vertical: true } },
    { name: 'vertical-only', story: 'vertical-only', props: { width: '24rem', height: '12rem', horizontal: false, vertical: true } },
    { name: 'focusable', story: 'focusable', props: { width: '24rem', height: '12rem', horizontal: true, vertical: true, focusable: true }, focusable: true },
    { name: 'busy', story: 'busy', props: { width: '24rem', height: '12rem', horizontal: true, vertical: true, busy: true, busyIndicatorDelay: 0, busyIndicatorSize: 'Large' }, overlay: '.sapUiLocalBusyIndicator' },
    { name: 'blocked', story: 'blocked', props: { width: '24rem', height: '12rem', horizontal: true, vertical: true, blocked: true }, overlay: '.sapUiBlockLayer' },
    { name: 'responsive-override-320', story: 'responsive-override', props: { width: '24rem', height: '10rem', horizontal: true, vertical: true }, consumerOverride: true, viewportWidth: 320 },
    { name: 'responsive-override-360', story: 'responsive-override', props: { width: '24rem', height: '10rem', horizontal: true, vertical: true }, consumerOverride: true, viewportWidth: 360 },
  ]
  if (scrollContainerOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of scrollContainerStates) {
        await client.Page.setDeviceMetricsOverride({ ...viewport, width: state.viewportWidth ?? viewport.width })
        await evaluate(client, `renderScrollContainer(${JSON.stringify({ ...state.props, consumerOverride: state.consumerOverride })},${JSON.stringify(density)})`)
        if (state.overlay)
          await waitFor(() => evaluate(client, `Boolean(document.querySelector('#sap-scroll-container-reference ${state.overlay}'))`), `SAP ScrollContainer ${state.name} overlay`)
        if (state.focusable)
          await evaluate(client, 'document.querySelector("#sap-scroll-container-reference").focus()')
        referenceCaptures.set(`${density}/scroll-container-${state.name}`, await capture(client, '.sapMScrollCont'))
      }
    }
    await client.Page.setDeviceMetricsOverride({ ...viewport, mobile: true, hasTouch: true })
    await client.Emulation.setTouchEmulationEnabled({ enabled: true, maxTouchPoints: 1 })
    await evaluate(client, `renderScrollContainer(${JSON.stringify({ width: '24rem', height: '12rem', horizontal: true, vertical: true })},'cozy')`)
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMScrollCont"))'), 'touch SAP ScrollContainer')
    referenceTouchScroll = await touchScrollOffsets(client, '.sapMScrollCont')
    if (referenceTouchScroll.horizontal.left <= 0 || referenceTouchScroll.vertical.top <= 0)
      throw new Error(`SAPUI5 native touch scrolling failed: ${JSON.stringify(referenceTouchScroll)}`)
    process.stdout.write(`PASS SAPUI5 touch scrolling: ${JSON.stringify(referenceTouchScroll)}\n`)
    await client.Emulation.setTouchEmulationEnabled({ enabled: false })
    await client.Page.setDeviceMetricsOverride(viewport)
  }
  const feedContentStates = [
    { name: 'basic', story: 'default', props: { contentText: 'Revenue grew 8.3%', subheader: 'Quarterly results', value: '123.4', valueColor: 'Good' } },
    { name: 'interactive', story: 'interactive', props: { contentText: 'Open the feed', subheader: 'Press or use Enter', value: '12,345.6', valueColor: 'Critical', truncateValueTo: 4, interactive: true } },
    { name: 'empty', story: 'empty', props: { contentText: '', subheader: '', value: '' } },
    { name: 'truncated', story: 'truncated', props: { contentText: 'Revenue', subheader: 'Quarterly results', value: '1,234,567.89', valueColor: 'Critical', truncateValueTo: 4 } },
    { name: 'long-text', story: 'long-text', props: { contentText: 'Revenue increased significantly across all markets during this quarter', subheader: 'Quarterly business performance and growth overview', value: '123.4', valueColor: 'Good' } },
  ]
  if (feedContentOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of feedContentStates) {
        await evaluate(client, `renderFeedContent(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/feed-content-${state.name}`, await capture(client, '.sapMFC'))
      }
    }
  }
  const tileContentStates = [
    { name: 'basic', story: 'default', props: { footer: 'Sales', unit: 'EUR', footerColor: 'Good', frameType: 'OneByOne', contentText: 'Revenue increased by 8.3%', state: 'Loaded' } },
    { name: 'action-mode-priority', story: 'action-mode-priority', props: { footer: 'Sales', unit: 'EUR', footerColor: 'Neutral', frameType: 'Auto', contentText: 'Revenue increased by 8.3%', state: 'Loaded', mode: 'ActionMode', parentFrameType: 'TwoByOne', priority: 'High', priorityText: 'Critical' } },
  ]
  if (tileContentOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of tileContentStates) {
        await evaluate(client, `renderTileContent(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/tile-content-${state.name}`, await capture(client, '.sapMTileCnt'))
      }
    }
  }
  const labelStates = [
    { name: 'basic', story: 'basic', props: { text: 'Product Name' } },
    { name: 'required', story: 'required', props: { text: 'Product Name', labelFor: 'product-name', required: true } },
    { name: 'colon', story: 'colon', props: { text: 'Product Name', showColon: true } },
    { name: 'bold', story: 'bold', props: { text: 'Section title', design: 'Bold' } },
    { name: 'wrapping', story: 'wrapping', props: { text: 'A longer label that wraps to multiple lines', wrapping: true, width: '10rem' } },
    { name: 'wrapping-line-breaks', story: 'wrapping-line-breaks', props: { text: 'First line\nSecond line', wrapping: true, width: '10rem' } },
    { name: 'wrapping-long-word', story: 'wrapping-long-word', props: { text: 'SupercalifragilisticexpialidociousSupercalifragilisticexpialidocious', wrapping: true, width: '10rem' } },
    { name: 'centered', story: 'centered', props: { text: 'Product Name', width: '10rem', textAlign: 'Center' } },
    { name: 'left-aligned', story: 'left-aligned', props: { text: 'Left aligned', width: '10rem', textAlign: 'Left' } },
    { name: 'right-aligned', story: 'right-aligned', props: { text: 'Right aligned', width: '10rem', textAlign: 'Right' } },
    { name: 'right-to-left', story: 'right-to-left', props: { text: 'اسم المنتج', width: '10rem', textDirection: 'RTL', textAlign: 'Begin' } },
    { name: 'fixed-width-under-narrow-parent', story: 'fixed-width-under-narrow-parent', props: { text: 'Fixed width', width: '10rem' }, parentWidth: '6rem' },
    { name: 'access-key-highlight', story: 'access-key-highlight', props: { text: 'Product Name', highlightAccKeysRef: true } },
  ]
  if (labelOnly && !displayListItemOnly && !actionListItemOnly && !groupHeaderListItemOnly && !standardListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of labelStates) {
        await evaluate(client, `renderLabel(${JSON.stringify({ ...state.props, ...(state.parentWidth ? { parentWidth: state.parentWidth } : {}) })},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/label-${state.name}`, await capture(client, '.sapMLabel'))
      }
    }
  }
  const displayListItemStates = [
    { name: 'basic', story: 'basic', props: { label: 'Customer', value: 'Northwind Traders' } },
    { name: 'rtl-value', story: 'right-to-left-value', props: { label: 'Kunde', value: 'شركة الشمال', valueTextDirection: 'RTL' } },
    { name: 'unread', story: 'unread', props: { label: 'Status', value: 'Unread', unread: true } },
    { name: 'highlighted', story: 'highlighted', props: { label: 'Status', value: 'Delayed', highlight: 'Warning', highlightText: 'Delivery is delayed' } },
    { name: 'narrow', story: 'narrow', width: '14rem', props: { label: 'Customer account display label with lengthy text', value: 'Northwind Traders International Holdings and Subsidiaries', containerWidth: '14rem' } },
    { name: 'caller-overrides', story: 'basic', overrides: true, props: { label: 'Customer', value: 'Northwind Traders' } },
    { name: 'list-composition', story: 'basic', candidateStoryId: 'sap-m-list--display-list-items', props: { label: 'Customer', value: 'Northwind Traders' } },
  ]
  if (displayListItemOnly) {
    for (const density of listBaseDensities) {
      if (!listGroupOnly) {
        for (const state of displayListItemStates) {
          await evaluate(client, `renderDisplayListItem(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
          if (state.overrides) {
            await evaluate(client, `(() => {const style=document.createElement('style');style.textContent='.ui5-display-list-item-visual-override{outline:1px solid rgb(192,57,43)}';document.head.append(style);const root=document.querySelector('.sapMDLI');root.classList.add('ui5-display-list-item-visual-override');root.style.borderRadius='4px'})()`)
          }
          referenceCaptures.set(`${density}/display-list-item-${state.name}`, await capture(client, state.captureSelector || '.sapMDLI'))
        }
      }
      await evaluate(client, `renderDisplayListGroup(${JSON.stringify(density)})`)
      referenceCaptures.set(`${density}/display-list-group`, await capture(client, '.sapMList'))
      await evaluate(client, `renderBoundList(${JSON.stringify(density)})`)
      referenceCaptures.set(`${density}/bound-list`, await capture(client, '.sapMList'))
      referenceCaptures.set(`${density}/bound-list-heading-style`, await evaluate(client, '(()=>{const e=document.querySelector(".sapMListHdrText"),s=getComputedStyle(e),r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect();return {fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,padding:s.padding,textRect:{x:t.x,y:t.y,width:t.width,height:t.height}}})()'))
    }
  }
  const actionListItemStates = [
    { name: 'basic', story: 'basic', props: { text: 'Open settings' } },
    { name: 'empty', story: 'empty', props: { text: null } },
    { name: 'unread', story: 'unread', props: { text: 'New action', unread: true } },
    { name: 'highlighted', story: 'highlighted', props: { text: 'Important action', highlight: 'Warning', highlightText: 'Requires attention' } },
    { name: 'navigation', story: 'navigation', props: { text: 'Open destination', type: 'Navigation', navigated: true } },
    { name: 'rtl', story: 'right-to-left', props: { text: 'إجراء جديد', dir: 'rtl' } },
    { name: 'with-actions', story: 'with-actions', props: { text: 'Open settings' }, actions: true },
    { name: 'hovered', story: 'basic', props: { text: 'Open settings' }, interaction: ['hover'] },
    { name: 'focused', story: 'basic', props: { text: 'Open settings' }, interaction: ['focus'] },
    { name: 'pressed', story: 'basic', props: { text: 'Open settings' }, interaction: ['active'] },
  ]
  if (process.env.UI5_PIXEL_ACTION_LIST_ITEM_HOVER_ONLY) {
    const hoverState = actionListItemStates.find(state => state.name === 'hovered')
    actionListItemStates.splice(0, actionListItemStates.length, ...(hoverState ? [hoverState] : []))
  }
  if (actionListItemOnly) {
    await evaluate(client, 'document.documentElement.classList.add("sap-desktop")')
    for (const density of ['cozy', 'compact']) {
      for (const state of actionListItemStates) {
        await evaluate(client, `renderActionListItem(${JSON.stringify(state)},${JSON.stringify(density)})`)
        if (state.interaction)
          await forcePseudoState(client, '.sapMALI', state.interaction)
        referenceCaptures.set(`${density}/action-list-item-${state.name}`, await capture(client, '.sapMALI'))
      }
    }
  }
  const groupHeaderListItemStates = [
    { name: 'basic', story: 'basic', props: { title: 'Hardware' } },
    { name: 'with-count', story: 'with-count', props: { title: 'Hardware', count: '12 items' } },
    { name: 'uppercase', story: 'upper-case', props: { title: 'Hardware', upperCase: true } },
    { name: 'rtl-title', story: 'right-to-left-title', props: { title: 'الأجهزة', titleTextDirection: 'RTL' } },
  ]
  const standardListItemStates = [
    { name: 'basic', story: 'basic', props: { title: 'Project documentation', description: 'Updated 5 minutes ago' } },
    { name: 'icon-info', story: 'with-info', props: { title: 'Purchase order', description: 'Awaiting approval', icon: 'sap-icon://cart', info: 'In review', infoState: 'Warning' } },
    { name: 'expandable', story: 'expandable', props: { title: 'A long title that expands when requested by the user', description: 'A long description that expands when requested by the user', wrapping: true, wrapCharLimit: 24 } },
    { name: 'unread', story: 'unread', props: { title: 'Unread item', description: null, unread: true } },
    { name: 'navigation', story: 'navigation', props: { title: 'Open item', description: null, type: 'Navigation', navigated: true } },
    { name: 'detail', story: 'basic', props: { title: 'Edit item', description: null, type: 'Detail' } },
    { name: 'detail-and-active', story: 'basic', props: { title: 'Edit active item', description: null, type: 'DetailAndActive' } },
    { name: 'hovered', story: 'hovered', interaction: ['hover'], props: { title: 'Action item', description: null, type: 'Active' } },
    { name: 'focused', story: 'focused', interaction: ['focus'], props: { title: 'Action item', description: null, type: 'Active' } },
    { name: 'pressed', story: 'pressed', interaction: ['active'], props: { title: 'Action item', description: null, type: 'Active' } },
    { name: 'icon-without-inset', story: 'icon-without-inset', props: { title: 'Tasks', description: null, icon: 'sap-icon://task', iconInset: false } },
    { name: 'inverted-info', story: 'inverted-info', props: { title: 'Completed task', description: null, info: 'Done', infoState: 'Success', infoStateInverted: true } },
    { name: 'rtl-title', story: 'right-to-left-title', props: { title: 'العنوان', description: null, titleTextDirection: 'RTL', info: 'مكتمل', infoTextDirection: 'RTL' } },
  ]
  const customListItemStates = [
    { name: 'basic', story: 'basic', props: { contentText: 'Custom list item content' } },
    { name: 'navigation', story: 'with-navigation', props: { contentText: 'Shipment ready', type: 'Navigation', navigated: true } },
  ]
  const columnListItemStates = [
    { name: 'basic', story: 'basic', props: {} },
    { name: 'navigation', story: 'navigation', props: { type: 'Navigation', navigated: true } },
  ]
  if (standardListItemOnly && !customListItemOnly && !columnListItemOnly && !separatorOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of standardListItemStates) {
        await evaluate(client, `renderStandardListItem(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        if (state.interaction)
          await forcePseudoState(client, '.sapMSLI', state.interaction)
        referenceCaptures.set(`${density}/standard-list-item-${state.name}`, await capture(client, '.sapMSLI'))
      }
    }
  }
  if (customListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of customListItemStates) {
        await evaluate(client, `renderCustomListItem(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/custom-list-item-${state.name}`, await capture(client, '.sapMCLI'))
      }
    }
  }
  if (columnListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of columnListItemStates) {
        await evaluate(client, `renderColumnListItem(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/column-list-item-${state.name}`, await capture(client, '.sapMListTblRow:not(.sapMListTblHeader)'))
      }
    }
  }
  if (groupHeaderListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of groupHeaderListItemStates) {
        await evaluate(client, `renderGroupHeaderListItem(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/group-header-list-item-${state.name}`, await capture(client, '.sapMGHLI'))
      }
    }
  }
  const textStates = [
    { name: 'basic', story: 'basic', props: { text: 'Text controls display longer content with natural line wrapping.' } },
    { name: 'no-wrap', story: 'no-wrap', props: { text: 'A long line that is truncated with an ellipsis', wrapping: false, width: '12rem' } },
    { name: 'max-lines', story: 'max-lines', props: { text: 'A longer paragraph that is clamped to two lines to keep a dense list readable without hiding its full text value.', maxLines: 2, width: '12rem' } },
    { name: 'hyphenated', story: 'hyphenated', props: { text: 'Extraordinaryinternationalizationimplementation', wrapping: true, wrappingType: 'Hyphenated', width: '8rem' } },
    { name: 'empty-indicator', story: 'empty-indicator', props: { text: '', emptyIndicatorMode: 'On' } },
    { name: 'right-to-left', story: 'right-to-left', props: { text: 'Text direction follows the writing direction.', textDirection: 'RTL', textAlign: 'Begin', width: '12rem' } },
  ]
  if (textOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of textStates) {
        await evaluate(client, `renderText(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        if (state.props.wrappingType === 'Hyphenated') {
          await waitFor(() => evaluate(client, 'document.querySelector(".sapMText")?.textContent?.includes(String.fromCharCode(173))'), `SAP Text hyphenation ${state.name}`)
        }
        if (state.props.emptyIndicatorMode && state.props.emptyIndicatorMode !== 'Off') {
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMText .sapMEmptyIndicator"))'), `SAP Text empty indicator ${state.name}`)
        }
        referenceCaptures.set(`${density}/text-${state.name}`, await capture(client, '.sapMText'))
      }
    }
  }
  const messageStripStates = [
    { name: 'basic', story: 'basic', props: { text: 'The document was saved successfully.', type: 'Success', showIcon: true } },
    { name: 'closable', story: 'closable', props: { text: 'Your changes have not been saved.', type: 'Warning', showIcon: true, showCloseButton: true } },
    { name: 'error', story: 'error', props: { text: 'The requested data could not be loaded.', type: 'Error', showIcon: true } },
    { name: 'without-icon', story: 'without-icon', props: { text: 'Information without a leading icon.', type: 'Information', showIcon: false } },
    { name: 'formatted', story: 'formatted', props: { text: '<strong>Deployment successful!</strong> <em>Check status</em>', type: 'Success', showIcon: true, enableFormattedText: true } },
    { name: 'color-set-one', story: 'color-set-one', props: { text: 'ColorSet1 scheme 3.', colorSet: 'ColorSet1', colorScheme: 3, customIcon: 'sap-icon://alert', showIcon: true, showCloseButton: true } },
    { name: 'color-set-two', story: 'color-set-two', props: { text: 'ColorSet2 scheme 7.', colorSet: 'ColorSet2', colorScheme: 7, customIcon: 'sap-icon://information', showIcon: true } },
    { name: 'with-link', story: 'with-link', props: { text: 'Read the release notes.', type: 'Information', showIcon: true, link: { text: 'Learn more', href: 'https://example.com' } } },
  ]
  if (messageStripOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of messageStripStates) {
        await evaluate(client, `renderMessageStrip(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        referenceCaptures.set(`${density}/message-strip-${state.name}`, await capture(client, '.sapMMsgStrip'))
      }
    }
  }
  const vboxStates = [
    { name: 'default', props: {} },
    { name: 'reverse', props: { direction: 'ColumnReverse' } },
    { name: 'inline', props: { displayInline: true } },
  ]
  if (vboxOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of vboxStates) {
        await evaluate(client, `renderVBox(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, '(() => {const root=document.querySelector(".sapMVBox");return root&&getComputedStyle(root).fontFamily.includes("72")})()'), 'SAP VBox theme CSS')
        referenceCaptures.set(`${density}/vbox-${state.name}`, await capture(client, '.sapMVBox'))
      }
    }
  }
  const hboxStates = [
    { name: 'default', props: {} },
    { name: 'reverse', props: { direction: 'RowReverse' } },
    { name: 'inline', props: { displayInline: true } },
  ]
  if (hboxOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of hboxStates) {
        await evaluate(client, `renderHBox(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, '(() => {const root=document.querySelector(".sapMHBox");return root&&getComputedStyle(root).fontFamily.includes("72")})()'), 'SAP HBox theme CSS')
        await waitFor(() => evaluate(client, '(() => {const root=document.querySelector(".sapMHBox");return root&&getComputedStyle(root).display.includes("flex")})()'), 'SAP HBox flex layout CSS')
        referenceCaptures.set(`${density}/hbox-${state.name}`, await capture(client, '.sapMHBox'))
      }
    }
  }

  if (segmentedButtonOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of segmentedButtonStates) {
        const reference = referenceCaptures.get(`${density}/segmented-button-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-segmentedbutton--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMSegB .sapMSegBBtnInner"))'), `Vue SegmentedButton ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMSegB')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/segmented-button-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP ${JSON.stringify(reference.style)} children=${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.style)} children=${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/segmented-button-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (!objectNumberOnly && !objectStatusOnly && !linkOnly && !busyIndicatorOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly && !separatorOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of states) {
        const reference = referenceCaptures.get(`${density}/${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-title--${state.name}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMTitle"))'), `Vue Title ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client)
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        const matchingBox = reference.width === actual.width && reference.height === actual.height
        const matchingStyle = JSON.stringify(reference.style) === JSON.stringify(actual.style) && reference.dir === actual.dir
        if (diff !== 0 || !matchingBox || !matchingStyle) {
          failures.push(`${density}/${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} dir=${reference.dir} / Vue ${JSON.stringify(actual.style)} dir=${actual.dir}`)
        }
        else {
          process.stdout.write(`PASS ${density}/${state.name}: ${actual.width}x${actual.height}, exact pixels and styles\n`)
        }
      }
    }
    for (const density of ['cozy', 'compact']) {
      for (const state of [{ name: 'flexible', story: 'flexible' }, { name: 'fixed-width', story: 'fixed-width' }]) {
        const reference = referenceCaptures.get(`${density}/spacer-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-toolbarspacer--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMTBSpacer"))'), `Vue ToolbarSpacer ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.spacer-example')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : null
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height || JSON.stringify(reference.style) !== JSON.stringify(actual.style)) {
          failures.push(`${density}/spacer-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, spacer SAP ${JSON.stringify(reference.spacer)} / Vue ${JSON.stringify(actual.spacer)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/spacer-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
    for (const density of ['cozy', 'compact']) {
      for (const state of [{ name: 'basic', story: 'basic' }, { name: 'overflow-toolbar', story: 'overflow-toolbar' }]) {
        const reference = referenceCaptures.get(`${density}/separator-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-toolbarseparator--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMTBSeparator"))'), `Vue ToolbarSeparator ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '#toolbar-separator-example')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : null
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height || JSON.stringify(reference.style) !== JSON.stringify(actual.style)) {
          failures.push(`${density}/separator-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, separator SAP ${JSON.stringify(reference.separator)} / Vue ${JSON.stringify(actual.separator)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/separator-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
    for (const density of ['cozy', 'compact']) {
      for (const state of tileAttributeStates) {
        const reference = referenceCaptures.get(`${density}/tile-attribute-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-tileattribute--${state.name}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMElementWrapper"))'), `Vue TileAttribute ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMElementWrapper')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : null
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/tile-attribute-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP ${JSON.stringify(reference.tileAttribute)} / Vue ${JSON.stringify(actual.tileAttribute)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/tile-attribute-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (separatorOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of [{ name: 'basic', story: 'basic' }, { name: 'overflow-toolbar', story: 'overflow-toolbar' }]) {
        const reference = referenceCaptures.get(`${density}/separator-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-toolbarseparator--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMTBSeparator"))'), `Vue ToolbarSeparator ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '#toolbar-separator-example')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : null
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height || JSON.stringify(reference.style) !== JSON.stringify(actual.style)) {
          failures.push(`${density}/separator-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, separator SAP ${JSON.stringify(reference.separator)} / Vue ${JSON.stringify(actual.separator)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/separator-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (objectAttributeOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectAttributeStates) {
        const reference = referenceCaptures.get(`${density}/object-attribute-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-objectattribute--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectAttributeDiv"))'), `Vue ObjectAttribute ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMObjectAttributeDiv')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/object-attribute-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/object-attribute-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (objectIdentifierOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectIdentifierStates) {
        const reference = referenceCaptures.get(`${density}/object-identifier-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-objectidentifier--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectIdentifier"))'), `Vue ObjectIdentifier ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMObjectIdentifier')
        actual.icons = state.name === 'badges' ? await captureObjectIdentifierIcons(client) : undefined
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/object-identifier-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}, icons SAP ${JSON.stringify(reference.icons)} / Vue ${JSON.stringify(actual.icons)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/object-identifier-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (objectMarkerOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectMarkerStates) {
        const reference = referenceCaptures.get(`${density}/object-marker-${state.name}`)
        await client.Page.addScriptToEvaluateOnNewDocument({ source: `Object.defineProperty(navigator, 'language', { configurable: true, get: () => 'en' })` })
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-objectmarker--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectMarker"))'), `Vue ObjectMarker ${state.name}`)
        if (state.expectedText)
          await waitFor(() => evaluate(client, `document.querySelector(".sapMObjectMarker")?.textContent?.includes(${JSON.stringify(state.expectedText)})`), `Vue ObjectMarker ${state.name} English translation`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMObjectMarker')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/object-marker-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        else
          process.stdout.write(`PASS ${density}/object-marker-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (!objectStatusOnly && !linkOnly && !busyIndicatorOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectNumberStates) {
        const reference = referenceCaptures.get(`${density}/object-number-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-objectnumber--${state.name}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjectNumber"))'), `Vue ObjectNumber ${state.name}`, 90000)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMObjectNumber')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height)) {
          failures.push(`${density}/object-number-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/object-number-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (objectStatusOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of objectStatusStates) {
        const reference = referenceCaptures.get(`${density}/object-status-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-objectstatus--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMObjStatus"))'), `Vue ObjectStatus ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.add('sap-desktop');document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMObjStatus')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/object-status-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        else
          process.stdout.write(`PASS ${density}/object-status-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (!objectNumberOnly && !objectStatusOnly && !busyIndicatorOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of linkStates) {
        const reference = referenceCaptures.get(`${density}/link-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-link--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMLnk"))'), `Vue Link ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.add('sap-desktop');document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        if (state.interaction)
          await forcePseudoState(client, '.sapMLnk', state.interaction)
        const actual = await capture(client, '.sapMLnk')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/link-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, style SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children Vue ${JSON.stringify(actual.children)}`)
        else
          process.stdout.write(`PASS ${density}/link-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (busyIndicatorOnly || (!objectNumberOnly && !objectStatusOnly && !linkOnly && !draftIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly)) {
    for (const density of ['cozy', 'compact']) {
      for (const state of busyIndicatorStates) {
        const reference = referenceCaptures.get(`${density}/busy-indicator-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-busyindicator--${state.story}&viewMode=story`)
        if (!state.props.customIcon)
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMBusyIndicatorBusyArea .sapUiLocalBusyIndicator"))'), `Vue BusyIndicator ${state.name}`)
        else
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMBusyIndicator img.sapMBsyIndIcon")?.complete)'), `Vue BusyIndicator ${state.name} icon`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        await evaluate(client, `document.documentElement.dir=${JSON.stringify(state.dir || 'ltr')};document.body.dir=${JSON.stringify(state.dir || 'ltr')}`)
        if (!state.props.customIcon)
          await evaluate(client, 'document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 500 })')
        const actual = await capture(client, '.sapMBusyIndicator')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/busy-indicator-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/busy-indicator-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (draftIndicatorOnly || (!objectNumberOnly && !objectStatusOnly && !linkOnly && !busyIndicatorOnly && !progressIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly)) {
    for (const density of ['cozy', 'compact']) {
      for (const state of draftIndicatorStates) {
        const reference = referenceCaptures.get(`${density}/draft-indicator-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-draftindicator--${state.story}&viewMode=story&args=minDisplayTime:10000`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMDraftIndicator .sapMLabel"))'), `Vue DraftIndicator ${state.name}`)
        if (state.state !== 'Clear')
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMDraftIndicator .sapMLabel")?.textContent)'), `Vue DraftIndicator text ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMDraftIndicator')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/draft-indicator-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, viewport SAP ${JSON.stringify(reference.viewport)} / Vue ${JSON.stringify(actual.viewport)}, text SAP=${JSON.stringify(reference.text)} / Vue=${JSON.stringify(actual.text)}`)
        else
          process.stdout.write(`PASS ${density}/draft-indicator-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (progressIndicatorOnly || (!objectNumberOnly && !objectStatusOnly && !linkOnly && !busyIndicatorOnly && !draftIndicatorOnly && !imageContentOnly && !newsContentOnly && !feedContentOnly && !tileContentOnly && !labelOnly && !textOnly && !messageStripOnly && !vboxOnly && !hboxOnly && !objectAttributeOnly && !objectIdentifierOnly && !objectMarkerOnly && !segmentedButtonOnly && !scrollContainerOnly && !standardListItemOnly)) {
    for (const density of ['cozy', 'compact']) {
      for (const state of progressIndicatorStates) {
        const reference = referenceCaptures.get(`${density}/progress-indicator-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-progressindicator--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMPI"))'), `Vue ProgressIndicator ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        // The SAP reference sets displayAnimation=false; prevent a Storybook prop-update transition from changing the captured width.
        await evaluate(client, '(() => {const bar=document.querySelector(".sapMPIBar");if(bar){bar.style.transitionProperty="none";bar.style.transitionDuration="0ms"}})()')
        const actual = await capture(client, '.sapMPI')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/progress-indicator-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, style SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        else
          process.stdout.write(`PASS ${density}/progress-indicator-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (imageOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of imageStates) {
        const reference = referenceCaptures.get(`${density}/image-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-image--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMImg"))'), `Vue Image ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        await evaluate(client, `(() => {document.documentElement.dir=${JSON.stringify(state.direction || 'ltr')};document.body.dir=${JSON.stringify(state.direction || 'ltr')}})()`)
        const loaded = state.mode === 'InlineSvg'
          ? 'Boolean(document.querySelector(".sapMImg svg"))'
          : state.mode === 'Image'
            ? 'document.querySelector(".sapMImg")?.complete && document.querySelector(".sapMImg")?.naturalWidth > 0'
            : 'getComputedStyle(document.querySelector(".sapMImg")).backgroundImage !== "none"'
        await waitFor(() => evaluate(client, `Boolean(${loaded})`), `Vue Image ${state.name} source load`)
        if (state.lazyLoading || state.useMap) {
          const semanticState = await evaluate(client, `(() => {const image=document.querySelector('.sapMImg');return {loading:image.getAttribute('loading'),usemap:image.getAttribute('usemap'),focusable:image.classList.contains('sapMImgFocusable')}})()`)
          if (semanticState.loading !== (state.lazyLoading ? 'lazy' : null) || semanticState.usemap !== (state.useMap ? `#${state.useMap}` : null) || semanticState.focusable !== Boolean(state.useMap))
            failures.push(`Vue Image ${state.name} semantics differ from SAPUI5 1.153 contract: ${JSON.stringify(semanticState)}`)
        }
        if (state.focusable)
          await evaluate(client, 'document.querySelector(".sapMImg").focus()')
        const actual = await capture(client, state.detailBox ? '.sapMLightBoxImage' : '.sapMImg')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/image-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}`)
        else
          process.stdout.write(`PASS ${density}/image-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (imageOnly) {
    for (const density of ['cozy', 'compact']) {
      const reference = referenceCaptures.get(`${density}/lightbox-popup`)
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-lightbox--visual-parity&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMLightBox .sapMImg")?.complete && document.querySelector(".sapMLightBox .sapMImg")?.naturalWidth > 0)'), `Vue LightBox ${density} image load`)
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      await delay(350)
      const actual = await captureViewport(client)
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
        ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
        : -1
      if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
        if (process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES === '1') {
          await Promise.all([
            writeFile(join(tempRoot, `${density}-lightbox-sap.png`), reference.png),
            writeFile(join(tempRoot, `${density}-lightbox-vue.png`), actual.png),
          ])
          process.stderr.write(`LightBox ${density} screenshots retained in ${tempRoot}\n`)
        }
        const { png: _referencePng, ...referenceInfo } = reference
        const { png: _actualPng, ...actualInfo } = actual
        failures.push(`${density}/lightbox-popup: pixels=${diff}, SAP=${JSON.stringify(referenceInfo)} Vue=${JSON.stringify(actualInfo)}`)
      }
      else {
        process.stdout.write(`PASS ${density}/lightbox-popup: exact viewport pixels and dimensions\n`)
      }
    }
  }
  if (imageContentOnly && !imageOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of imageContentStates) {
        const reference = referenceCaptures.get(`${density}/image-content-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-imagecontent--${state.story}&viewMode=story`)
        const ready = state.props.src.startsWith('sap-icon://')
          ? 'Boolean(document.querySelector(".sapMImageContent .sapMImageContentImageIcon.sapUiIcon"))'
          : 'Boolean(document.querySelector(".sapMImageContent .sapMImageContentImageIcon")?.complete && document.querySelector(".sapMImageContent .sapMImageContentImageIcon")?.naturalWidth > 0)'
        await waitFor(() => evaluate(client, ready), `Vue ImageContent ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMImageContent')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/image-content-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}`)
        }
        else {
          process.stdout.write(`PASS ${density}/image-content-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (newsContentOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of newsContentStates) {
        const reference = referenceCaptures.get(`${density}/news-content-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-newscontent--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMNwC"))'), `Vue NewsContent ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMNwC')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/news-content-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} ${JSON.stringify(reference.style)} ${JSON.stringify(reference.children)} / Vue ${actual.width}x${actual.height} ${JSON.stringify(actual.style)} ${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/news-content-${state.name}: exact pixels and dimensions; height SAP ${reference.style.computedHeight}, Vue ${actual.style.computedHeight}\n`)
        }
      }
    }
  }
  if (scrollContainerOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of scrollContainerStates) {
        const reference = referenceCaptures.get(`${density}/scroll-container-${state.name}`)
        await client.Page.setDeviceMetricsOverride({ ...viewport, width: state.viewportWidth ?? viewport.width })
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-scrollcontainer--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMScrollCont"))'), `Vue ScrollContainer ${state.name}`)
        if (state.overlay)
          await waitFor(() => evaluate(client, `Boolean(document.querySelector('.sapMScrollCont ${state.overlay}'))`), `Vue ScrollContainer ${state.name} overlay`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        if (state.focusable)
          await evaluate(client, 'document.querySelector(".sapMScrollCont").focus()')
        const actual = await capture(client, '.sapMScrollCont')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/scroll-container-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}`)
        else
          process.stdout.write(`PASS ${density}/scroll-container-${state.name}: exact pixels and dimensions\n`)
      }
    }
    await client.Page.setDeviceMetricsOverride({ ...viewport, mobile: true, hasTouch: true })
    await client.Emulation.setTouchEmulationEnabled({ enabled: true, maxTouchPoints: 1 })
    await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-scrollcontainer--default&viewMode=story`)
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMScrollCont"))'), 'touch Vue ScrollContainer')
    const actualTouchScroll = await touchScrollOffsets(client, '.sapMScrollCont')
    if (!referenceTouchScroll || actualTouchScroll.horizontal.left <= 0 || actualTouchScroll.vertical.top <= 0)
      throw new Error(`Vue native touch scrolling failed: ${JSON.stringify(actualTouchScroll)}`)
    process.stdout.write(`PASS Vue touch scrolling: ${JSON.stringify(actualTouchScroll)}\n`)
    await client.Emulation.setTouchEmulationEnabled({ enabled: false })
    await client.Page.setDeviceMetricsOverride(viewport)
  }
  if (feedContentOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of feedContentStates) {
        const reference = referenceCaptures.get(`${density}/feed-content-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-feedcontent--${state.story}&viewMode=story`)
        try {
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMFC"))'), `Vue FeedContent ${state.name}`)
        }
        catch {
          const pageState = await evaluate(client, '(() => {const el=document.querySelector("#storybook-root")?.firstElementChild;const component=el?.__vueParentComponent;return {title:document.title,readyState:document.readyState,body:document.body.innerText.slice(0,1200),root:document.querySelector("#storybook-root")?.innerHTML.slice(0,1600),visibleProp:component?.props?.visible,visibleSetup:component?.setupState?.visible,componentName:component?.type?.name,errors:[...document.querySelectorAll("vite-error-overlay")].map(error=>error.shadowRoot?.innerText)}})()')
          throw new Error(`Vue FeedContent ${state.name} did not render: ${JSON.stringify(pageState)}`)
        }
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMFC')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/feed-content-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} ${JSON.stringify(reference.style)} ${JSON.stringify(reference.children)} / Vue ${actual.width}x${actual.height} ${JSON.stringify(actual.style)} ${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/feed-content-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (tileContentOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of tileContentStates) {
        const reference = referenceCaptures.get(`${density}/tile-content-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-tilecontent--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMTileCnt"))'), `Vue TileContent ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMTileCnt')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/tile-content-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} ${JSON.stringify(reference.style)} ${JSON.stringify(reference.children)} ${reference.html} / Vue ${actual.width}x${actual.height} ${JSON.stringify(actual.style)} ${JSON.stringify(actual.children)} ${actual.html}`)
        }
        else {
          process.stdout.write(`PASS ${density}/tile-content-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (displayListItemOnly) {
    for (const density of listBaseDensities) {
      if (!listGroupOnly) {
        for (const state of displayListItemStates) {
          const reference = referenceCaptures.get(`${density}/display-list-item-${state.name}`)
          await navigate(client, `${storybookUrl}/iframe.html?id=${state.candidateStoryId || `sap-m-displaylistitem--${state.story}`}&viewMode=story`)
          try {
            await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMDLI"))'), `Vue DisplayListItem ${state.name}`)
          }
          catch {
            const pageState = await evaluate(client, '({title:document.title,readyState:document.readyState,body:document.body.innerText.slice(0,1200),root:document.querySelector("#storybook-root")?.innerHTML.slice(0,1600),errors:[...document.querySelectorAll("vite-error-overlay")].map(error=>error.shadowRoot?.innerText)})')
            throw new Error(`Vue DisplayListItem ${state.name} did not render: ${JSON.stringify(pageState)}`)
          }
          await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
          await evaluate(client, `(() => {const list=document.querySelector('.sapMList');if(${JSON.stringify(state.width ?? '')})list.style.width=${JSON.stringify(state.width ?? '')}})()`)
          if (state.overrides) {
            await evaluate(client, `(() => {const style=document.createElement('style');style.textContent='.ui5-display-list-item-visual-override{outline:1px solid rgb(192,57,43)}';document.head.append(style);const root=document.querySelector('.sapMDLI');root.classList.add('ui5-display-list-item-visual-override');root.style.borderRadius='4px'})()`)
          }
          const actual = await capture(client, state.captureSelector || '.sapMDLI')
          const refPng = PNG.sync.read(reference.png)
          const actualPng = PNG.sync.read(actual.png)
          const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
            ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
            : -1
          if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
            failures.push(`${density}/display-list-item-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP ${JSON.stringify({ htmlClass: reference.htmlClass, children: reference.children, html: reference.html })} / Vue ${JSON.stringify({ htmlClass: actual.htmlClass, children: actual.children, html: actual.html })}`)
          }
          else {
            process.stdout.write(`PASS ${density}/display-list-item-${state.name}: exact pixels and dimensions\n`)
          }
        }
      }
      const reference = referenceCaptures.get(`${density}/display-list-group`)
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-list--display-list-items&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMList .sapMDLI"))'), 'Vue ListBase with DisplayListItem controls')
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      const actual = await capture(client, '.sapMList')
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const compareWidth = Math.min(refPng.width, actualPng.width)
      const compareHeight = Math.min(refPng.height, actualPng.height)
      const refCrop = new PNG({ width: compareWidth, height: compareHeight })
      const actualCrop = new PNG({ width: compareWidth, height: compareHeight })
      PNG.bitblt(refPng, refCrop, 0, 0, compareWidth, compareHeight, 0, 0)
      PNG.bitblt(actualPng, actualCrop, 0, 0, compareWidth, compareHeight, 0, 0)
      const diff = pixelmatch(refCrop.data, actualCrop.data, undefined, compareWidth, compareHeight, { threshold: 0.05 })
      if (diff !== 0 || Math.abs(reference.width - actual.width) > 0.25 || Math.abs(reference.height - actual.height) > 0.25)
        failures.push(`${density}/display-list-group: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}`)
      else
        process.stdout.write(`PASS ${density}/display-list-group: exact list pixels and dimensions\n`)
      const boundReference = referenceCaptures.get(`${density}/bound-list`)
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-list--basic&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMList .sapMLIB"))'), 'Vue ListBase with bound items')
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      await evaluate(client, 'document.querySelector(".sapMList").style.width="24rem"')
      const boundActual = await capture(client, '.sapMList')
      const boundActualHeadingStyle = await evaluate(client, '(()=>{const e=document.querySelector(".sapMListHdrText"),s=getComputedStyle(e),r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect();return {fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,padding:s.padding,textRect:{x:t.x,y:t.y,width:t.width,height:t.height}}})()')
      const boundRefPng = PNG.sync.read(boundReference.png)
      const boundActualPng = PNG.sync.read(boundActual.png)
      const boundWidth = Math.min(boundRefPng.width, boundActualPng.width)
      const boundHeight = Math.min(boundRefPng.height, boundActualPng.height)
      const boundRefCrop = new PNG({ width: boundWidth, height: boundHeight })
      const boundActualCrop = new PNG({ width: boundWidth, height: boundHeight })
      PNG.bitblt(boundRefPng, boundRefCrop, 0, 0, boundWidth, boundHeight, 0, 0)
      PNG.bitblt(boundActualPng, boundActualCrop, 0, 0, boundWidth, boundHeight, 0, 0)
      const boundDiffImage = new PNG({ width: boundWidth, height: boundHeight })
      const boundDiff = pixelmatch(boundRefCrop.data, boundActualCrop.data, boundDiffImage.data, boundWidth, boundHeight, { threshold: 0.05 })
      if (boundDiff !== 0 && process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES === '1') {
        await Promise.all([
          writeFile(join(tempRoot, `${density}-bound-list-sap.png`), PNG.sync.write(boundRefCrop)),
          writeFile(join(tempRoot, `${density}-bound-list-vue.png`), PNG.sync.write(boundActualCrop)),
          writeFile(join(tempRoot, `${density}-bound-list-diff.png`), PNG.sync.write(boundDiffImage)),
        ])
        process.stderr.write(`Bound List failure captures retained in ${tempRoot}\n`)
      }
      if (boundDiff !== 0 || Math.abs(boundReference.width - boundActual.width) > 0.25 || Math.abs(boundReference.height - boundActual.height) > 0.25) {
        failures.push(`${density}/bound-list: pixels=${boundDiff}, bounds SAP ${boundReference.width}x${boundReference.height} / Vue ${boundActual.width}x${boundActual.height}, heading SAP ${JSON.stringify(referenceCaptures.get(`${density}/bound-list-heading-style`))} / Vue ${JSON.stringify(boundActualHeadingStyle)}`)
      }
      else {
        process.stdout.write(`PASS ${density}/bound-list: exact list pixels and dimensions\n`)
      }
    }
  }
  if (actionListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of actionListItemStates) {
        const reference = referenceCaptures.get(`${density}/action-list-item-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-actionlistitem--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMALI"))'), `Vue ActionListItem ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        if (state.interaction)
          await forcePseudoState(client, '.sapMALI', state.interaction)
        if (state.actions)
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMLIBActions .sapMLIAction"))'), 'Vue ActionListItem action')
        const actual = await capture(client, '.sapMALI')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/action-list-item-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP ${JSON.stringify({ rootClass: reference.rootClass, parentClass: reference.parentClass, htmlClass: reference.htmlClass, hover: reference.hover, hoverSelector: reference.hoverSelector, style: reference.style, children: reference.children })} / Vue ${JSON.stringify({ rootClass: actual.rootClass, parentClass: actual.parentClass, htmlClass: actual.htmlClass, hover: actual.hover, hoverSelector: actual.hoverSelector, style: actual.style, children: actual.children })}`)
          if (diff >= 0) {
            const diffImage = new PNG({ width: refPng.width, height: refPng.height })
            pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.05 })
            await Promise.all([
              writeFile(join(tempRoot, `${density}-action-list-item-${state.name}-sap.png`), reference.png),
              writeFile(join(tempRoot, `${density}-action-list-item-${state.name}-vue.png`), actual.png),
              writeFile(join(tempRoot, `${density}-action-list-item-${state.name}-diff.png`), PNG.sync.write(diffImage)),
            ])
          }
        }
        else {
          process.stdout.write(`PASS ${density}/action-list-item-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
    if (failures.some(failure => failure.includes('action-list-item-')))
      process.stderr.write(`ActionListItem failure captures retained in ${tempRoot}\n`)
  }
  if (groupHeaderListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of groupHeaderListItemStates) {
        const reference = referenceCaptures.get(`${density}/group-header-list-item-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-groupheaderlistitem--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMGHLI"))'), `Vue GroupHeaderListItem ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMGHLI')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/group-header-list-item-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}`)
        else
          process.stdout.write(`PASS ${density}/group-header-list-item-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (standardListItemOnly && !customListItemOnly && !columnListItemOnly && !separatorOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of standardListItemStates) {
        const reference = referenceCaptures.get(`${density}/standard-list-item-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-standardlistitem--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMSLI"))'), `Vue StandardListItem ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        if (state.interaction)
          await forcePseudoState(client, '.sapMSLI', state.interaction)
        const actual = await capture(client, '.sapMSLI')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        const hasMismatch = diff !== 0 || reference.width !== actual.width || reference.height !== actual.height
        if (hasMismatch)
          failures.push(`${density}/standard-list-item-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}; child metrics SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}; SAP DOM ${reference.html}; Vue DOM ${actual.html}`)
        if (diff !== 0 && process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES === '1') {
          await writeFile(join(tempRoot, `${density}-standard-list-item-${state.name}-sap.png`), reference.png)
          await writeFile(join(tempRoot, `${density}-standard-list-item-${state.name}-vue.png`), actual.png)
          process.stderr.write(`Failure captures retained in ${tempRoot}\n`)
        }
        if (!hasMismatch)
          process.stdout.write(`PASS ${density}/standard-list-item-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (customListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of customListItemStates) {
        const reference = referenceCaptures.get(`${density}/custom-list-item-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-customlistitem--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMCLI"))'), `Vue CustomListItem ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMCLI')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/custom-list-item-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}; SAP DOM ${reference.html}; Vue DOM ${actual.html}`)
        else
          process.stdout.write(`PASS ${density}/custom-list-item-${state.name}: exact pixels and dimensions\n`)
      }
    }
  }
  if (columnListItemOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of columnListItemStates) {
        const reference = referenceCaptures.get(`${density}/column-list-item-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-columnlistitem--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMListTblRow:not(.sapMListTblHeader)"))'), `Vue ColumnListItem ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMListTblRow:not(.sapMListTblHeader)')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
          failures.push(`${density}/column-list-item-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}; style SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}; child metrics SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}; SAP DOM ${reference.html}; Vue DOM ${actual.html}`)
        else
          process.stdout.write(`PASS ${density}/column-list-item-${state.name}: exact pixels and dimensions\n`)
        if ((diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) && process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES === '1') {
          const diffImage = new PNG({ width: Math.max(refPng.width, actualPng.width), height: Math.max(refPng.height, actualPng.height) })
          if (refPng.width === actualPng.width && refPng.height === actualPng.height)
            pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.05 })
          await Promise.all([
            writeFile(join(tempRoot, `${density}-column-list-item-${state.name}-sap.png`), reference.png),
            writeFile(join(tempRoot, `${density}-column-list-item-${state.name}-vue.png`), actual.png),
            writeFile(join(tempRoot, `${density}-column-list-item-${state.name}-diff.png`), PNG.sync.write(diffImage)),
          ])
          process.stderr.write(`ColumnListItem failure captures retained in ${tempRoot}\n`)
        }
      }
    }
  }
  if (labelOnly && !displayListItemOnly && !actionListItemOnly && !groupHeaderListItemOnly && !standardListItemOnly) {
    await navigate(client, `http://127.0.0.1:${server.address().port}/vue.html`)
    await waitFor(() => evaluate(client, 'typeof window.renderVueLabel === "function"'), 'Vue Label harness')
    for (const density of ['cozy', 'compact']) {
      for (const state of labelStates) {
        const reference = referenceCaptures.get(`${density}/label-${state.name}`)
        await evaluate(client, `renderVueLabel(${JSON.stringify(state.props)},${JSON.stringify(density)})`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMLabel"))'), `Vue Label ${state.name}`)
        const actual = await capture(client, '.sapMLabel')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/label-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}; styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}; SAP DOM ${reference.html}; Vue DOM ${actual.html}`)
        }
        else {
          process.stdout.write(`PASS ${density}/label-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (textOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of textStates) {
        const reference = referenceCaptures.get(`${density}/text-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-text--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMText"))'), `Vue Text ${state.name}`)
        if (state.props.wrappingType === 'Hyphenated') {
          await waitFor(() => evaluate(client, 'document.querySelector(".sapMText")?.textContent?.includes(String.fromCharCode(173))'), `Vue Text hyphenation ${state.name}`)
        }
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMText')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/text-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, text SAP ${JSON.stringify(reference.text.replaceAll('\u00AD', '<SHY>'))} / Vue ${JSON.stringify(actual.text.replaceAll('\u00AD', '<SHY>'))}, SAP ${reference.html}, Vue ${actual.html}`)
        }
        else {
          process.stdout.write(`PASS ${density}/text-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (messageStripOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of messageStripStates) {
        const reference = referenceCaptures.get(`${density}/message-strip-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-messagestrip--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMMsgStrip"))'), `Vue MessageStrip ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMMsgStrip')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/message-strip-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, SAP styles ${JSON.stringify(reference.style)} / Vue styles ${JSON.stringify(actual.style)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/message-strip-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (vboxOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of vboxStates) {
        const reference = referenceCaptures.get(`${density}/vbox-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-vbox--${state.name}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMVBox"))'), `Vue VBox ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMVBox')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/vbox-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/vbox-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (hboxOnly) {
    for (const density of ['cozy', 'compact']) {
      for (const state of hboxStates) {
        const reference = referenceCaptures.get(`${density}/hbox-${state.name}`)
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-hbox--${state.name}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMHBox"))'), `Vue HBox ${state.name}`)
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const actual = await capture(client, '.sapMHBox')
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
          ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
          : -1
        if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
          failures.push(`${density}/hbox-${state.name}: pixels=${diff}, bounds SAP ${reference.width}x${reference.height} / Vue ${actual.width}x${actual.height}, styles SAP ${JSON.stringify(reference.style)} / Vue ${JSON.stringify(actual.style)}, children SAP ${JSON.stringify(reference.children)} / Vue ${JSON.stringify(actual.children)}`)
        }
        else {
          process.stdout.write(`PASS ${density}/hbox-${state.name}: exact pixels and dimensions\n`)
        }
      }
    }
  }
  if (failures.length)
    throw new Error(failures.join('\n'))
}
finally {
  await client?.close().catch(() => {})
  server?.close()
  if (edge && edge.exitCode == null) {
    const done = once(edge, 'exit')
    edge.kill()
    await Promise.race([done, delay(5000)])
  }
  if (process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES !== '1')
    await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
