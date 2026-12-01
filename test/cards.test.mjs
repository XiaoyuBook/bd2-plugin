import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchCurrentUpReviews, getRoleIndex, getRoleReviewByContentId } from '../model/gamekeeRoleService.js'
import { buildRoleCard } from '../model/roleCardRender.js'
import { buildReviewCard } from '../model/reviewCardRender.js'
import { buildUpListCard } from '../model/upListRender.js'
import { buildHelpCard, helpText } from '../model/helpCardRender.js'

test('the help pack includes its character art offline and matches the text commands', async (t) => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('help should work offline'))
  const html = await buildHelpCard()
  const illustrations = [...html.matchAll(/<img[^>]+src="data:image\/webp;base64,([^"]+)"/g)]
  assert.equal(illustrations.length, 4)
  for (const [, data] of illustrations) {
    assert.equal(Buffer.from(data, 'base64').toString('ascii', 8, 12), 'WEBP')
  }
  const font = html.match(/data:font\/woff2;base64,([^)]*)\)/)
  assert.equal(Buffer.from(font[1], 'base64').toString('ascii', 0, 4), 'wOF2')
  const commands = [...html.matchAll(/<code>([^<]+)<\/code>/g)]
  assert.equal(commands.length, 6)
  for (const [, cmd] of commands) assert.ok(helpText.includes(cmd))
})

test('cards keep display order while reviews follow the costume code', async (t) => {
  const future = Math.floor(Date.now() / 1000) + 86400
  const role = { name: '角色甲', content_id: 24, skin: [
    { name: '新服装', name_code: '24-3', end_at: future },
    { name: '原服装', name_code: '24-1', end_at: 1 }
  ] }
  t.mock.method(globalThis, 'fetch', async url => {
    const { pathname } = new URL(url)
    if (pathname.endsWith('query-role-list')) return Response.json({ code: 0, data: { role: [{ children: [role] }] } })
    if (pathname === '/v1/content/detail/24') return Response.json({ code: 0, data: { content_tj_eq_cdn: '//api-cdn.gamekee.com/review.json' } })
    assert.equal(pathname, '/review.json')
    return Response.json({ content: JSON.stringify({ style3: { level: 'T1', adviceValue: '测试建议' } }) })
  })
  const { roles } = await getRoleIndex(true)
  const [costume] = roles[0].skins
  const up = await fetchCurrentUpReviews()
  assert.deepEqual(up.map(i => i.title), ['新服装 · 角色甲'])
  assert.equal(up[0].styleIndex, costume.reviewIndex)
  const review = await getRoleReviewByContentId(24)
  assert.equal(review.styles[0].index, costume.reviewIndex)
  const html = await buildReviewCard({ ...review.styles[0], skinName: costume.name, roleName: role.name })
  assert.match(html, /<h1>新服装<\/h1>/)
  assert.match(html, /测试建议/)
  assert.match(html, /强度评级  T1/)
})

test('missing art and empty lists still produce readable cards and escape source text', async () => {
  const html = await buildRoleCard({ name: '<图鉴>', skins: [{ name: 'A&B', sp: '0', cd: '4' }] })
  assert.match(html, /<h1>&lt;图鉴&gt;<\/h1>/)
  assert.match(html, /A&amp;B/)
  assert.match(html, /SP 0/)
  assert.doesNotMatch(html, /<img\b/)
  assert.match(await buildUpListCard([]), /暂无进行中的招募/)
})
