<script setup lang="ts">
import type { ShellAction, ShellModel } from '@bbg-next/view'
import { labels } from '@bbg-next/default-theme-shared'
import { Menu } from '@lucide/vue'
import { ref } from 'vue'
import Banner from '../ui/Banner.vue'
import IconButton from '../ui/IconButton.vue'
import NavLink from './NavLink.vue'

defineProps<{ model: ShellModel }>()
const t = labels()
const open = ref(false)

// The bar stays on screen when a link is followed, so the menu has to fold itself.
function fold(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest('a') !== null) open.value = false
}

function press(action: ShellAction): void {
  open.value = false
  action.run()
}
</script>

<template>
  <header class="fixed inset-x-0 top-0 z-10 bg-bar text-on-bar shadow-bar">
    <div class="flex flex-wrap items-center px-3" @click="fold">
      <a :href="model.home.href" class="mr-4 py-2.5 font-bold">{{ model.title }}</a>
      <IconButton
        class="ml-auto cursor-pointer rounded px-3 py-1 text-xl lg:hidden"
        :label="t.menu"
        :icon="Menu"
        @click="open = !open"
      />
      <div
        class="hidden basis-full flex-col pb-2 data-open:flex lg:flex lg:grow lg:basis-auto lg:flex-row lg:pb-0"
        :data-open="open ? '' : undefined"
      >
        <NavLink :link="model.home">{{ t.articles }}</NavLink>
        <NavLink :link="model.archive">{{ t.archive }}</NavLink>
        <nav class="bbg-site-nav flex flex-col lg:flex-row">
          <NavLink v-for="page of model.links" :key="page.href" :link="page">{{ page.label }}</NavLink>
        </nav>
        <div class="mt-1.5 flex flex-wrap items-center gap-2 pb-1 lg:mt-0 lg:mr-1 lg:ml-auto lg:pb-0">
          <button
            v-for="action of model.actions"
            :key="action.label"
            type="button"
            class="group ripple inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-on-bar/20 bg-on-bar/12 pr-3 pl-2.5 text-sm leading-none text-on-bar/95 transition-colors duration-100 after:absolute after:inset-x-0 after:top-1/2 after:h-10 after:-translate-y-1/2 hover:border-on-bar/35 hover:bg-on-bar/20 hover:text-on-bar focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-bar active:bg-on-bar/26 lg:h-8 lg:pointer-fine:has-[kbd]:pr-1.5"
            @click="press(action)"
          >
            <span
              class="grid size-3.75 shrink-0 place-items-center opacity-80 transition-opacity duration-100 *:block *:size-full group-hover:opacity-100"
              aria-hidden="true"
              v-html="action.icon"
            />
            <span>{{ action.label }}</span>
            <kbd
              v-if="action.shortcut !== undefined"
              aria-hidden="true"
              class="ml-1 hidden h-5 place-items-center rounded-[4px] border border-on-bar/18 bg-on-bar/12 px-1.5 font-sans text-[11px] leading-none font-medium text-on-bar/80 lg:pointer-fine:inline-grid"
              >{{ action.shortcut }}</kbd
            >
          </button>
        </div>
      </div>
    </div>
  </header>
  <div class="column">
    <Banner :title="model.title">
      <p v-if="model.description !== ''" class="mb-4 text-xl">{{ model.description }}</p>
    </Banner>
  </div>
</template>
