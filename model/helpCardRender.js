import { cardPage, escapeHtml, renderCard } from './cardRender.js'

const groups = [
  { title: '角色与服装', commands: [
    ['#bd2 搜索 莎赫拉查德', '查看立绘和服装序号。「搜索」也可写成「角色」。'],
    ['#bd2 测评 莎赫拉查德 2', '按图鉴序号查看评级和抽取建议。默认第 1 套。']
  ] },
  { title: '当前 UP', commands: [
    ['#bd2 当前up测评', '查看当前 UP 服装和招募截止日期。'],
    ['#bd2 up测评 1', '查看 UP 列表第 1 项。也可用「#bd2 当前up测评 1」。']
  ] },
  { title: '主人专用', commands: [
    ['#bd2图鉴更新', '刷新头像缓存，也可写作「#bd2 图鉴更新」。'],
    ['#bd2更新', '拉取插件当前分支的最新代码。']
  ] }
]

const intro = '将示例中的角色名或序号换成你想查的内容。'
const tip = '查询指令开头的 # 可以省略。'

export const helpText = ['【BD2 Wiki 插件帮助】', '#bd2 帮助', intro, ...groups.flatMap(group => [
  '', group.title, ...group.commands.map(([example, description]) => example + '\n' + description)
]), '', tip].join('\n')

export function buildHelpCard() {
  const sections = groups.map(group => `<section class="help-section">
    <h2>${escapeHtml(group.title)}</h2><dl>${group.commands.map(([example, description]) =>
      `<dt><code>${escapeHtml(example)}</code></dt><dd>${escapeHtml(description)}</dd>`
    ).join('')}</dl></section>`).join('')
  return cardPage('#bd2 帮助', `<header class="help-cover">
    <div><h1>指令手册</h1><p>${escapeHtml(intro)}</p></div>
    <div class="help-book" aria-hidden="true"><i></i><i></i></div>
  </header><div class="body">${sections}</div>`, { layout: 'help', footerLabel: tip })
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
