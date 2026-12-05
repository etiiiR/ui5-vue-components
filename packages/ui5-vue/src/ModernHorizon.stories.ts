import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent, ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import Ui5GenericTile from './Ui5GenericTile.vue'
import Ui5IconTabBar from './Ui5IconTabBar.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5List from './Ui5List.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5Panel from './Ui5Panel.vue'
import Ui5RadioButton from './Ui5RadioButton.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Select from './Ui5Select.vue'
import Ui5Slider from './Ui5Slider.vue'
import Ui5Switch from './Ui5Switch.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5TileContent from './Ui5TileContent.vue'
import Ui5Title from './Ui5Title.vue'

/**
 * Modern Horizon is a frosted-glass theme: translucent surfaces that blur the wallpaper behind them, large radii, rim
 * light on every edge and soft shadows. It comes dark (glowing light on near-black) and light (pastel wallpaper). Pick it in the Theme menu of the
 * Storybook toolbar, or call `applyUi5Theme('sap_modern_horizon')` or `applyUi5Theme('sap_modern_horizon_light')`. This page shows the controls side by side.
 */
const meta = {
  title: 'Themes/Modern Horizon',
  parameters: { layout: 'fullscreen' },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const components = {
  Ui5Button,
  Ui5CheckBox,
  Ui5GenericTile,
  Ui5IconTabBar,
  Ui5Input,
  Ui5Label,
  Ui5List,
  Ui5MessageStrip,
  Ui5Panel,
  Ui5RadioButton,
  Ui5SearchField,
  Ui5SegmentedButton,
  Ui5Select,
  Ui5Slider,
  Ui5Switch,
  Ui5Text,
  Ui5TileContent,
  Ui5Title,
}

/** Controls, containers and messages on the Modern Horizon wallpaper. Select "Modern Horizon" in the Theme menu. */
export const Showcase: Story = {
  globals: { ui5Theme: 'sap_modern_horizon' },
  render: () => defineComponent({
    components,
    setup() {
      const view = ref('week')
      const notifications = ref(true)
      const sync = ref(false)
      const volume = ref(60)
      return {
        view,
        notifications,
        sync,
        volume,
        products: [
          { id: '1', title: 'Notebook Basic 15', description: 'Computer system' },
          { id: '2', title: 'Comfort Easy', description: 'Recreation' },
          { id: '3', title: 'Ergo Screen', description: 'Flat screen monitor' },
        ],
        tabs: [{ key: 'overview', text: 'Overview' }, { key: 'details', text: 'Details' }, { key: 'history', text: 'History' }],
        views: [{ key: 'day', text: 'Day' }, { key: 'week', text: 'Week' }, { key: 'month', text: 'Month' }],
        suppliers: ['Very Best Screens', 'Smartcards', 'Technocom'],
      }
    },
    template: `
      <main style="display:grid;gap:1.25rem;padding:1.5rem;max-width:64rem;margin:0 auto;font-family:var(--sapFontFamily)">
        <header style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap">
          <Ui5Title text="Modern Horizon" level="H2" />
          <Ui5SearchField placeholder="Search" width="16rem" />
          <Ui5SegmentedButton v-model:selected-key="view" :items="views" />
          <span style="flex:1" />
          <Ui5Button text="Cancel" />
          <Ui5Button text="Save" type="Emphasized" />
        </header>

        <section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:1.25rem">
          <Ui5Panel header-text="Buttons" width="100%">
            <div style="display:flex;gap:.5rem;flex-wrap:wrap;padding:1rem">
              <Ui5Button text="Default" />
              <Ui5Button text="Emphasized" type="Emphasized" />
              <Ui5Button text="Transparent" type="Transparent" />
              <Ui5Button text="Accept" type="Accept" />
              <Ui5Button text="Reject" type="Reject" />
              <Ui5Button text="Disabled" :enabled="false" />
            </div>
          </Ui5Panel>
          <Ui5Panel header-text="Selection" width="100%">
            <div style="display:grid;gap:.75rem;padding:1rem;justify-items:start">
              <label style="display:flex;align-items:center;gap:.75rem"><Ui5Switch v-model:state="notifications" /> Notifications</label>
              <label style="display:flex;align-items:center;gap:.75rem"><Ui5Switch v-model:state="sync" /> Sync over Wi-Fi only</label>
              <Ui5CheckBox text="Remember me" :model-value="true" />
              <Ui5RadioButton text="Option" :selected="true" />
              <div style="width:100%"><Ui5Slider v-model:value="volume" /></div>
            </div>
          </Ui5Panel>
          <Ui5Panel header-text="Form" width="100%">
            <div style="display:grid;gap:.75rem;padding:1rem">
              <Ui5Input model-value="HT-1000" aria-label="Product ID" class="w-full" />
              <Ui5Select model-value="Smartcards" :items="suppliers" aria-label="Supplier" width="100%" />
              <Ui5Input aria-label="Quantity" placeholder="Quantity" value-state="Error" value-state-text="Enter a quantity." class="w-full" />
            </div>
          </Ui5Panel>
        </section>

        <section style="display:grid;gap:.75rem">
          <Ui5MessageStrip text="The document was saved successfully." type="Success" show-icon />
          <Ui5MessageStrip text="Your changes have not been saved." type="Warning" show-icon show-close-button />
          <Ui5MessageStrip text="The requested data could not be loaded." type="Error" show-icon />
          <Ui5MessageStrip text="A new version is available." type="Information" show-icon />
        </section>

        <section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:1.25rem;align-items:start">
          <Ui5List header-text="Products" :items="products" background-design="Solid" />
          <div style="display:grid;gap:1.25rem">
            <Ui5IconTabBar selected-key="overview" :items="tabs">
              <template #content="{ item }"><div style="padding:1rem"><Ui5Text :text="'Content for ' + item?.text" /></div></template>
            </Ui5IconTabBar>
            <div style="display:flex;gap:1rem;flex-wrap:wrap">
              <Ui5GenericTile header="Revenue" subheader="This quarter"><Ui5TileContent footer="Updated today"><Ui5Text text="$4.2M" /></Ui5TileContent></Ui5GenericTile>
              <Ui5GenericTile header="Open orders" subheader="Europe"><Ui5TileContent footer="Updated 5 min ago"><Ui5Text text="128" /></Ui5TileContent></Ui5GenericTile>
            </div>
          </div>
        </section>
      </main>
    `,
  }),
}

/** The same page in the light variant: light glass over a pastel wallpaper. */
export const ShowcaseLight: Story = {
  ...Showcase,
  globals: { ui5Theme: 'sap_modern_horizon_light' },
}
