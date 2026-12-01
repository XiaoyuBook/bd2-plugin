import { cardImage, cardPage, escapeHtml, renderCard, thumb } from './cardRender.js'

export async function buildUpListCard(items = []) {
  const rows = await Promise.all(items.map(async (item, index) =>
    `<article class="entry">${thumb(await cardImage(item.avatar), item.title)}<div>
      <div class="rowtitle"><span class="num">${String(index + 1).padStart(2, '0')}</span><h3>${escapeHtml(item.title)}</h3></div>
      <div class="cost">截止　${escapeHtml(item.endTime || '待公布')}</div></div></article>`
  ))
  const body = rows.length ? rows.join('') : '<p class="empty">图鉴中暂无进行中的招募。</p>'
  return cardPage('招募日程', `<header class="list-head"><h1>当前 UP</h1><div class="small">${items.length} 套服装</div></header>
    <section class="body">${body}</section>`, { layout: 'up', hint: items.length ? '#bd2 up测评 1' : '' })
}

export const renderUpListCard = items => renderCard(buildUpListCard, items)
