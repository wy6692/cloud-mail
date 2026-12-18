import emailService from './email-service';
import { emailConst } from '../const/entity-const';

const MAX_TRACKED_LINKS = 20;
const MAX_LINK_LENGTH = 1024;

const SUPPORTED_EVENTS = new Set([
	'email.sent',
	'email.delivered',
	'email.delivery_delayed',
	'email.bounced',
	'email.complained',
	'email.failed',
	'email.suppressed',
	'email.opened',
	'email.clicked',
]);

const TERMINAL_ALERT_STATUSES = new Set([
	emailConst.status.BOUNCED,
	emailConst.status.COMPLAINED,
	emailConst.status.FAILED,
	emailConst.status.SUPPRESSED,
]);

const PROGRESS_RANK = {
	[emailConst.status.SENT]: 1,
	[emailConst.status.DELAYED]: 2,
	[emailConst.status.DELIVERED]: 3,
	[emailConst.status.OPENED]: 4,
	[emailConst.status.CLICKED]: 5,
};

export function parseEmailMessageMeta(rawMessage) {
	if (!rawMessage) return {};
	if (typeof rawMessage === 'object') return { ...rawMessage };
	try {
		const parsed = JSON.parse(rawMessage);
		if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
			return parsed;
		}
		return { message: String(rawMessage) };
	} catch {
		return { message: String(rawMessage) };
	}
}

function serializeEmailMessageMeta(meta) {
	if (!meta || Object.keys(meta).length === 0) return null;
	return JSON.stringify(meta);
}

function ensureTracking(meta) {
	const prev = meta.tracking && typeof meta.tracking === 'object' ? meta.tracking : {};
	return {
		openCount: Number(prev.openCount) || 0,
		firstOpenedAt: prev.firstOpenedAt || null,
		lastOpenedAt: prev.lastOpenedAt || null,
		clickCount: Number(prev.clickCount) || 0,
		firstClickedAt: prev.firstClickedAt || null,
		lastClickedAt: prev.lastClickedAt || null,
		clicks: Array.isArray(prev.clicks) ? prev.clicks.map(item => ({ ...item })) : [],
	};
}

function pickTimestamp(eventObj, body) {
	const raw = eventObj?.timestamp || body?.created_at;
	if (raw) {
		const date = new Date(raw);
		if (!Number.isNaN(date.getTime())) {
			return date.toISOString();
		}
	}
	return new Date().toISOString();
}

function sanitizeTrackedLink(rawLink) {
	const trimmed = String(rawLink || '').trim();
	if (!trimmed || trimmed.length > MAX_LINK_LENGTH) return '';
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
		return parsed.href;
	} catch {
		return '';
	}
}

function extractSuppressedReason(data) {
	const suppressed = data?.suppressed;
	if (typeof suppressed === 'string' && suppressed.trim()) return suppressed.trim();
	if (suppressed && typeof suppressed === 'object') {
		return suppressed.message || suppressed.reason || suppressed.type || '';
	}
	return data?.reason || data?.message || '';
}

function resolveNextStatus(currentStatus, targetStatus) {
	if (targetStatus == null) return currentStatus;

	// 投诉/退信/失败/抑制等异常终态优先保留，不因后续普通或乱序事件回退
	if (TERMINAL_ALERT_STATUSES.has(currentStatus)) {
		if (targetStatus === emailConst.status.COMPLAINED) {
			return targetStatus;
		}
		return currentStatus;
	}

	if (TERMINAL_ALERT_STATUSES.has(targetStatus)) {
		return targetStatus;
	}

	const currentRank = PROGRESS_RANK[currentStatus] ?? 0;
	const targetRank = PROGRESS_RANK[targetStatus] ?? 0;
	return targetRank >= currentRank ? targetStatus : currentStatus;
}

/**
 * 纯函数：根据当前数据库记录与 Resend Webhook 事件计算下一状态及结构化 message。
 * 返回 null 表示该事件与本系统无关或无需写库。
 */
export function computeResendWebhookUpdate(existingRow, body) {
	const type = body?.type;
	if (!SUPPORTED_EVENTS.has(type)) {
		return null;
	}

	const data = body?.data || {};
	const currentStatus = existingRow?.status ?? emailConst.status.SENT;
	const meta = parseEmailMessageMeta(existingRow?.message);

	let targetStatus = null;
	let metaChanged = false;

	switch (type) {
		case 'email.sent':
			targetStatus = emailConst.status.SENT;
			break;

		case 'email.delivery_delayed':
			targetStatus = emailConst.status.DELAYED;
			break;

		case 'email.delivered':
			targetStatus = emailConst.status.DELIVERED;
			if (!TERMINAL_ALERT_STATUSES.has(currentStatus) && meta.message) {
				delete meta.message;
				metaChanged = true;
			}
			break;

		case 'email.complained':
			targetStatus = emailConst.status.COMPLAINED;
			break;

		case 'email.bounced': {
			targetStatus = emailConst.status.BOUNCED;
			const bounce = data.bounce;
			if (bounce && typeof bounce === 'object') {
				meta.bounce = bounce;
				if (bounce.message) meta.message = bounce.message;
				metaChanged = true;
			} else if (typeof bounce === 'string' && bounce) {
				meta.message = bounce;
				metaChanged = true;
			}
			break;
		}

		case 'email.failed': {
			targetStatus = emailConst.status.FAILED;
			const reason = data.failed?.reason || data.reason || data.message || '';
			if (reason) {
				meta.message = reason;
				metaChanged = true;
			}
			break;
		}

		case 'email.suppressed': {
			targetStatus = emailConst.status.SUPPRESSED;
			const reason = extractSuppressedReason(data);
			if (data.suppressed && typeof data.suppressed === 'object') {
				meta.suppressed = data.suppressed;
				metaChanged = true;
			}
			if (reason) {
				meta.message = reason;
				metaChanged = true;
			}
			break;
		}

		case 'email.opened': {
			targetStatus = emailConst.status.OPENED;
			const ts = pickTimestamp(data.open, body);
			const tracking = ensureTracking(meta);
			tracking.openCount += 1;
			if (!tracking.firstOpenedAt) tracking.firstOpenedAt = ts;
			tracking.lastOpenedAt = ts;
			meta.tracking = tracking;
			metaChanged = true;
			break;
		}

		case 'email.clicked': {
			targetStatus = emailConst.status.CLICKED;
			const click = data.click || {};
			const ts = pickTimestamp(click, body);
			const link = sanitizeTrackedLink(click.link);
			const tracking = ensureTracking(meta);
			tracking.clickCount += 1;
			if (!tracking.firstClickedAt) tracking.firstClickedAt = ts;
			tracking.lastClickedAt = ts;
			if (link) {
				const existingLink = tracking.clicks.find(item => item.link === link);
				if (existingLink) {
					existingLink.count = (Number(existingLink.count) || 0) + 1;
					existingLink.lastAt = ts;
				} else {
					tracking.clicks.unshift({ link, count: 1, lastAt: ts });
					if (tracking.clicks.length > MAX_TRACKED_LINKS) {
						tracking.clicks = tracking.clicks.slice(0, MAX_TRACKED_LINKS);
					}
				}
				// 按最近点击时间倒序排列
				tracking.clicks.sort((a, b) => String(b.lastAt || '').localeCompare(String(a.lastAt || '')));
			}
			meta.tracking = tracking;
			metaChanged = true;
			break;
		}
	}

	const nextStatus = resolveNextStatus(currentStatus, targetStatus);
	if (nextStatus === currentStatus && !metaChanged) {
		return null;
	}

	return {
		status: nextStatus,
		message: metaChanged ? serializeEmailMessageMeta(meta) : existingRow?.message ?? null,
	};
}

const resendService = {
	async webhooks(c, body) {
		const type = body?.type;
		if (!SUPPORTED_EVENTS.has(type)) {
			// email.received / email.scheduled 等不适用于当前发信追踪的事件直接安全忽略
			return;
		}

		const resendEmailId = body?.data?.email_id;
		if (!resendEmailId) {
			console.warn(`resend webhook: missing email_id for type ${type}`);
			return;
		}

		const existingRow = await emailService.selectByResendEmailId(c, resendEmailId);
		if (!existingRow) {
			// 未知邮件事件（如历史数据、重复投递、测试事件）：记录日志后正常返回，
			// 避免 Resend 因连续收到 500 而熔断关闭 Webhook
			console.warn(`resend webhook: unknown email_id ${resendEmailId}, type ${type}`);
			return;
		}

		const update = computeResendWebhookUpdate(existingRow, body);
		if (!update) {
			return;
		}

		await emailService.updateEmailStatus(c, {
			resendEmailId,
			status: update.status,
			message: update.message,
		});
	},
};

export default resendService;
