import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, onMounted, ref } from 'vue'
import Ui5VariantManagement from './Ui5VariantManagement.vue'

const meta = {
  title: 'sap.m/VariantManagement',
  component: Ui5VariantManagement,
  args: {
    selectedKey: 'personal',
    defaultKey: 'standard',
    modified: true,
    items: [
      { key: 'standard', title: 'Standard', favorite: true },
      { key: 'personal', title: 'My View', favorite: true, changeable: true, remove: true },
      { key: 'quarterly', title: 'Quarterly Analysis', favorite: false },
    ],
  },
} satisfies Meta<typeof Ui5VariantManagement>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const ErrorState: Story = { args: { inErrorState: true } }

export const ManageViews: Story = {
  render: args => ({
    components: { Ui5VariantManagement },
    setup() {
      const variantManagement = ref<{ openManagementDialog: () => unknown } | null>(null)
      onMounted(() => variantManagement.value?.openManagementDialog())
      return { args, variantManagement }
    },
    template: '<ui5-variant-management id="variant-management-manage-views" ref="variantManagement" v-bind="args" />',
  }),
}

export const RoleContexts: Story = {
  args: {
    supportContexts: false,
    items: [
      { key: 'standard', title: 'Standard', favorite: true, contexts: { role: [] } },
      { key: 'finance', title: 'Finance', favorite: false, remove: true, contexts: { role: ['finance'] } },
    ],
  },
  render: args => ({
    components: { Ui5VariantManagement },
    setup() {
      const variantManagement = ref<{ openManagementDialog: (createAlways?: boolean, styleClass?: string, rolesComponentContainer?: unknown) => unknown } | null>(null)
      const selectedContexts = ref<{ role: string[] }>({ role: [] })
      const rolesAdapter = {
        getSelectedContexts: () => selectedContexts.value,
        setSelectedContexts: (contexts: Record<string, unknown>) => selectedContexts.value = contexts as { role: string[] },
        hasErrorsAndShowErrorMessage: () => false,
      }
      const hasFinanceRole = computed(() => selectedContexts.value.role.includes('finance'))
      function updateFinanceRole(updateContexts: (contexts: Record<string, unknown>) => void, selected: boolean) {
        updateContexts({ role: selected ? ['finance'] : [] })
      }
      onMounted(() => variantManagement.value?.openManagementDialog(false, 'key-user', rolesAdapter))
      return { args, variantManagement, hasFinanceRole, updateFinanceRole }
    },
    template: `<ui5-variant-management id="variant-management-role-contexts" ref="variantManagement" v-bind="args">
      <template #roles="{ updateContexts }">
        <label class="sapMVarMngmtRolesExample"><input type="checkbox" :checked="hasFinanceRole" @change="updateFinanceRole(updateContexts, $event.target.checked)" /> Finance</label>
      </template>
    </ui5-variant-management>`,
  }),
}
