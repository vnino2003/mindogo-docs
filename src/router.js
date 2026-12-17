// Minimal hash router: #/page or #/page/anchor (deep link to a section).
import { reactive } from 'vue'
import { pageById } from './data/pages.js'

export const route = reactive({ page: 'overview', anchor: '' })

function parse() {
  const [page = '', anchor = ''] = location.hash.replace(/^#\/?/, '').split('/')
  route.page = pageById[page] ? page : 'overview'
  route.anchor = decodeURIComponent(anchor)
}

window.addEventListener('hashchange', parse)
parse()

export const href = (page, anchor) => `#/${page}${anchor ? '/' + anchor : ''}`
export function go(page, anchor) {
  const h = href(page, anchor)
  if (location.hash === h) parse()
  else location.hash = h
}
