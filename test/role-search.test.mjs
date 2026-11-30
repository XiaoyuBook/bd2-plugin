import assert from 'node:assert/strict'
import test from 'node:test'
import { getRoleByContentId, getRoleIndex, searchRolesByName } from '../model/gamekeeRoleService.js'

test('searches all roster groups and keeps costume order and base skill costs', async (t) => {
  const role = {
    name: '角色甲',
    content_id: 12,
    skin: [
      { name: '夏日', skills: { strengthen: [
        { name: '+1', sp: 4 },
        { name: '+0', sp: 0, cd: '3', desc: '基础技能' }
      ] } },
      { name: '初始', is_initial: '原皮' }
    ]
  }
  const groups = [{ children: [{ name: '角色甲乙' }] }, { children: [role] }]
  const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).pathname, '/v1/bdRoster/query-role-list')
    assert.equal(options.headers['game-alias'], 'zsca2')
    return Response.json({ code: 0, data: { role: groups } })
  })

  await getRoleIndex(true)
  const matches = await searchRolesByName('角色 甲')
  assert.equal(matches.length, 1)
  const [exact] = matches
  assert.equal(exact.name, '角色甲')
  assert.deepEqual(exact.skins.map(s => s.name), ['夏日', '初始'])
  assert.equal(exact.skins[1].isInitial, true)
  assert.deepEqual([exact.skins[0].sp, exact.skins[0].cd, exact.skins[0].skillSummary], ['0', '3', '基础技能'])
  assert.equal(await getRoleByContentId('12'), exact)
  assert.equal((await searchRolesByName('角色')).length, 2)
  assert.deepEqual(await searchRolesByName('不存在'), [])
  assert.equal(request.mock.callCount(), 1)
})

test('rejects upstream errors and incomplete rosters instead of caching search misses', async (t) => {
  const good = { code: 0, data: { role: [{ children: [{ name: '角色' }] }] } }
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(good))
  const previous = await getRoleIndex(true)
  for (const payload of [
    { code: 1, data: { role: [{ children: [{ name: '角色' }] }] } },
    { code: 0, data: { role: [{ children: [{ name: '角色' }] }, {}] } },
    { code: 0, data: { role: [{ children: [] }] } }
  ]) {
    request.mock.mockImplementation(async () => Response.json(payload))
    await assert.rejects(getRoleIndex(true), /GameKee/)
    assert.equal(await getRoleIndex(), previous)
  }
})
