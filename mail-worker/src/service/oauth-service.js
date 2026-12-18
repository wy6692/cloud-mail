import BizError from "../error/biz-error";
import orm from "../entity/orm";
import {oauth} from "../entity/oauth";
import { and, eq, inArray, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import userService from "./user-service";
import loginService from "./login-service";
import settingService from "./setting-service";
import turnstileService from "./turnstile-service";
import KvConst from "../const/kv-const";
import { isDel, settingConst, userConst } from "../const/entity-const";
import {t} from '../i18n/i18n';

const OAUTH_BIND_TTL = 600;
const OAUTH_LOGIN_VERIFY_TTL = 300;

const oauthService = {

	async verifyLogin(c, params) {

		const { loginToken, token } = params || {};

		if (!loginToken) {
			throw new BizError(t('oauthLoginExpired'));
		}

		const loginKey = KvConst.OAUTH_LOGIN_TOKEN + loginToken;
		const loginSession = await c.env.kv.get(loginKey, { type: 'json' });

		if (!loginSession?.email) {
			throw new BizError(t('oauthLoginExpired'));
		}

		await turnstileService.verify(c, token);
		await c.env.kv.delete(loginKey);

		const oauthRow = loginSession.oauthId ? await this.getByOauthId(c, loginSession.oauthId) : null;
		const jwtToken = await loginService.login(c, { email: loginSession.email, password: null }, true);

		return { userInfo: oauthRow, token: jwtToken };
	},

	async bindUser(c, params) {

		const { email, password, bindToken, code, token } = params || {};

		if (!bindToken) {
			throw new BizError(t('oauthBindExpired'));
		}

		const bindKey = KvConst.OAUTH_BIND_TOKEN + bindToken;
		const bindSession = await c.env.kv.get(bindKey, { type: 'json' });

		if (!bindSession?.oauthId) {
			throw new BizError(t('oauthBindExpired'));
		}

		const oauthRow = await this.getByOauthId(c, bindSession.oauthId);

		if (!oauthRow) {
			await c.env.kv.delete(bindKey);
			throw new BizError(t('oauthBindExpired'));
		}

		let userRow = oauthRow.userId ? await userService.selectByIdIncludeDel(c, oauthRow.userId) : null;

		if (userRow) {
			await c.env.kv.delete(bindKey);
			throw new BizError(t('oauthBound'));
		}

		const regResult = await loginService.register(c, {
			email,
			password,
			code,
			token
		});

		userRow = await userService.selectByEmail(c, email);

		const updatedOauthRow = await orm(c)
			.update(oauth)
			.set({ userId: userRow.userId })
			.where(and(eq(oauth.oauthId, oauthRow.oauthId), eq(oauth.userId, oauthRow.userId)))
			.returning()
			.get();

		if (!updatedOauthRow) {
			await c.env.kv.delete(bindKey);
			throw new BizError(t('oauthBound'));
		}

		await c.env.kv.delete(bindKey);

		const jwtToken = await loginService.login(c, { email, password: null }, true);

		return {
			userInfo: updatedOauthRow,
			token: jwtToken,
			regVerifyOpen: regResult?.regVerifyOpen
		};
	},

	async linuxDoLogin(c, params) {

		const { code, redirectUri } = params || {};

		const setting = await settingService.query(c);
		this.assertEnabled(setting, 'linuxdoSwitch');

		const reqParams = new URLSearchParams()
		reqParams.append('client_id', setting.linuxdoClientId)
		reqParams.append('client_secret', setting.linuxdoClientSecret)
		reqParams.append('code', code)
		reqParams.append('redirect_uri', redirectUri)
		reqParams.append('grant_type', 'authorization_code')

		const tokenRes = await fetch("https://connect.linux.do/oauth2/token", {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: reqParams.toString()
		})

		if (!tokenRes.ok) {
			throw new BizError(tokenRes.statusText)
		}

		const token = await tokenRes.json()

		if (!token?.access_token) {
			throw new BizError(token?.error_description || token?.error || t('authExpired'))
		}

		const userRes = await fetch('https://connect.linux.do/api/user', {
			headers: {
				Authorization: 'Bearer ' + token.access_token
			}
		});

		if (!userRes.ok) {
			throw new BizError(userRes.statusText)
		}

		const userInfo = await userRes.json();

		if (userInfo?.id === undefined || userInfo?.id === null) {
			throw new BizError(t('authExpired'))
		}

		userInfo.oauthUserId = String(userInfo.id);
		userInfo.active = userInfo.active ? 0 : 1;
		userInfo.silenced = userInfo.silenced ? 0 : 1;
		userInfo.trustLevel = userInfo.trust_level;
		userInfo.avatar = userInfo.avatar_url;
		userInfo.platform = 'linuxdo';

		return await this.saveAndLogin(c, userInfo, setting)
	},

	async githubLogin(c, params) {

		const { code, redirectUri } = params || {};

		const setting = await settingService.query(c);
		this.assertEnabled(setting, 'githubSwitch');

		const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"Accept": "application/json"
			},
			body: JSON.stringify({
				client_id: setting.githubClientId,
				client_secret: setting.githubClientSecret,
				code: code,
				redirect_uri: redirectUri
			})
		});

		if (!tokenRes.ok) {
			throw new BizError(tokenRes.statusText);
		}

		const token = await tokenRes.json();

		if (token.error || !token?.access_token) {
			throw new BizError(token.error_description || token.error || t('authExpired'));
		}

		const userRes = await fetch('https://api.github.com/user', {
			headers: {
				Authorization: 'Bearer ' + token.access_token,
				'User-Agent': 'FousMail'
			}
		});

		if (!userRes.ok) {
			throw new BizError(userRes.statusText);
		}

		const userInfo = await userRes.json();

		if (userInfo?.id === undefined || userInfo?.id === null) {
			throw new BizError(t('authExpired'));
		}

		userInfo.oauthUserId = String(userInfo.id);
		userInfo.username = userInfo.login;
		userInfo.avatar = userInfo.avatar_url;
		userInfo.platform = 'github';

		return await this.saveAndLogin(c, userInfo, setting);
	},

	async googleLogin(c, params) {

		const { code, redirectUri } = params || {};

		const setting = await settingService.query(c);
		this.assertEnabled(setting, 'googleSwitch');

		const reqParams = new URLSearchParams()
		reqParams.append('client_id', setting.googleClientId)
		reqParams.append('client_secret', setting.googleClientSecret)
		reqParams.append('code', code)
		reqParams.append('redirect_uri', redirectUri)
		reqParams.append('grant_type', 'authorization_code')

		const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: reqParams.toString()
		});

		if (!tokenRes.ok) {
			throw new BizError(tokenRes.statusText);
		}

		const token = await tokenRes.json();

		if (!token?.access_token) {
			throw new BizError(token?.error_description || token?.error || t('authExpired'));
		}

		const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
			headers: {
				Authorization: 'Bearer ' + token.access_token
			}
		});

		if (!userRes.ok) {
			throw new BizError(userRes.statusText);
		}

		const userInfo = await userRes.json();

		if (!userInfo?.sub) {
			throw new BizError(t('authExpired'));
		}

		userInfo.oauthUserId = String(userInfo.sub);
		userInfo.username = userInfo.email;
		userInfo.name = userInfo.name;
		userInfo.avatar = userInfo.picture;
		userInfo.platform = 'google';

		return await this.saveAndLogin(c, userInfo, setting);
	},

	async saveAndLogin(c, userInfo, setting) {

		const existingOauth = await this.getByPlatformAndUserId(c, userInfo.platform, userInfo.oauthUserId);
		const userRow = existingOauth?.userId
			? await userService.selectByIdIncludeDel(c, existingOauth.userId)
			: null;

		if (!userRow) {
			setting = setting || await settingService.query(c);
			if (setting.register === settingConst.register.CLOSE) {
				throw new BizError(t('regDisabled'));
			}

			const oauthRow = await this.saveUser(c, userInfo, existingOauth);
			const bindToken = uuidv4();
			await c.env.kv.put(
				KvConst.OAUTH_BIND_TOKEN + bindToken,
				JSON.stringify({
					oauthId: oauthRow.oauthId,
					oauthUserId: oauthRow.oauthUserId,
					platform: oauthRow.platform
				}),
				{ expirationTtl: OAUTH_BIND_TTL }
			);
			return { userInfo: oauthRow, token: null, bindToken };
		}

		if (userRow.isDel === isDel.DELETE) {
			throw new BizError(t('isDelUser'));
		}

		if (userRow.status === userConst.status.BAN) {
			throw new BizError(t('isBanUser'));
		}

		const oauthRow = await this.saveUser(c, userInfo, existingOauth);

		if (await loginService.needsLoginTurnstile(c)) {
			const loginToken = uuidv4();
			await c.env.kv.put(
				KvConst.OAUTH_LOGIN_TOKEN + loginToken,
				JSON.stringify({
					email: userRow.email,
					oauthId: oauthRow.oauthId
				}),
				{ expirationTtl: OAUTH_LOGIN_VERIFY_TTL }
			);
			return { userInfo: oauthRow, token: null, needVerify: true, loginToken };
		}

		const JwtToken = await loginService.login(c, { email: userRow.email, password: null }, true);
		return { userInfo: oauthRow, token: JwtToken };
	},

	buildOauthValues(userInfo) {
		const fields = ['oauthUserId', 'username', 'name', 'avatar', 'active', 'trustLevel', 'silenced', 'platform'];
		const values = {};
		for (const field of fields) {
			if (userInfo[field] !== undefined) {
				values[field] = userInfo[field];
			}
		}
		return values;
	},

	async saveUser(c, userInfo, existingOauth = null) {

		const userInfoRow = existingOauth ?? await this.getByPlatformAndUserId(c, userInfo.platform, userInfo.oauthUserId);
		const values = this.buildOauthValues(userInfo);

		if (!userInfoRow) {
			return await orm(c).insert(oauth).values(values).returning().get();
		} else {
			return await orm(c).update(oauth).set(values).where(eq(oauth.oauthId, userInfoRow.oauthId)).returning().get();
		}

	},

	assertEnabled(setting, switchKey) {
		if (setting[switchKey] !== 0) {
			throw new BizError(t('oauthDisabled'));
		}
	},

	async getByOauthId(c, oauthId) {
		return await orm(c).select().from(oauth).where(eq(oauth.oauthId, oauthId)).get();
	},

	async getByPlatformAndUserId(c, platform, oauthUserId) {
		const row = await orm(c)
			.select()
			.from(oauth)
			.where(and(eq(oauth.oauthUserId, oauthUserId), eq(oauth.platform, platform)))
			.get();

		if (row || platform !== 'linuxdo') {
			return row;
		}

		return await orm(c)
			.select()
			.from(oauth)
			.where(and(eq(oauth.oauthUserId, oauthUserId), sql`${oauth.platform} IN (0, '0', '')`))
			.get();
	},

	async deleteByUserId(c, userId) {
		await this.deleteByUserIds(c, [userId]);
	},

	async deleteByUserIds(c, userIds) {
		await orm(c).delete(oauth).where(inArray(oauth.userId, userIds)).run();
	},

	//定时任务凌晨清除未绑定邮箱的oauth用户
	async clearNoBindOathUser(c) {
		await orm(c).delete(oauth).where(eq(oauth.userId, 0)).run();
	},

}

export default oauthService
