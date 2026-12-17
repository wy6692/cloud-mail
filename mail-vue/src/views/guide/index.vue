<template>
  <div ref="pageRef" class="cm-guide-page">
    <div class="guide-scroll">
      <div class="guide-wrap">
        <header class="guide-hero">
          <h1>{{ $t('guideTitle') }}</h1>
        </header>

        <!-- 1. 多邮箱与 + 号子地址 -->
        <section id="guide-alias" class="guide-card">
          <div class="card-head">
            <Layers :size="17" class="head-ic" />
            <h2>{{ $t('guideAliasTitle') }}</h2>
          </div>

          <div class="card-body">
            <ul class="bullet-list">
              <li>{{ $t('guideAliasItem1') }}</li>
              <li>{{ $t('guideAliasItem2') }}</li>
            </ul>

            <div class="plus-playground" v-if="userStore.user?.email">
              <div class="play-inputs">
                <span class="cm-mono play-base">{{ basePrefix }}+</span>
                <a-input v-model:value="plusTag" size="small" placeholder="github" style="width: 140px" />
                <span class="cm-mono play-base">@{{ baseDomain }}</span>
              </div>
              <div class="play-result">
                <code class="cm-mono">{{ generatedPlusEmail }}</code>
                <a-button size="small" type="primary" ghost @click="copyText(generatedPlusEmail)">
                  <span class="btn-ic-wrap">
                    <Copy :size="13" />
                    {{ $t('copy') }}
                  </span>
                </a-button>
              </div>
            </div>
          </div>
        </section>

        <!-- 2. 键盘快捷键 -->
        <section id="guide-shortcuts" class="guide-card">
          <div class="card-head">
            <Keyboard :size="17" class="head-ic" />
            <h2>{{ $t('guideShortcutTitle') }}</h2>
          </div>

          <div class="card-body">
            <div class="kbd-table">
              <div class="kbd-row"><div class="keys"><kbd>J</kbd> / <kbd>↓</kbd></div><span>{{ $t('guideKeyNext') }}</span></div>
              <div class="kbd-row"><div class="keys"><kbd>K</kbd> / <kbd>↑</kbd></div><span>{{ $t('guideKeyPrev') }}</span></div>
              <div class="kbd-row"><div class="keys"><kbd>R</kbd></div><span>{{ $t('reply') }}</span></div>
              <div class="kbd-row"><div class="keys"><kbd>F</kbd></div><span>{{ $t('forward') }}</span></div>
              <div class="kbd-row"><div class="keys"><kbd>S</kbd></div><span>{{ $t('star') }}</span></div>
              <div class="kbd-row"><div class="keys"><kbd>C</kbd></div><span>{{ $t('compose') }}</span></div>
              <div class="kbd-row"><div class="keys"><kbd>Esc</kbd></div><span>{{ $t('guideKeyEsc') }}</span></div>
            </div>
          </div>
        </section>

        <!-- 3. 管理员：RBAC 权限与邀请码 -->
        <section id="guide-roles" v-if="isAdmin" class="guide-card">
          <div class="card-head">
            <ShieldCheck :size="17" class="head-ic" />
            <h2>{{ $t('guideRoleTitle') }}</h2>
          </div>
          <div class="card-body">
            <div class="info-table">
              <div class="info-row"><strong>{{ $t('guideRoleDefault') }}</strong><span>{{ $t('guideRoleDefaultDesc') }}</span></div>
              <div class="info-row"><strong>{{ $t('guideRoleInvite') }}</strong><span>{{ $t('guideRoleInviteDesc') }}</span></div>
              <div class="info-row"><strong>{{ $t('guideRoleQuota') }}</strong><span>{{ $t('guideRoleQuotaDesc') }}</span></div>
              <div class="info-row"><strong>{{ $t('guideRoleDomain') }}</strong><span>{{ $t('guideRoleDomainDesc') }}</span></div>
            </div>
          </div>
        </section>

        <!-- 4. 管理员：Cloudflare 绑定速查 -->
        <section id="guide-cloudflare" v-if="isAdmin" class="guide-card">
          <div class="card-head">
            <CloudCog :size="17" class="head-ic" />
            <h2>{{ $t('guideCfTitle') }}</h2>
          </div>
          <div class="card-body">
            <div class="info-table">
              <div class="info-row"><code>db</code><span>{{ $t('guideBindDb') }}</span></div>
              <div class="info-row"><code>kv</code><span>{{ $t('guideBindKv') }}</span></div>
              <div class="info-row"><code>ws</code><span>{{ $t('guideBindWs') }}</span></div>
              <div class="info-row"><code>r2</code><span>{{ $t('guideBindR2') }}</span></div>
              <div class="info-row"><code>ai</code><span>{{ $t('guideBindAi') }}</span></div>
              <div class="info-row"><code>email / forward</code><span>{{ $t('guideBindEmail') }}</span></div>
            </div>

            <div class="quick-links">
              <a-button type="primary" ghost size="small" @click="router.push({ name: 'sys-setting', query: { tab: 'storage' } })">
                {{ $t('catStorage') }}
              </a-button>
              <a-button size="small" @click="router.push({ name: 'sys-setting', query: { tab: 'openapi' } })">
                {{ $t('catOpenApi') }}
              </a-button>
              <a-button size="small" @click="router.push({ name: 'analysis' })">
                {{ $t('setupChecklistTitle') }}
              </a-button>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, defineOptions, onMounted, onUnmounted, ref } from 'vue'
import { gsap } from 'gsap'
import { message } from 'ant-design-vue'
import { Layers, Copy, Keyboard, ShieldCheck, CloudCog } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/store/user.js'
import { hasPerm } from '@/perm/perm.js'
import { animateStagger } from '@/utils/motion.js'

defineOptions({ name: 'guide' })

const { t } = useI18n()
const router = useRouter()
const userStore = useUserStore()

const pageRef = ref(null)
const plusTag = ref('github')
let gsapCtx = null

onMounted(() => {
  if (!pageRef.value) return
  gsapCtx = gsap.context(() => {
    animateStagger('.guide-card', { y: 10, duration: 0.24, stagger: 0.045 })
  }, pageRef.value)
})

onUnmounted(() => {
  gsapCtx?.revert()
})

const isAdmin = computed(() =>
  ['setting:query', 'role:query', 'user:query', 'analysis:query'].some((k) => hasPerm(k))
)

const basePrefix = computed(() => (userStore.user?.email || 'name@example.com').split('@')[0])
const baseDomain = computed(() => (userStore.user?.email || 'name@example.com').split('@')[1] || 'example.com')
const generatedPlusEmail = computed(() => {
  const tag = plusTag.value.trim().replace(/[^a-zA-Z0-9._-]/g, '')
  return tag ? `${basePrefix.value}+${tag}@${baseDomain.value}` : `${basePrefix.value}@${baseDomain.value}`
})

async function copyText(text) {
  await navigator.clipboard?.writeText(text)
  message.success(t('copySuccessMsg'))
}
</script>

<style scoped lang="scss">
.cm-guide-page {
  flex: 1;
  min-height: 0;
  width: 100%;
  height: 100%;
  background: var(--cm-bg-list);
  overflow: hidden;
}

.guide-scroll {
  height: 100%;
  overflow-y: auto;
}

.guide-wrap {
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 24px 48px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 767px) {
    padding: 16px 14px 36px;
  }
}

.guide-hero h1 {
  font-size: 20px;
  font-weight: 650;
  color: var(--cm-text-primary);
  letter-spacing: -0.015em;
}

.guide-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  overflow: hidden;
}

.card-head {
  padding: 13px 18px;
  border-bottom: 1px solid var(--cm-border-subtle);
  display: flex;
  align-items: center;
  gap: 9px;

  .head-ic {
    color: var(--cm-accent);
    flex-shrink: 0;
  }

  h2 {
    font-size: 14.5px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--cm-text-primary);
  }
}

.card-body {
  padding: 14px 18px 16px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--cm-text-secondary);

  code {
    font-family: var(--cm-font-mono);
    font-size: 12px;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-text-primary);
  }
}

.bullet-list {
  padding-left: 18px;
  list-style: disc;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plus-playground {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: var(--cm-radius-md);
  background: var(--cm-bg-list);
  border: 1px solid var(--cm-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;

  .play-inputs,
  .play-result {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .play-base {
    font-size: 13px;
    color: var(--cm-text-secondary);
  }

  .play-result code {
    color: var(--cm-accent);
    font-weight: 600;
    padding: 3px 8px;
  }
}

.btn-ic-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  line-height: 1;
}

.kbd-table {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 16px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
}

.kbd-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 10px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-list);
  border: 1px solid var(--cm-border-subtle);

  .keys {
    min-width: 74px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  kbd {
    display: inline-block;
    min-width: 22px;
    padding: 1px 6px;
    text-align: center;
    font-family: var(--cm-font-mono);
    font-size: 11.5px;
    font-weight: 600;
    color: var(--cm-text-primary);
    background: var(--cm-bg-surface);
    border: 1px solid var(--cm-border-strong);
    border-radius: 4px;
  }
}

.info-table {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-md);
  overflow: hidden;
}

.info-row {
  display: grid;
  grid-template-columns: 180px 1fr;
  gap: 12px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--cm-border-subtle);
  align-items: baseline;

  &:last-child {
    border-bottom: 0;
  }

  strong {
    color: var(--cm-text-primary);
    font-size: 13px;
  }

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
    gap: 4px;
  }
}

.quick-links {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
