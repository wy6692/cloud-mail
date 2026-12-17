import { createApp } from 'vue';
import Antd from 'ant-design-vue';
import 'ant-design-vue/dist/reset.css';
import App from './App.vue';
import router from './router';
import './style.css';
import { init } from '@/init/init.js';
import { createPinia } from 'pinia';
import piniaPersistedState from 'pinia-plugin-persistedstate';
import 'nprogress/nprogress.css';
import perm from '@/perm/perm.js';
import i18n from '@/i18n/index.js';

const pinia = createPinia().use(piniaPersistedState);
const app = createApp(App).use(pinia);
await init();
app.use(Antd).use(router).use(i18n).directive('perm', perm);
app.mount('#app');
