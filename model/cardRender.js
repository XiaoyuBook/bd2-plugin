import { readFile } from 'node:fs/promises'
import { toRenderableImageSrc } from './atlasImageCache.js'

let stylesheet
let activeRenders = 0

export function escapeHtml(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

export async function cardImage(url) {
  if (!url) return ''
  const src = await toRenderableImageSrc(url)
  return src.startsWith('data:image/') ? src : ''
}

export function thumb(src, name = '') {
  const content = src ? `<img src="${escapeHtml(src)}" alt="">` : `<span>${escapeHtml([...name][0] || '◇')}</span>`
  return `<div class="thumb">${content}</div>`
}

export function hero({ title, eyebrow, meta = [], note = '', image, bust = false }) {
  return `<header class="hero${image ? '' : ' no-art'}">
    <div class="hero-copy">
      ${eyebrow ? `<div class="eyebrow">${escapeHtml(eyebrow)}</div>` : ''}
      <h1>${escapeHtml(title)}</h1>
      ${meta.length ? `<div class="meta">${meta.map(v => `<span>${escapeHtml(v)}</span>`).join('')}</div>` : ''}
      ${note ? `<div class="rank">${escapeHtml(note)}</div>` : ''}
    </div>
    ${image ? `<div class="hero-art${bust ? ' bust' : ''}"><img src="${escapeHtml(image)}" alt=""></div>` : ''}
  </header>`
}

export async function cardPage(kind, content, { attr, layout = '', header, hint = '', footerLabel = '资料来源 · GameKee', extraStyles = '' } = {}) {
  stylesheet ??= await readFile(new URL('../resources/cards.css', import.meta.url), 'utf8')
  const theme = { 水: 'water', 火: 'fire', 光: 'light', 暗: 'dark', 黑暗: 'dark' }[attr] || ''
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(kind)}</title>
    <style>${stylesheet}${extraStyles}</style></head><body><main class="${theme} ${layout}">
    ${header ?? `<div class="mast"><span class="brand"><i class="mark"></i>棕色尘埃 2</span><span class="kind">${escapeHtml(kind)}</span></div>`}
    ${content}<footer class="footer"><span>${escapeHtml(footerLabel)}</span><span>${escapeHtml(hint)}</span></footer>
    </main></body></html>`
}

export async function renderCard(build, data) {
  // Each render launches Chromium. Keep text replies available during a burst.
  if (activeRenders >= 2) return null
  activeRenders++
  let browser
  try {
    const { default: puppeteer } = await import('puppeteer')
    const html = await build(data)
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] })
    const page = await browser.newPage()
    await page.setViewport({ width: 448, height: 320, deviceScaleFactor: 2 })
    await page.setContent(html, { waitUntil: 'load', timeout: 20000 })
    const card = await page.$('main')
    return await card.screenshot({ type: 'jpeg', quality: 90 })
  } catch (error) {
    const log = globalThis.logger || console
    log.warn('[bd2-plugin] 图片生成失败', error.message)
    return null
  } finally {
    if (browser) await browser.close().catch(() => {})
    activeRenders--
  }
}
