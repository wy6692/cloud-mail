import axios from "axios";
import { message } from "ant-design-vue";
import router from "@/router";
import i18n from "@/i18n/index.js";
import { useSettingStore } from "@/store/setting.js";

const http = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL
});

http.interceptors.request.use(config => {
    const { lang } = useSettingStore();
    config.headers.Authorization = `${localStorage.getItem('token')}`;
    config.headers['accept-language'] = lang;
    return config;
});

http.interceptors.response.use(
    (res) => {
        return new Promise((resolve, reject) => {
            const noMsg = res.config.noMsg;
            const data = res.data;

            if (noMsg) {
                data.code === 200 ? resolve(data.data) : reject(data);
                return;
            }

            if (data.code === 401) {
                message.error({ content: data.message, key: 'http-err' });
                localStorage.removeItem('token');
                router.replace('/login');
                reject(data);
                return;
            }

            if (data.code === 403) {
                message.warning({ content: data.message, key: 'http-warn' });
                reject(data);
                return;
            }

            if (data.code === 502) {
                message.error({ content: String(data.message || '').replace(/<br\s*\/?>/gi, ' · '), key: 'http-502' });
                reject(data);
                return;
            }

            if (data.code !== 200) {
                message.error({ content: data.message, key: 'http-biz' });
                reject(data);
                return;
            }

            resolve(data.data);
        });
    },
    (error) => {
        if (error.status === 403) {
            location.reload();
            return;
        }
        const noMsg = error.config?.noMsg;
        if (noMsg) {
            return Promise.reject(error);
        }
        if (error.message?.includes('Network Error')) {
            message.error({ content: i18n.global.t('networkErrorMsg'), key: 'http-net' });
        } else if (error.code === 'ECONNABORTED') {
            message.error({ content: i18n.global.t('timeoutErrorMsg'), key: 'http-timeout' });
        } else if (error.response) {
            message.error({ content: i18n.global.t('serverBusyErrorMsg'), key: 'http-busy' });
        } else {
            message.error({ content: i18n.global.t('reqFailErrorMsg'), key: 'http-fail' });
        }
        return Promise.reject(error);
    }
);

export default http;
