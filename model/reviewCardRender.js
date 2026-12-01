import { cardImage, cardPage, escapeHtml, hero, renderCard } from './cardRender.js'

function colorClass(color = '') {
  const name = String(color || '').toLowerCase()
  const map = {
    orange: 'mk-orange',
    red: 'mk-red',
    yellow: 'mk-yellow',
    green: 'mk-green',
    blue: 'mk-blue'
  }
  return map[name] || ''
}

function renderInlineWithBold(text = '') {
  const parts = String(text).split(/(\*{2}[\s\S]*?\*{2})/g)
  let html = ''

  for (const part of parts) {
    if (!part) continue
    if (/^\*{2}[\s\S]*\*{2}$/.test(part)) {
      const inner = part.slice(2, -2)
      html += `<strong>${escapeHtml(inner)}</strong>`
      continue
    }
    html += escapeHtml(part)
  }

  return html
}

function renderMarkedText(raw = '', fallback = '') {
  const input = String(raw || fallback || '')
    .replace(/\*{3}([a-zA-Z]+)\*{3}([\s\S]*?)\*{3}/g, '***$1 $2***')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')

  const pattern = /\*{3}([a-zA-Z]+)(?:\s+)?([\s\S]*?)\*{3}/g
  let lastIndex = 0
  let result = ''
  let match

  while ((match = pattern.exec(input)) !== null) {
    result += renderInlineWithBold(input.slice(lastIndex, match.index))

    const cls = colorClass(match[1])
    const innerRaw = String(match[2] || '').replace(/^[：:]\s*/, '')
    const inner = renderInlineWithBold(innerRaw)
    result += cls ? `<span class="${cls}">${inner}</span>` : inner
    lastIndex = pattern.lastIndex
  }

  result += renderInlineWithBold(input.slice(lastIndex))
  result = result
    .replace(/\*{3}[a-zA-Z]+/g, '')
    .replace(/\*{3}/g, '')
    .replace(/\*{2}/g, '')
    .replace(/\n/g, '<br/>')

  return result.trim()
}


export async function buildReviewCard(data) {
  const art = await cardImage(data.illustration)
  const portrait = art || await cardImage(data.roleIcon)
  const header = hero({ title: data.skinName, eyebrow: data.roleName, image: portrait, bust: !art,
    note: data.level ? '强度评级  ' + data.level : '' })
  const scene = data.scene || {}
  const scores = [['gjl', '推图/塔'], ['fyl', 'BOSS'], ['mfl', '末日'], ['pvp', 'PVP']].map(([key, label]) =>
    `<div class="score"><small>${escapeHtml(scene[key + 'Label'] || label)}</small><b>${escapeHtml(scene[key + 'Value'] || '—')}</b></div>`
  ).join('')
  const verdict = [[data.mustTakeRaw, data.mustTake], [data.mustTakeValueRaw, data.mustTakeValue]]
    .map(([raw, value]) => renderMarkedText(raw, value)).filter(Boolean).join(' · ')
  const sections = [['抽取建议', 'advice'], ['强度分析', 'strength'], ['环境分析', 'environment']].map(([title, key]) =>
    `<section class="analysis"><h2>${title}</h2>${key === 'advice' && verdict ? `<div class="verdict">${verdict}</div>` : ''}
    <p>${renderMarkedText(data[key + 'Raw'], data[key] || '暂无资料')}</p></section>`
  ).join('')
  return cardPage('服装测评', header + `<div class="body"><div class="scores">${scores}</div>${sections}</div>`, { attr: data.attr })
}

export const renderReviewCard = data => renderCard(buildReviewCard, data)
