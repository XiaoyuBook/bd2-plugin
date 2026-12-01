const ROLE_ATLAS_URL = 'https://www.gamekee.com/zsca2/jstj/122229?tab=jstj'
const BDROSTER_ROLE_URL = 'https://www.gamekee.com/v1/bdRoster/query-role-list'
const CACHE_TTL_MS = 30 * 60 * 1000

let roleCache = {
  expiresAt: 0,
  roles: [],
  updatedAt: 0
}

const reviewCache = new Map()
function normalizeText(text = '') {
  return String(text).trim().toLowerCase().replace(/\s+/g, '')
}

function cleanMarkupText(text = '') {
  return String(text)
    // Normalize variant: ***orange***文本*** -> ***orange 文本***
    .replace(/\*{3}([a-zA-Z]+)\*{3}([\s\S]*?)\*{3}/g, '***$1 $2***')
    // GameKee color marker like ***orange 文本*** / ***orange文本***
    .replace(/\*{3}[a-zA-Z]+(?:\s+)?([\s\S]*?)\*{3}/g, (_, inner) =>
      String(inner || '').replace(/^[：:]\s*/, '')
    )
    // Bold marker: **文本**
    .replace(/\*{2}([\s\S]*?)\*{2}/g, '$1')
    // Fallback: remove unmatched color prefix / trailing marker only.
    .replace(/\*{3}[a-zA-Z]+/g, ' ')
    .replace(/\*{3}/g, ' ')
    .replace(/\*{2}/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function ensureAbsoluteUrl(url = '') {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('//')) return `https:${url}`
  if (url.startsWith('/')) return `https://www.gamekee.com${url}`
  return `https://www.gamekee.com/${url}`
}

function mapRoleList(roleList = []) {
  return roleList.map((role) => {
    const roleName = String(role?.name || '').trim()
    const contentId = role?.content_id
    const roleUrl = contentId ? `https://www.gamekee.com/zsca2/${contentId}.html` : ROLE_ATLAS_URL
    const skins = Array.isArray(role?.skin)
      ? role.skin.map((skin, index) => {
        const levels = skin?.skills?.strengthen
        const base = Array.isArray(levels) ? levels.find((item) => item?.name === '+0') || levels[0] : null
        return {
          id: skin?.id,
          reviewIndex: Number(String(skin?.name_code || '').match(/^\d+-(\d+)$/)?.[1]) || index + 1,
          endAt: Number(skin?.end_at) || 0,
          illustration: ensureAbsoluteUrl(String(skin?.image || '').trim()),
          name: String(skin?.name || '').trim(),
          roleName: String(skin?.role_name || roleName).trim(),
          isInitial: Boolean(skin?.is_initial),
          star: String(skin?.star || role?.star || '').trim(),
          attr: String(skin?.attr || role?.attr || '').trim(),
          birthday: String(skin?.birthday || role?.birthday || '').trim(),
          skillSummary: String(base?.desc || '').replace(/\s+/g, ' ').trim(),
          sp: String(base?.sp ?? '').trim(),
          cd: String(base?.cd ?? '').trim(),
          icon: ensureAbsoluteUrl(String(skin?.icon || '').trim())
        }
      })
      : []

    return {
      id: role?.id,
      name: roleName,
      normalizedName: normalizeText(roleName),
      star: String(role?.star || '').trim(),
      attr: String(role?.attr || '').trim(),
      damage: String(role?.damage || '').trim(),
      birthday: String(role?.birthday || '').trim(),
      icon: ensureAbsoluteUrl(String(role?.icon || '').trim()),
      contentId,
      roleUrl,
      skins
    }
  })
}

async function fetchJson(url, headers = {}) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: {
      'user-agent': 'bd2-plugin/0.1 (+https://github.com/XiaoyuBook/bd2-plugin)',
      ...headers
    }
  })

  if (!response.ok) {
    throw new Error(`request failed: ${response.status} ${response.statusText}`)
  }

  return response.json()
}

async function fetchRosterRoles() {
  const response = await fetchJson(BDROSTER_ROLE_URL, {
    'game-alias': 'zsca2',
    Lang: 'zh-cn',
    'device-num': '1'
  })
  const groups = response?.data?.role
  if (response?.code !== 0 || !Array.isArray(groups) || !groups.every(group => Array.isArray(group?.children))) {
    throw new Error('Invalid GameKee role list')
  }
  const roles = groups.flatMap(group => group.children)
  if (!roles.length || roles.some(role => !role?.name)) {
    throw new Error('GameKee returned an empty or incomplete role list')
  }
  return roles
}

function getLocalizedText(value, locale = 'zh-cn') {
  if (typeof value === 'string') return cleanMarkupText(value)
  if (!value || typeof value !== 'object') return ''
  return cleanMarkupText(value[locale] || value['zh-hk'] || value.en || '')
}

function getLocalizedRawText(value, locale = 'zh-cn') {
  if (typeof value === 'string') return String(value).trim()
  if (!value || typeof value !== 'object') return ''
  return String(value[locale] || value['zh-hk'] || value.en || '').trim()
}

function buildReviewStyles(eqRaw) {
  const eq = typeof eqRaw === 'string' ? JSON.parse(eqRaw || '{}') : {}
  const styleKeys = Object.keys(eq).filter((key) => /^style\d+$/.test(key))
  const styles = []

  for (const key of styleKeys) {
    const index = Number(key.replace('style', ''))
    const style = eq[key] || {}
    const mustTakeRaw = getLocalizedRawText(style.must_take)
    const mustTakeValueRaw = getLocalizedRawText(style.must_take_value)
    const adviceRaw = getLocalizedRawText(style.adviceValue)
    const strengthRaw = getLocalizedRawText(style.strenthValue)
    const environmentRaw = getLocalizedRawText(style.environmentValue)
    const mustTake = getLocalizedText(style.must_take)
    const mustTakeValue = getLocalizedText(style.must_take_value)
    const advice = getLocalizedText(style.adviceValue)
    const strength = getLocalizedText(style.strenthValue)
    const environment = getLocalizedText(style.environmentValue)
    const level = getLocalizedText(style.level)
    const gjlLabel = getLocalizedText(style.gjlLabel) || '推图/塔'
    const gjlValue = getLocalizedText(style.gjlValue) || '-'
    const fylLabel = getLocalizedText(style.fylLabel) || 'BOSS'
    const fylValue = getLocalizedText(style.fylValue) || '-'
    const mflLabel = getLocalizedText(style.mflLabel) || '末日'
    const mflValue = getLocalizedText(style.mflValue) || '-'
    const pvpLabel = 'PVP'
    const pvpValue = getLocalizedText(style.pvpValue) || '-'
    const banner = ensureAbsoluteUrl(String(style['bannerImg_宣传图'] || '').trim())

    styles.push({
      index,
      level,
      mustTake,
      mustTakeValue,
      mustTakeRaw,
      mustTakeValueRaw,
      advice,
      adviceRaw,
      strength,
      strengthRaw,
      environment,
      environmentRaw,
      banner,
      scene: {
        gjlLabel,
        gjlValue,
        fylLabel,
        fylValue,
        mflLabel,
        mflValue,
        pvpLabel,
        pvpValue
      }
    })
  }

  styles.sort((a, b) => a.index - b.index)
  return styles
}

export async function getRoleReviewByContentId(contentId, forceRefresh = false) {
  if (!contentId) return null

  const cacheKey = String(contentId)
  const now = Date.now()
  const cached = reviewCache.get(cacheKey)

  if (!forceRefresh && cached && now < cached.expiresAt) {
    return cached
  }

  const reviewPage = `https://www.gamekee.com/zsca2/tj/${contentId}.html?tab=fzpc&style=style1`
  const response = await fetchJson(`https://www.gamekee.com/v1/content/detail/${encodeURIComponent(contentId)}`, {
    'game-alias': 'zsca2', Lang: 'zh-cn'
  })
  if (response?.code !== 0 || !response.data) throw new Error('Invalid GameKee review detail')
  const detail = response.data
  let content = detail.content_tj_eq?.content
  if (!content && detail.content_tj_eq_cdn) {
    const cdn = new URL(detail.content_tj_eq_cdn, reviewPage)
    if (cdn.protocol !== 'https:' || cdn.hostname !== 'api-cdn.gamekee.com') throw new Error('Invalid GameKee review URL')
    const sheet = await fetchJson(cdn, { referer: 'https://www.gamekee.com/' })
    content = sheet?.content
  }
  const styles = buildReviewStyles(content)

  const payload = {
    contentId,
    title: String(detail?.title || '').trim(),
    pageUrl: reviewPage,
    styles,
    expiresAt: now + CACHE_TTL_MS
  }

  reviewCache.set(cacheKey, payload)
  return payload
}

export async function getRoleIndex(forceRefresh = false) {
  const now = Date.now()
  const cacheValid = roleCache.roles.length > 0 && now < roleCache.expiresAt

  if (!forceRefresh && cacheValid) {
    return roleCache
  }

  const roles = await fetchRosterRoles()
  roleCache = {
    roles: mapRoleList(roles),
    updatedAt: Date.now(),
    expiresAt: now + CACHE_TTL_MS
  }

  return roleCache
}

export async function getRoleByContentId(contentId) {
  if (!contentId) return null
  const { roles } = await getRoleIndex(false)
  return roles.find((role) => String(role?.contentId) === String(contentId)) || null
}

export async function fetchCurrentUpReviews(forceRefresh = false) {
  const { roles } = await getRoleIndex(forceRefresh)
  const now = Date.now()
  const items = []
  for (const role of roles) {
    if (!role.contentId) continue
    for (const skin of role.skins) {
      if (skin.endAt * 1000 <= now) continue
      const end = new Date(skin.endAt * 1000)
      items.push({
        title: `${skin.name} · ${role.name}`,
        contentId: role.contentId,
        styleIndex: skin.reviewIndex,
        avatar: skin.icon || role.icon,
        href: `https://www.gamekee.com/zsca2/tj/${role.contentId}.html?tab=fzpc&style=style${skin.reviewIndex}`,
        endAt: skin.endAt,
        endTime: end.toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })
      })
    }
  }
  return items.sort((a, b) => a.endAt - b.endAt)
}

export async function searchRolesByName(keyword) {
  const normalizedKeyword = normalizeText(keyword)

  if (!normalizedKeyword) {
    return []
  }

  const { roles } = await getRoleIndex(false)
  const exact = []
  const fuzzy = []

  for (const role of roles) {
    if (!role?.name) continue

    if (role.normalizedName === normalizedKeyword) {
      exact.push(role)
      continue
    }

    if (role.normalizedName.includes(normalizedKeyword)) {
      fuzzy.push(role)
    }
  }

  return exact.length > 0 ? exact : fuzzy
}
