import { cardImage, cardPage, escapeHtml, hero, renderCard, thumb } from './cardRender.js'

export async function buildRoleCard(role) {
  const initial = role.skins.find(s => s.isInitial) || role.skins[0]
  const [art, icons] = await Promise.all([
    cardImage(initial?.illustration),
    Promise.all(role.skins.map(s => cardImage(s.icon)))
  ])
  const portrait = art || icons[role.skins.indexOf(initial)] || await cardImage(role.icon)
  const header = hero({
    title: role.name, eyebrow: [role.star, role.attr && role.attr + '属性'].filter(Boolean).join('  /  '),
    meta: [role.damage, role.birthday && '生日 ' + role.birthday].filter(Boolean),
    image: portrait, bust: !art
  })
  const rows = role.skins.map((s, i) => {
    const costs = [s.sp && 'SP ' + s.sp, s.cd && '冷却 ' + s.cd].filter(Boolean).join('  ·  ')
    const skill = s.skillSummary || ''
    return `<article class="entry">${thumb(icons[i], s.name)}<div>
      <div class="rowtitle"><span class="num">${String(i + 1).padStart(2,'0')}</span><h3>${escapeHtml(s.name || '未命名服装')}</h3>
      ${s.isInitial ? '<span class="tag">初始</span>' : ''}</div>
      ${costs ? `<div class="cost">${escapeHtml(costs)}</div>` : ''}
      ${skill ? `<p class="summary">${escapeHtml(skill.length > 80 ? skill.slice(0,80) + '…' : skill)}</p>` : ''}
    </div></article>`
  }).join('')
  return cardPage('角色图鉴', header + `<section class="body"><div class="section-title"><h2>服装图鉴</h2><span class="count">${role.skins.length} 套</span></div>${rows || '<p class="empty">暂无服装资料</p>'}</section>`, {
    attr: role.attr, hint: role.skins.length ? `#bd2 测评 ${role.name} 1` : ''
  })
}

export const renderRoleCard = role => renderCard(buildRoleCard, role)
