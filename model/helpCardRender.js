import { readFile } from 'node:fs/promises'
import { cardPage, escapeHtml, renderCard } from './cardRender.js'

const groups = [
  { title: '角色与服装', commands: [
    ['#bd2 搜索 悠丝缇亚', '查看立绘和服装序号。「搜索」也可写作「角色」。'],
    ['#bd2 测评 悠丝缇亚 4', '查第 4 套服装的强度和抽取建议，省略序号查第 1 套。']
  ] },
  { title: '当前 UP', commands: [
    ['#bd2 当前up测评', '列出当期 UP 服装和招募截止日期。'],
    ['#bd2 up测评 1', '查列表第 1 项，也可以发「#bd2 当前up测评 1」。']
  ] },
  { title: '仅限 Bot 主人', ownerOnly: true, commands: [
    ['#bd2图鉴更新', '刷新图鉴头像缓存'],
    ['#bd2更新', '更新插件代码']
  ] }
]

const tip = '查询时可以省略开头的 #，角色名和序号都可替换。'

export const helpText = ['【棕色尘埃 2 · 指令帮助】', '#bd2 帮助', ...groups.flatMap(group => [
  '', group.title, ...group.commands.map(([example, description]) => example + '\n' + description)
]), '', tip].join('\n')

export async function buildHelpCard() {
  const files = new URL('../resources/help/', import.meta.url)
  const [styles, art] = await Promise.all([
    readFile(new URL('manual.css', files), 'utf8'),
    readFile(new URL('blood-knight.webp', files), 'base64')
  ])
  const header = `<header class="help-heading"><div><p>棕色尘埃 2</p><h1>指令帮助</h1></div>
    <img alt="血骑士篇的悠丝缇亚" src="data:image/webp;base64,${art}"></header>`
  const sections = groups.map(({ title, ownerOnly, commands }) =>
    `<section${ownerOnly ? ' class="owner"' : ''}><h2>${escapeHtml(title)}</h2><dl>${commands.map(([example, description]) =>
      `<div><dt><code>${escapeHtml(example)}</code></dt><dd>${escapeHtml(description)}</dd></div>`
    ).join('')}</dl></section>`
  ).join('')
  return cardPage('指令帮助', sections, { layout: 'help', header, footerLabel: tip, extraStyles: styles })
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
