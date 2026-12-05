<script setup lang="ts">
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5DynamicPage from '@ui5-vue/components/Ui5DynamicPage.vue'
import Ui5DynamicPageAccessibleLandmarkInfo from '@ui5-vue/components/Ui5DynamicPageAccessibleLandmarkInfo.vue'
import Ui5DynamicPageHeader from '@ui5-vue/components/Ui5DynamicPageHeader.vue'
import Ui5DynamicPageTitle from '@ui5-vue/components/Ui5DynamicPageTitle.vue'
import Ui5Input from '@ui5-vue/components/Ui5Input.vue'
import Ui5Text from '@ui5-vue/components/Ui5Text.vue'
import Ui5Title from '@ui5-vue/components/Ui5Title.vue'
import { ref } from 'vue'

withDefaults(defineProps<{ part?: 'title' | 'header' | 'composed' }>(), { part: 'composed' })
const expanded = ref(true)
</script>

<template>
  <Ui5DynamicPageTitle v-if="part === 'title'" toggle-enabled>
    <template #breadcrumbs>
      <nav aria-label="Breadcrumb">
        Sales / Orders
      </nav>
    </template>
    <template #expandedHeading>
      <Ui5Title text="Customer order" level="H1" />
    </template>
    <template #snappedHeading>
      <Ui5Title text="Order 3201" level="H1" />
    </template>
    <template #snappedTitleOnMobile>
      <Ui5Title text="Order 3201" level="H2" />
    </template>
    <template #expandedContent>
      <Ui5Text text="Submitted on 18 November" />
    </template>
    <template #snappedContent>
      <Ui5Text text="Submitted" />
    </template>
    <template #actions>
      <Ui5Button text="Edit" />
    </template>
    <template #navigationActions>
      <Ui5Button icon="sap-icon://nav-back" tooltip="Back to orders" />
    </template>
  </Ui5DynamicPageTitle>

  <template v-else-if="part === 'header'">
    <Ui5Button text="Show order filters" @press="expanded = true" />
    <Ui5DynamicPageHeader v-model:expanded="expanded" collapsible label="Order filters">
      <Ui5Input aria-label="Order number" placeholder="Order number" />
    </Ui5DynamicPageHeader>
  </template>

  <div v-else style="height: 32rem">
    <Ui5DynamicPage>
      <template #title>
        <Ui5DynamicPageTitle>
          <template #heading>
            <Ui5Title text="Customer orders" level="H1" />
          </template>
        </Ui5DynamicPageTitle>
      </template>
      <template #header>
        <Ui5DynamicPageHeader>
          <Ui5Input aria-label="Order number" placeholder="Order number" />
        </Ui5DynamicPageHeader>
      </template>
      <template #landmarkInfo>
        <Ui5DynamicPageAccessibleLandmarkInfo root-role="Main" root-label="Orders" header-content-label="Order filters" />
      </template>
      <Ui5Text text="Filter orders by their order number." />
    </Ui5DynamicPage>
  </div>
</template>
