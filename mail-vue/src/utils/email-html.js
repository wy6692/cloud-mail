import DOMPurify from 'dompurify'

const SAFE_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

if (typeof DOMPurify?.addHook === 'function') {
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
        if (node.tagName !== 'A' && node.tagName !== 'AREA') return
        const rawHref = (node.getAttribute('href') || '').trim()
        if (!rawHref || rawHref.startsWith('#')) {
            node.removeAttribute('target')
            return
        }
        // 强制所有邮件外链仅允许新窗口安全打开，防止本窗口跳转或 opener 劫持
        node.setAttribute('target', '_blank')
        const rel = new Set((node.getAttribute('rel') || '').split(/\s+/).filter(Boolean))
        rel.add('noopener')
        rel.add('noreferrer')
        node.setAttribute('rel', [...rel].join(' '))
    })
}

export function sanitizeEmailHtml(html) {
    if (!html) return html
    return DOMPurify.sanitize(html, {
        WHOLE_DOCUMENT: true,
        ADD_ATTR: ['target', 'rel'],
    })
}

export function resolveEmailLink(rawHref) {
    const trimmed = String(rawHref || '').trim()
    if (!trimmed) return { type: 'noop' }
    if (trimmed.startsWith('#')) {
        return { type: 'hash', hash: trimmed }
    }

    const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed
    try {
        const parsed = new URL(normalized)
        if (!SAFE_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
            return { type: 'blocked', raw: trimmed }
        }
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return {
                type: 'external',
                href: parsed.href,
                protocol: parsed.protocol,
                hostname: parsed.hostname,
                isInsecureHttp: parsed.protocol === 'http:',
            }
        }
        return {
            type: 'external',
            href: parsed.href,
            protocol: parsed.protocol,
            hostname: parsed.pathname || normalized.replace(/^(mailto:|tel:)/i, '').split('?')[0],
            isInsecureHttp: false,
        }
    } catch {
        return { type: 'blocked', raw: trimmed }
    }
}

export function openEmailLinkInNewWindow(href) {
    const resolved = resolveEmailLink(href)
    if (resolved.type !== 'external') return false
    const opened = window.open(resolved.href, '_blank', 'noopener,noreferrer')
    if (opened) {
        try {
            opened.opener = null
        } catch {
            // 忽略跨域窗口属性访问限制
        }
    }
    return true
}

const PLAIN_TEXT_URL_RE = /(?:https?:\/\/|www\.)[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/gi
const TRAILING_PUNCT_RE = /[.,;:!?'"]+$/

export function parsePlainTextWithLinks(text) {
    const source = String(text || '')
    if (!source) return []
    const tokens = []
    let lastIndex = 0

    for (const match of source.matchAll(PLAIN_TEXT_URL_RE)) {
        const start = match.index ?? 0
        if (start > lastIndex) {
            tokens.push({ type: 'text', value: source.slice(lastIndex, start) })
        }

        let rawUrl = match[0]
        let trailing = ''

        // 交替剥离末尾标点与不平衡右括号，兼容 "(https://a.com/x.)" 与 "(https://a.com/x)."
        let changed = true
        while (changed && rawUrl) {
            changed = false
            const punctMatch = rawUrl.match(TRAILING_PUNCT_RE)
            if (punctMatch) {
                trailing = punctMatch[0] + trailing
                rawUrl = rawUrl.slice(0, -punctMatch[0].length)
                changed = true
            }
            while (rawUrl.endsWith(')') && (rawUrl.match(/\(/g)?.length || 0) < (rawUrl.match(/\)/g)?.length || 0)) {
                trailing = ')' + trailing
                rawUrl = rawUrl.slice(0, -1)
                changed = true
            }
        }

        const candidateHref = /^www\./i.test(rawUrl) ? `https://${rawUrl}` : rawUrl
        const resolved = resolveEmailLink(candidateHref)
        if (resolved.type === 'external') {
            tokens.push({ type: 'link', text: rawUrl, href: resolved.href })
        } else {
            tokens.push({ type: 'text', value: rawUrl })
        }

        if (trailing) {
            tokens.push({ type: 'text', value: trailing })
        }
        lastIndex = start + match[0].length
    }

    if (lastIndex < source.length) {
        tokens.push({ type: 'text', value: source.slice(lastIndex) })
    }
    return tokens
}

const IMAGE_URL_ATTRIBUTES = ['src', 'poster', 'background', 'data-src', 'data-original', 'data-lazy-src']
const IMAGE_TAGS = 'img,source,video,audio,track,input'

function emailProxyUrl(value, emailId) {
    const original = String(value || '').trim()
    if (!original || /^(data:|blob:|cid:|#|\/)/i.test(original)) return value
    try {
        const url = new URL(original.startsWith('//') ? `https:${original}` : original)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return value
        const sourceUrl = original.startsWith('//') ? `https:${original}` : original
        return '/proxy?' + new URLSearchParams({ url: sourceUrl, emailId: String(emailId) })
    } catch {
        return value
    }
}

function hasZeroWidth(image) {
    const width = (image.style.getPropertyValue('width') || image.getAttribute('width') || '')
        .replace(/\s*!important$/i, '')
        .trim()
    return /^(?:0+(?:\.0+)?|\.0+)(?:px|%)?$/i.test(width)
}

function isExternalImageUrl(value) {
    const url = String(value || '').trim()
    if (/^https?:\/\//i.test(url) || url.startsWith('//')) return true
    try {
        const resolved = new URL(url, window.location.origin)
        return resolved.pathname === '/proxy' && resolved.searchParams.has('url')
    } catch {
        return false
    }
}

function hasExternalImageSource(element) {
    if (IMAGE_URL_ATTRIBUTES.some(attribute => isExternalImageUrl(element.getAttribute(attribute)))) {
        return true
    }
    return String(element.getAttribute('srcset') || '').split(',').some(candidate => {
        const url = candidate.trim().split(/\s+/, 1)[0]
        return isExternalImageUrl(url)
    })
}

function rewriteEmailImageSrcset(value, emailId) {
    return String(value || '').split(',').map(candidate => {
        const parts = candidate.trim().split(/\s+/)
        if (parts[0]) parts[0] = emailProxyUrl(parts[0], emailId)
        return parts.join(' ')
    }).join(', ')
}

function rewriteEmailImageCss(css, emailId) {
    return String(css || '').replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, quote, value) => {
        const rewritten = emailProxyUrl(value, emailId)
        return rewritten === value ? match : `url(${quote}${rewritten}${quote})`
    })
}

export function proxyEmailImages(html, emailId) {
    if (!html || !emailId) return html
    const document = new DOMParser().parseFromString(String(html), 'text/html')
    document.querySelectorAll('img').forEach(image => {
        if (!hasZeroWidth(image)) return

        const picture = image.parentElement?.localName === 'picture' ? image.parentElement : null
        const hasExternalSource = hasExternalImageSource(image)
            || (picture && Array.from(picture.querySelectorAll('source')).some(hasExternalImageSource))
        if (hasExternalSource) (picture || image).remove()
    })

    document.querySelectorAll(IMAGE_TAGS).forEach(element => {
        for (const attribute of IMAGE_URL_ATTRIBUTES) {
            if (element.hasAttribute(attribute)) {
                element.setAttribute(attribute, emailProxyUrl(element.getAttribute(attribute), emailId))
            }
        }
        if (element.hasAttribute('srcset')) {
            element.setAttribute('srcset', rewriteEmailImageSrcset(element.getAttribute('srcset'), emailId))
        }
    })
    document.querySelectorAll('[background]').forEach(element => {
        element.setAttribute('background', emailProxyUrl(element.getAttribute('background'), emailId))
    })
    document.querySelectorAll('[style]').forEach(element => {
        element.setAttribute('style', rewriteEmailImageCss(element.getAttribute('style'), emailId))
    })
    document.querySelectorAll('style').forEach(element => {
        element.textContent = rewriteEmailImageCss(element.textContent, emailId)
    })
    return document.documentElement.outerHTML
}
