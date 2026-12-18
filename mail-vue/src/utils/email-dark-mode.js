/**
 * HTML 邮件暗色模式智能自适应引擎
 * 基于渲染后的计算样式（RGBA / HSL / WCAG 2.1 相对亮度与对比度）
 * 自顶向下重映射浅色背景、深色文字、淡彩提示框、浅色渐变与边框，
 * 同时保留原本已是深色/鲜艳品牌色的按钮、横幅与图片。
 */

const SURFACE_BASE_RGB = { r: 33, g: 33, b: 30, a: 1 } // #21211E (--cm-bg-surface)
const CARD_BG = '#262622'
const SUBTLE_BG = '#2B2A26'
const ELEVATED_BG = '#302F2A'

const TEXT_PRIMARY_HEX = '#EAE7E0'
const TEXT_SECONDARY_HEX = '#C4C0B6'
const TEXT_MUTED_HEX = '#A4A096'
const TEXT_DARK_ON_LIGHT_HEX = '#1C1B18'
const TEXT_LIGHT_ON_DARK_HEX = '#F5F3EE'

const BORDER_SOFT_HEX = '#383731'
const BORDER_MEDIUM_HEX = '#46453E'
const BORDER_SUBTLE_HEX = '#2D2C28'

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'IMG',
  'PICTURE',
  'VIDEO',
  'AUDIO',
  'CANVAS',
  'SVG',
  'IFRAME',
  'BR',
  'WBR',
])

const BORDER_SIDES = [
  { width: 'borderTopWidth', style: 'borderTopStyle', color: 'borderTopColor', prop: 'border-top-color' },
  { width: 'borderRightWidth', style: 'borderRightStyle', color: 'borderRightColor', prop: 'border-right-color' },
  { width: 'borderBottomWidth', style: 'borderBottomStyle', color: 'borderBottomColor', prop: 'border-bottom-color' },
  { width: 'borderLeftWidth', style: 'borderLeftStyle', color: 'borderLeftColor', prop: 'border-left-color' },
]

export function parseCssColor(value) {
  if (!value || typeof value !== 'string') return null
  const str = value.trim().toLowerCase()
  if (!str || str === 'transparent' || str === 'none') {
    return { r: 0, g: 0, b: 0, a: 0 }
  }

  // rgb(r, g, b) / rgba(r, g, b, a) / rgb(r g b / a)
  const rgbMatch = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/)
  if (rgbMatch) {
    const r = clamp(Math.round(parseFloat(rgbMatch[1])), 0, 255)
    const g = clamp(Math.round(parseFloat(rgbMatch[2])), 0, 255)
    const b = clamp(Math.round(parseFloat(rgbMatch[3])), 0, 255)
    let a = 1
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4])
    }
    return { r, g, b, a: clamp(a, 0, 1) }
  }

  // #rgb / #rgba / #rrggbb / #rrggbbaa
  const hexMatch = str.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
  if (hexMatch) {
    const hex = hexMatch[1]
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16)
      const g = parseInt(hex[1] + hex[1], 16)
      const b = parseInt(hex[2] + hex[2], 16)
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1
      return { r, g, b, a }
    }
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
    return { r, g, b, a }
  }

  return null
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v))
}

function isNeutralColor(rgb, hsl = rgbToHsl(rgb)) {
  const chroma = (Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b)) / 255
  return chroma <= 0.12 || hsl.s <= 0.14
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / d + 2
        break
      default:
        h = (rn - gn) / d + 4
        break
    }
    h *= 60
  }

  return { h, s, l }
}

export function hslToRgb({ h, s, l }) {
  const hn = ((h % 360) + 360) % 360 / 360
  const sn = clamp(s, 0, 1)
  const ln = clamp(l, 0, 1)

  if (sn === 0) {
    const gray = Math.round(ln * 255)
    return { r: gray, g: gray, b: gray, a: 1 }
  }

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn
  const p = 2 * ln - q

  const hue2rgb = (t) => {
    let tn = t
    if (tn < 0) tn += 1
    if (tn > 1) tn -= 1
    if (tn < 1 / 6) return p + (q - p) * 6 * tn
    if (tn < 1 / 2) return q
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6
    return p
  }

  return {
    r: Math.round(hue2rgb(hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(hn) * 255),
    b: Math.round(hue2rgb(hn - 1 / 3) * 255),
    a: 1,
  }
}

export function rgbToCss({ r, g, b, a = 1 }) {
  const rr = clamp(Math.round(r), 0, 255)
  const gg = clamp(Math.round(g), 0, 255)
  const bb = clamp(Math.round(b), 0, 255)
  if (a >= 0.995) {
    return `rgb(${rr}, ${gg}, ${bb})`
  }
  return `rgba(${rr}, ${gg}, ${bb}, ${Number(a.toFixed(3))})`
}

export function relativeLuminance({ r, g, b }) {
  const toLinear = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

export function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1)
  const l2 = relativeLuminance(c2)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function blendOver(fg, bg) {
  const a = clamp(fg.a ?? 1, 0, 1)
  if (a >= 0.995) return { r: fg.r, g: fg.g, b: fg.b, a: 1 }
  if (a <= 0.005) return { ...bg, a: 1 }
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
    a: 1,
  }
}

/**
 * 隔离内嵌 <style> 中的 @media (prefers-color-scheme: ...) 规则，
 * 避免操作系统的浅色/深色偏好与应用内主题或「白底原样查看」发生冲突。
 */
export function normalizeEmbeddedStyles(cssText, effectiveDark) {
  if (!cssText) return ''
  let result = String(cssText)
    // 移除 @import 防止拉取外部未知样式表
    .replace(/@import\s+(?:url\([^)]*\)|['"][^'"]*['"])[^;]*;?/gi, '')

  if (!effectiveDark) {
    // 浅色模式或白底原样查看：禁用邮件内置的 prefers-color-scheme: dark 规则
    result = result.replace(
      /@media[^{]*\(\s*prefers-color-scheme\s*:\s*dark\s*\)[^{]*(?=\{)/gi,
      '@media not all '
    )
  } else {
    // 暗色模式：禁用邮件内置的 prefers-color-scheme: light 规则
    result = result.replace(
      /@media[^{]*\(\s*prefers-color-scheme\s*:\s*light\s*\)[^{]*(?=\{)/gi,
      '@media not all '
    )
  }
  return result
}

function isLightGradient(bgImage) {
  if (!bgImage || bgImage === 'none') return false
  if (/url\(/i.test(bgImage)) return false
  if (!/gradient\(/i.test(bgImage)) return false

  const colorTokens = bgImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}\b/gi)
  if (!colorTokens?.length) return false

  let lightCount = 0
  for (const token of colorTokens) {
    const parsed = parseCssColor(token)
    if (!parsed || parsed.a < 0.08) continue
    const hsl = rgbToHsl(parsed)
    if (hsl.l >= 0.68 || (isNeutralColor(parsed, hsl) && hsl.l >= 0.45)) {
      lightCount++
    }
  }
  return lightCount > 0 && lightCount >= Math.ceil(colorTokens.length * 0.6)
}

function mapBackgroundColor(bgRgb, { isTopLevel, parentHadLightBg, hasVisualFrame, isCodeBlock }) {
  const hsl = rgbToHsl(bgRgb)
  const { h, s, l } = hsl
  const isNeutral = isNeutralColor(bgRgb, hsl)

  if (isCodeBlock && (isNeutral ? l > 0.35 : l >= 0.72)) {
    return { css: '#1A1A17', rgb: { r: 26, g: 26, b: 23, a: 1 }, changed: true }
  }

  // 中性灰/白色背景
  if (isNeutral) {
    if (l <= 0.34) {
      // 本身已经是深色背景，保留原样
      return { css: null, rgb: bgRgb, changed: false }
    }

    // 纯白或近纯白 (#fafafa ~ #ffffff)
    if (l >= 0.98) {
      if (parentHadLightBg || hasVisualFrame) {
        // 经典「浅灰底 + 白色内容卡片」或带边框/阴影的白色卡片，赋予清晰但柔和的暖石墨卡片底色
        const cardRgb = parseCssColor(CARD_BG)
        return { css: CARD_BG, rgb: cardRgb, changed: true }
      }
      // 顶层无框白底：直接透明融入阅读区底色
      return { css: 'transparent', rgb: { r: 0, g: 0, b: 0, a: 0 }, changed: true }
    }

    // 浅灰底 (#e5e7eb ~ #f8f9fa，如外层画布或内部提示框/表头/验证码块)
    if (l >= 0.8) {
      if (isTopLevel && !hasVisualFrame && !parentHadLightBg) {
        return { css: 'transparent', rgb: { r: 0, g: 0, b: 0, a: 0 }, changed: true }
      }
      const subtleRgb = parseCssColor(SUBTLE_BG)
      return { css: SUBTLE_BG, rgb: subtleRgb, changed: true }
    }

    // 中浅灰 (#666 ~ #ccc)
    const elevatedRgb = parseCssColor(ELEVATED_BG)
    return { css: ELEVATED_BG, rgb: elevatedRgb, changed: true }
  }

  // 彩色背景：高亮度淡彩底（如淡蓝、淡黄、淡绿、淡红提示框）
  if (l >= 0.72) {
    const targetL = clamp(0.17 + (1 - l) * 0.22, 0.16, 0.24)
    const targetS = clamp(s * 0.55, 0.22, 0.46)
    const mapped = hslToRgb({ h, s: targetS, l: targetL })
    mapped.a = bgRgb.a
    return { css: rgbToCss(mapped), rgb: mapped, changed: true }
  }

  // 柔和中亮低饱和彩底（如浅蓝灰 #94a3b8）
  if (l >= 0.55 && s < 0.5) {
    const mapped = hslToRgb({ h, s: clamp(s * 0.65, 0.18, 0.42), l: 0.24 })
    mapped.a = bgRgb.a
    return { css: rgbToCss(mapped), rgb: mapped, changed: true }
  }

  // 鲜艳品牌色或深色按钮/横幅：原样保留
  return { css: null, rgb: bgRgb, changed: false }
}

function liftColoredTextForDarkBg(fgRgb, bgRgb, minContrast = 5.0) {
  const { h, s } = rgbToHsl(fgRgb)
  const targetS = clamp(s, 0.45, 0.84)

  let low = 0.52
  let high = 0.88
  let best = hslToRgb({ h, s: targetS, l: high })

  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2
    const candidate = hslToRgb({ h, s: targetS, l: mid })
    if (contrastRatio(candidate, bgRgb) >= minContrast) {
      best = candidate
      high = mid
    } else {
      low = mid
    }
  }

  return best
}

function mapTextColor(fgRgb, effectiveBg, isLink) {
  const effectiveFg = blendOver(fgRgb, effectiveBg)
  const bgLum = relativeLuminance(effectiveBg)
  const currentRatio = contrastRatio(effectiveFg, effectiveBg)

  // 暗色背景上
  if (bgLum < 0.24) {
    const targetRatio = isLink ? 4.8 : 4.5
    if (currentRatio >= targetRatio) {
      return null
    }

    const hsl = rgbToHsl(fgRgb)
    const { l } = hsl
    const isNeutral = isNeutralColor(fgRgb, hsl)

    if (isNeutral && !isLink) {
      let chosenHex = TEXT_PRIMARY_HEX
      if (l > 0.46) {
        chosenHex = TEXT_MUTED_HEX
      } else if (l > 0.28) {
        chosenHex = TEXT_SECONDARY_HEX
      }
      const chosenRgb = parseCssColor(chosenHex)
      if (contrastRatio(chosenRgb, effectiveBg) >= 4.5) {
        return chosenHex
      }
      return TEXT_LIGHT_ON_DARK_HEX
    }

    // 有色文字或链接：保持色相并提升亮度满足对比度
    const baseForHue = isNeutral && isLink ? { r: 224, g: 132, b: 88 } : fgRgb
    const lifted = liftColoredTextForDarkBg(baseForHue, effectiveBg, isLink ? 5.2 : 5.0)
    if (contrastRatio(lifted, effectiveBg) >= 4.5) {
      return rgbToCss(lifted)
    }
    return TEXT_LIGHT_ON_DARK_HEX
  }

  // 亮色背景上（保留下来的亮色按钮/徽章等）：防止出现白底白字
  if (currentRatio >= 4.5) {
    return null
  }
  const darkInk = parseCssColor(TEXT_DARK_ON_LIGHT_HEX)
  const lightInk = parseCssColor(TEXT_LIGHT_ON_DARK_HEX)
  return contrastRatio(darkInk, effectiveBg) >= contrastRatio(lightInk, effectiveBg)
    ? TEXT_DARK_ON_LIGHT_HEX
    : TEXT_LIGHT_ON_DARK_HEX
}

function mapBorderColor(borderRgb, effectiveBg, origBgWasVeryLight) {
  if (!borderRgb || borderRgb.a < 0.08) return null
  if (relativeLuminance(effectiveBg) >= 0.24) return null

  const hsl = rgbToHsl(borderRgb)
  const { h, s, l } = hsl
  const isNeutral = isNeutralColor(borderRgb, hsl)

  if (isNeutral) {
    if (l >= 0.95 && origBgWasVeryLight) {
      return BORDER_SUBTLE_HEX
    }
    if (l >= 0.72) {
      return l >= 0.85 ? BORDER_SOFT_HEX : BORDER_MEDIUM_HEX
    }
    if (l <= 0.12) {
      return BORDER_MEDIUM_HEX
    }
    return null
  }

  // 淡彩色边框（如淡黄/淡蓝框线）降亮保留色相
  if (l >= 0.72) {
    const mapped = hslToRgb({ h, s: clamp(s * 0.65, 0.25, 0.58), l: 0.36 })
    return rgbToCss(mapped)
  }

  return null
}

function sameRgb(a, b) {
  if (!a || !b) return false
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.g - b.g) <= 1 && Math.abs(a.b - b.b) <= 1
}

function hasExplicitVisualFrame(cs) {
  const hasShadow = cs.boxShadow && cs.boxShadow !== 'none'
  const hasRadius = parseFloat(cs.borderTopLeftRadius) >= 4
  const hasVisibleBorder = BORDER_SIDES.some(
    (side) => parseFloat(cs[side.width]) > 0 && cs[side.style] !== 'none' && cs[side.style] !== 'hidden'
  )
  return Boolean(hasShadow || hasRadius || hasVisibleBorder)
}

/**
 * 对已挂载到 Shadow DOM 中的邮件正文容器执行暗色自适应重映射。
 * 采用「先集中读取、再统一计算写入」两阶段策略，避免反复触发回流。
 */
export function applyDarkModeToEmailDom(rootEl) {
  if (!rootEl || typeof window === 'undefined') return

  const snapshots = []

  // Phase 1: 递归收集所有节点计算样式（纯读）
  function collect(el, depth, parentIndex, isInsideBgImage) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return
    const tag = el.tagName
    if (SKIP_TAGS.has(tag)) return

    const cs = window.getComputedStyle(el)
    const bgRgb = parseCssColor(cs.backgroundColor) || { r: 0, g: 0, b: 0, a: 0 }
    const fgRgb = parseCssColor(cs.color) || { r: 230, g: 227, b: 220, a: 1 }
    const bgImage = cs.backgroundImage || 'none'
    const hasUrlBgImage = /url\(/i.test(bgImage)
    const lightGrad = isLightGradient(bgImage)
    const hasFrame = hasExplicitVisualFrame(cs)

    const borders = []
    for (const side of BORDER_SIDES) {
      const w = parseFloat(cs[side.width])
      if (w > 0 && cs[side.style] !== 'none' && cs[side.style] !== 'hidden') {
        const parsed = parseCssColor(cs[side.color])
        if (parsed && parsed.a > 0.05) {
          borders.push({ prop: side.prop, rgb: parsed })
        }
      }
    }

    const idx = snapshots.length
    snapshots.push({
      el,
      tag,
      depth,
      parentIndex,
      bgRgb,
      fgRgb,
      hasUrlBgImage,
      insideBgImage: isInsideBgImage || hasUrlBgImage,
      lightGrad,
      hasFrame,
      borders,
      hasBoxShadow: Boolean(cs.boxShadow && cs.boxShadow !== 'none'),
      // Phase 2 计算填充
      effectiveBg: SURFACE_BASE_RGB,
      effectiveTextRgb: fgRgb,
      origWasLightBg: false,
      ancestorHadLightBg: false,
    })

    for (const child of el.children) {
      collect(child, depth + 1, idx, isInsideBgImage || hasUrlBgImage)
    }
  }

  for (const child of rootEl.children) {
    collect(child, 0, -1, false)
  }

  // Phase 2: 自顶向下计算映射结果并批量写入（纯写）
  for (let i = 0; i < snapshots.length; i++) {
    const item = snapshots[i]
    const parent = item.parentIndex >= 0 ? snapshots[item.parentIndex] : null
    const parentBg = parent ? parent.effectiveBg : SURFACE_BASE_RGB
    const ancestorHadLightBg = parent ? (parent.origWasLightBg || parent.ancestorHadLightBg) : false
    item.ancestorHadLightBg = ancestorHadLightBg

    const el = item.el
    const isLink = item.tag === 'A'
    const isCodeBlock = item.tag === 'PRE' || item.tag === 'CODE'
    const isTopLevel = item.depth <= 2

    let nextEffectiveBg = parentBg

    // 1. 浅色渐变背景降暗
    if (item.lightGrad && !item.hasUrlBgImage) {
      const targetBg = item.hasFrame || ancestorHadLightBg ? CARD_BG : SUBTLE_BG
      el.style.setProperty('background-image', 'none', 'important')
      el.style.setProperty('background-color', targetBg, 'important')
      item.origWasLightBg = true
      nextEffectiveBg = parseCssColor(targetBg)
    } else if (!item.hasUrlBgImage && item.bgRgb.a > 0.05) {
      // 2. 纯色背景重映射
      const origBlended = blendOver(item.bgRgb, { r: 255, g: 255, b: 255, a: 1 })
      const origHsl = rgbToHsl(origBlended)
      const isOrigLight = origHsl.l >= 0.72 || (isNeutralColor(origBlended, origHsl) && origHsl.l > 0.34)
      item.origWasLightBg = isOrigLight

      const mapped = mapBackgroundColor(item.bgRgb, {
        isTopLevel,
        parentHadLightBg: ancestorHadLightBg,
        hasVisualFrame: item.hasFrame,
        isCodeBlock,
      })

      if (mapped.changed) {
        if (mapped.css === 'transparent') {
          el.style.setProperty('background-color', 'transparent', 'important')
          el.style.setProperty('background-image', 'none', 'important')
          nextEffectiveBg = parentBg
        } else {
          el.style.setProperty('background-color', mapped.css, 'important')
          nextEffectiveBg = blendOver(mapped.rgb, parentBg)
        }
      } else {
        nextEffectiveBg = blendOver(item.bgRgb, parentBg)
      }
    }

    item.effectiveBg = nextEffectiveBg

    // 3. 文字颜色重映射（追踪父级改写后的继承色，防止亮色按钮/徽章继承父级浅色文字导致不可读）
    const inheritedFromParent = parent && sameRgb(item.fgRgb, parent.fgRgb)
    const actualFgRgb = inheritedFromParent ? parent.effectiveTextRgb : item.fgRgb
    let finalTextRgb = actualFgRgb

    if (!item.insideBgImage) {
      const mappedText = mapTextColor(actualFgRgb, nextEffectiveBg, isLink)
      if (mappedText) {
        el.style.setProperty('color', mappedText, 'important')
        finalTextRgb = parseCssColor(mappedText) || actualFgRgb
      }
    }
    item.effectiveTextRgb = finalTextRgb

    // 4. 边框颜色重映射
    if (item.borders.length > 0 && !item.hasUrlBgImage) {
      const origBgWasVeryLight = item.bgRgb.a > 0.05 && rgbToHsl(item.bgRgb).l >= 0.94
      for (const border of item.borders) {
        const mappedBorder = mapBorderColor(border.rgb, nextEffectiveBg, origBgWasVeryLight)
        if (mappedBorder) {
          el.style.setProperty(border.prop, mappedBorder, 'important')
        }
      }
    }

    // 5. 浅色柔和阴影在暗底上改为自然暗阴影
    if (item.hasBoxShadow && item.origWasLightBg) {
      el.style.setProperty('box-shadow', '0 2px 10px rgba(0, 0, 0, 0.32)', 'important')
    }

    // 6. <hr> 元素显式确保分隔线可见
    if (item.tag === 'HR') {
      el.style.setProperty('border-color', BORDER_SOFT_HEX, 'important')
      el.style.setProperty('background-color', BORDER_SOFT_HEX, 'important')
    }
  }
}
