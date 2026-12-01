import { readFile } from 'node:fs/promises'
import { cardPage, escapeHtml, renderCard } from './cardRender.js'

const groups = [
  { title: '角色与服装', icon: 'sword', commands: [
    ['#bd2 搜索 悠丝缇亚', '看角色立绘和服装序号。「搜索」也可写成「角色」。'],
    ['#bd2 测评 悠丝缇亚 4', '看第 4 套服装的评级和抽取建议。默认第 1 套。']
  ] },
  { title: '当前 UP', icon: 'ticket', commands: [
    ['#bd2 当前up测评', '查看当前 UP 服装和招募截止日期。'],
    ['#bd2 up测评 1', '看列表第 1 项，也可发「#bd2 当前up测评 1」。']
  ] },
  { title: '主人专用', icon: 'key', commands: [
    ['#bd2图鉴更新', '刷新头像缓存，也可写作「#bd2 图鉴更新」。'],
    ['#bd2更新', '拉取插件当前分支的最新代码。']
  ] }
]

const intro = '将示例中的角色名或序号换成你想查的内容。'
const tip = '查询指令开头的 # 可以省略。'

export const helpText = ['【BD2 Wiki 插件帮助】', '#bd2 帮助', intro, ...groups.flatMap(group => [
  '', group.title, ...group.commands.map(([example, description]) => example + '\n' + description)
]), '', tip].join('\n')

export async function buildHelpCard() {
  const files = new URL('../resources/help/', import.meta.url)
  const [styles, justia, lathel] = await Promise.all([
    readFile(new URL('manual.css', files), 'utf8'),
    readFile(new URL('justia.webp', files), 'base64'),
    readFile(new URL('lathel.webp', files), 'base64')
  ])
  const sections = groups.map(group => `<section class="help-section">
    <h2><i aria-hidden="true" class="sigil ${group.icon}"></i>${escapeHtml(group.title)}</h2>
    <dl>${group.commands.map(([example, description]) =>
      `<dt><code>${escapeHtml(example)}</code></dt><dd>${escapeHtml(description)}</dd>`
    ).join('')}</dl></section>`).join('')
  return cardPage('#bd2 帮助', `<header class="cartridge">
    <div class="grip" aria-hidden="true"></div>
    <div class="pack-label">
      <div class="skyline" aria-hidden="true"></div>
      <img class="pack-art lathel" src="data:image/webp;base64,${lathel}" alt="拉德尔 · 草药猎人">
      <img class="pack-art justia" src="data:image/webp;base64,${justia}" alt="悠丝缇亚 · 皎洁死神">
      <div class="pack-type">
        <div class="pack-logo" lang="en" aria-label="Brown Dust II"><span>Brown<br>Dust</span><b>II</b></div>
        <h1>冒险指令卡带</h1>
      </div>
      <div class="cast">拉德尔 <i>×</i> 悠丝缇亚</div>
    </div>
    <div class="socket" aria-hidden="true"><i></i></div>
  </header><div class="manual">${sections}</div>`, { layout: 'help', footerLabel: tip, extraStyles: styles })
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
