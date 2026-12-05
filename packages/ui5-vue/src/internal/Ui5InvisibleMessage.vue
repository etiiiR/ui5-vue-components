<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { invisibleMessageTexts, isInvisibleMessageOwner, registerInvisibleMessageConsumer, unregisterInvisibleMessageConsumer } from './invisibleMessage'

/** Static-area live regions of sap.ui.core.InvisibleMessage; rendered once no matter how many controls use announce(). */
const consumer = registerInvisibleMessageConsumer()
onBeforeUnmount(() => unregisterInvisibleMessageConsumer(consumer))
const polite = invisibleMessageTexts.Polite
const assertive = invisibleMessageTexts.Assertive
</script>

<template>
  <Teleport v-if="isInvisibleMessageOwner(consumer)" to="body">
    <div class="sapUiInvisibleMessageArea" style="height: 0; width: 0; overflow: hidden; position: absolute;">
      <span id="__invisibleMessage-polite" class="sapUiInvisibleMessagePolite" role="status" aria-live="polite">{{ polite }}</span>
      <span id="__invisibleMessage-assertive" class="sapUiInvisibleMessageAssertive" role="status" aria-live="assertive">{{ assertive }}</span>
    </div>
  </Teleport>
</template>
