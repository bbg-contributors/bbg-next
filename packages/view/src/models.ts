export interface NavLink {
  readonly label: string
  readonly href: string
  /** Leads to what is on screen, so a theme can mark it */
  readonly current: boolean
}

/** A view every site has, as opposed to a page. Unlabelled: what to call it is the theme's wording */
export interface ViewLink {
  readonly href: string
  readonly current: boolean
}

/** Something a plugin offers wherever the reader is, a search say */
export interface ShellAction {
  readonly label: string
  /** An SVG's markup, drawn in `currentColor`, for you to size */
  readonly icon: string
  /** Key combination that also triggers `run`, such as `⌘K`, for a bar that shows key hints */
  readonly shortcut?: string
  readonly run: () => void
}

/** Sent again whenever it changes, as the `current` flags follow the reader. The shell stays on screen throughout, so update only what differs rather than drawing it anew */
export interface ShellModel {
  readonly title: string
  readonly description: string
  /** Already rendered from markdown */
  readonly footerHtml: string
  /** The article list, current on every page of it rather than only the first */
  readonly home: ViewLink
  /** Current on a tag's page too, which is the archive narrowed to one tag */
  readonly archive: ViewLink
  readonly links: readonly NavLink[]
  /** In the plugins' load order, and the same for the whole visit: draw each as a button among your bar's controls, its icon and label on it, calling `run` when pressed */
  readonly actions: readonly ShellAction[]
}

export interface TagLink {
  readonly name: string
  /** The tag's page */
  readonly href: string
}

export interface ArticleCard {
  readonly slug: string
  readonly title: string
  readonly excerpt: string
  readonly tags: readonly TagLink[]
  readonly created: number
  readonly updated: number
  readonly pinned: boolean
  readonly href: string
}

export interface PageLink {
  readonly page: number
  readonly href: string
  readonly current: boolean
}

export interface ArticleListModel {
  readonly articles: readonly ArticleCard[]
  readonly page: number
  readonly totalPages: number
  readonly pageLinks: readonly PageLink[]
}

/** The archive, or one tag's page of it. Grouping the articles, by year or by tag, is the theme's call */
export interface ArchiveModel {
  /** Set on a tag's page, and then `articles` holds only those carrying it */
  readonly tag: string | null
  /** Newest first: pinning plays no part here */
  readonly articles: readonly ArticleCard[]
}

/** A neighbouring article, for a way from one to the next */
export interface ArticleLink {
  readonly title: string
  readonly href: string
}

export interface ArticleModel {
  readonly title: string
  readonly tags: readonly TagLink[]
  readonly created: number
  readonly updated: number
  /** Safe to insert: rendered with raw HTML disabled. Put it into an element of class `bbg-content`, where plugins find the document itself. A markdown heading opens with an empty `a.bbg-anchor` permalink, left for the theme to draw, a task list is a `ul.bbg-task-list` whose `li.bbg-task` items open with a disabled `input.bbg-task-checkbox`, and a fence named after a `bbg-` element comes out as that element */
  readonly html: string
  /** So a theme can mark it unlisted */
  readonly unlisted: boolean
  /** The listed article written just before this one, `null` for the first. Pinning plays no part, and an unlisted article has neither neighbour */
  readonly previous: ArticleLink | null
  /** The one written just after, `null` for the latest */
  readonly next: ArticleLink | null
}

export interface PageModel {
  readonly title: string
  /** Rendered and placed as an article's is */
  readonly html: string
}
