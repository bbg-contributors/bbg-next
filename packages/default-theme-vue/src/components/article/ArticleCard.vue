<script setup lang="ts">
import type { ArticleCard } from '@bbg-next/view'
import { labels } from '@bbg-next/default-theme-shared'
import { Pin } from '@lucide/vue'
import MetaRow from '../meta/MetaRow.vue'
import Icon from '../ui/Icon.vue'

defineProps<{ card: ArticleCard }>()
const t = labels()
</script>

<template>
  <article class="bbg-card my-7.5 rounded-md bg-surface p-5 shadow-card">
    <!-- As in the original, a pinned card shows only its label and title -->
    <div v-if="card.pinned" class="text-muted"><Icon :icon="Pin" /> {{ t.pinned }}</div>
    <h2 class="bbg-card-title mb-2 fs-2 leading-[1.2] font-medium">
      <a
        :href="card.href"
        class="relative text-accent before:absolute before:inset-x-0 before:bottom-0 before:h-0.5 before:scale-x-0 before:bg-accent before:transition-transform before:duration-300 hover:text-accent-hover hover:before:scale-x-100"
        >{{ card.title }}</a
      >
    </h2>
    <template v-if="!card.pinned">
      <MetaRow :card="card" />
      <p v-if="card.excerpt !== ''" class="mt-6 mb-4">{{ card.excerpt }}</p>
    </template>
  </article>
</template>
