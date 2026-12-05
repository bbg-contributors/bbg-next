import type { ThemeContext } from '@bbg-next/view'
import { decorate } from '@bbg-next/default-theme-shared'
import { defineTheme } from '@bbg-next/view'
import { BbgFooter } from './shell/BbgFooter.ts'
import { BbgNav } from './shell/BbgNav.ts'
import { tools } from './shell/tools.ts'
import css from './style.css?inline'
import { BbgArchiveView } from './views/BbgArchiveView.ts'
import { BbgArticleList } from './views/BbgArticleList.ts'
import { BbgArticleView } from './views/BbgArticleView.ts'
import { BbgPageView } from './views/BbgPageView.ts'

export function register(context: ThemeContext): void {
  defineTheme('bbg-default-theme', css, {
    header: BbgNav,
    footer: BbgFooter,
    articleList: BbgArticleList,
    archive: BbgArchiveView,
    article: BbgArticleView,
    page: BbgPageView,
  })

  decorate(context)
  document.body.append(tools(context.colorScheme))
}
