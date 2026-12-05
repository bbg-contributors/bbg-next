<script setup lang="ts">
import type { ArticleListModel } from '@bbg-next/view'
import { labels } from '@bbg-next/default-theme-shared'
import { useTemplateRef } from 'vue'
import { useEntrance } from '../../composables/entrance.ts'
import ArticleCard from '../article/ArticleCard.vue'

const props = defineProps<{ model: ArticleListModel }>()
const t = labels()
useEntrance(useTemplateRef('main'), () => props.model.page)
</script>

<template>
  <main ref="main">
    <div>
      <p v-if="model.articles.length === 0" class="py-12 text-muted">{{ t.empty }}</p>
      <ArticleCard v-for="card of model.articles" :key="card.slug" :card="card" />
    </div>
    <nav class="bbg-pagination flex flex-wrap gap-1" :hidden="model.totalPages <= 1">
      <a
        v-for="page of model.pageLinks"
        :key="page.href"
        :href="page.href"
        :aria-current="page.current ? 'page' : undefined"
        class="ripple rounded-[.2rem] border border-transparent px-2 py-1 text-sm text-accent underline transition-colors hover:text-accent-hover aria-[current=page]:border-control aria-[current=page]:bg-control aria-[current=page]:text-on-control aria-[current=page]:no-underline"
        >{{ page.page }}</a
      >
    </nav>
    <p class="mt-6 mb-4 text-muted" :hidden="model.totalPages <= 1">{{ t.pageOf(model.page, model.totalPages) }}</p>
  </main>
</template>
