import { readFile } from 'node:fs/promises'
import { cardPage, escapeHtml, renderCard } from './cardRender.js'

const groups = [
  { title: '角色与服装', icon: 'sword', commands: [
    ['#bd2 搜索 悠丝缇亚', '查立绘和服装序号。「搜索」也可写作「角色」。'],
    ['#bd2 测评 悠丝缇亚 4', '按服装序号查强度和抽取建议，默认第 1 套。']
  ] },
  { title: '当前 UP', icon: 'ticket', commands: [
    ['#bd2 当前up测评', '列出当期服装与招募截止日期。'],
    ['#bd2 up测评 1', '查列表第 1 项，也可用「当前up测评 1」。']
  ] },
  { title: '主人专用', icon: 'key', commands: [
    ['#bd2图鉴更新', '刷新图鉴头像缓存。'],
    ['#bd2更新', '拉取当前分支的新代码。']
  ] }
]

const intro = '将示例中的角色名或序号换成你想查的内容。'
const tip = '查询指令开头的 # 可以省略。'

export const helpText = ['【BD2 Wiki 插件帮助】', '#bd2 帮助', intro, ...groups.flatMap(group => [
  '', group.title, ...group.commands.map(([example, description]) => example + '\n' + description)
]), '', tip].join('\n')

export async function buildHelpCard() {
  const files = new URL('../resources/help/', import.meta.url)
  const [styles, titleFont, cover, sections] = await Promise.all([
    readFile(new URL('manual.css', files), 'utf8'),
    readFile(new URL('cover-title.woff2', files), 'base64'),
    readFile(new URL('dusk.webp', files), 'base64'),
    Promise.all(groups.map(async group => {
      const illustration = await readFile(new URL(group.icon + '.webp', files), 'base64')
      return `<section class="folio-section section-${group.icon}">
        <img class="item-art" alt="" src="data:image/webp;base64,${illustration}">
        <h2>${escapeHtml(group.title)}</h2><dl>${group.commands.map(([example, description]) =>
          `<div><dt><code>${escapeHtml(example)}</code></dt><dd>${escapeHtml(description)}</dd></div>`
        ).join('')}</dl>
      </section>`
    }))
  ])
  const fontFace = `@font-face { font-family: HelpBrush; src: url(data:font/woff2;base64,${titleFont}) format('woff2'); }`
  return cardPage('#bd2 帮助', `<header class="frontispiece">
    <img class="cover-art" alt="暮色石桥上的悠丝缇亚与拉德尔" src="data:image/webp;base64,${cover}">
    <div class="cover-type"><span lang="en">Brown Dust II</span><h1>冒险手册</h1></div>
  </header><div class="folio">${sections.join('')}</div>`, {
    layout: 'help', footerLabel: tip, extraStyles: fontFace + styles
  })
}

// The manual is identical for every chat. Share the first render and retry after a fallback.
let cached
export function renderHelpCard() {
  cached ??= renderCard(buildHelpCard).then(image => {
    if (!image) cached = undefined
    return image
  })
  return cached
}
