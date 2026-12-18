export const EmailUnreadEnum = {
    UNREAD: 0,
    READ: 1
}

export const EmailStatusEnum = {
    RECEIVE: 0,
    SENT: 1,
    DELIVERED: 2,
    BOUNCED: 3,
    COMPLAINED: 4,
    DELAYED: 5,
    SAVING: 6,
    NOONE: 7,
    FAILED: 8,
    SUPPRESSED: 9,
    OPENED: 10,
    CLICKED: 11,
}

export function parseEmailDeliveryMeta(rawMessage) {
    if (!rawMessage) return { reason: '', tracking: null }
    try {
        const parsed = typeof rawMessage === 'string' ? JSON.parse(rawMessage) : rawMessage
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const reason = parsed.message || parsed.bounce?.message || parsed.suppressed?.message || ''
            const rawTracking = parsed.tracking
            const tracking = rawTracking && ((Number(rawTracking.openCount) || 0) > 0 || (Number(rawTracking.clickCount) || 0) > 0)
                ? {
                    openCount: Number(rawTracking.openCount) || 0,
                    firstOpenedAt: rawTracking.firstOpenedAt || null,
                    lastOpenedAt: rawTracking.lastOpenedAt || null,
                    clickCount: Number(rawTracking.clickCount) || 0,
                    firstClickedAt: rawTracking.firstClickedAt || null,
                    lastClickedAt: rawTracking.lastClickedAt || null,
                    clicks: Array.isArray(rawTracking.clicks) ? rawTracking.clicks : [],
                }
                : null
            return { reason: String(reason || ''), tracking }
        }
        return { reason: String(rawMessage), tracking: null }
    } catch {
        return { reason: String(rawMessage), tracking: null }
    }
}
