import { definePlugin, injectStyle } from '@bbg-next/plugin'
import { BbgFriends } from './element.ts'
import css from './style.css?inline'

export const setup = definePlugin(() => {
  injectStyle('bbg-plugin-friends', css)
  customElements.define('bbg-friends', BbgFriends)
})
