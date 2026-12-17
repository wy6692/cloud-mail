<template>
  <div class="sec-stack">
    <div class="sec-card">
      <div class="sec-card-head">
        <h3>{{ $t('catOpenApi') }}</h3>
      </div>

      <div class="sec-card-body">
        <div class="api-step">
          <div class="api-step-head">
            <span class="step-num">1</span>
            <strong>{{ $t('apiStepToken') }}</strong>
            <code class="method-pill">POST /api/public/genToken</code>
            <button type="button" class="copy-code-btn" @click="copyCode(curlGenToken)">
              <Icon icon="lucide:copy" width="12" height="12" /> {{ $t('copy') }}
            </button>
          </div>
          <pre class="code-block">{{ curlGenToken }}</pre>
        </div>

        <div class="api-step">
          <div class="api-step-head">
            <span class="step-num">2</span>
            <strong>{{ $t('apiStepQuery') }}</strong>
            <code class="method-pill">POST /api/public/emailList</code>
            <button type="button" class="copy-code-btn" @click="copyCode(curlEmailList)">
              <Icon icon="lucide:copy" width="12" height="12" /> {{ $t('copy') }}
            </button>
          </div>
          <pre class="code-block">{{ curlEmailList }}</pre>
        </div>

        <div class="api-step">
          <div class="api-step-head">
            <span class="step-num">3</span>
            <strong>{{ $t('apiStepAddUser') }}</strong>
            <code class="method-pill">POST /api/public/addUser</code>
            <button type="button" class="copy-code-btn" @click="copyCode(curlAddUser)">
              <Icon icon="lucide:copy" width="12" height="12" /> {{ $t('copy') }}
            </button>
          </div>
          <pre class="code-block">{{ curlAddUser }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const origin = window.location.origin;

const curlGenToken = `curl -X POST "${origin}/api/public/genToken" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"admin@example.com","password":"your-password"}'`;

const curlEmailList = `curl -X POST "${origin}/api/public/emailList" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: YOUR_PUBLIC_TOKEN" \\
  -d '{"toEmail":"test@example.com","size":10,"timeSort":"desc"}'`;

const curlAddUser = `curl -X POST "${origin}/api/public/addUser" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: YOUR_PUBLIC_TOKEN" \\
  -d '{"list":[{"email":"user1@example.com","password":"password123"}]}'`;

async function copyCode(text) {
  await navigator.clipboard?.writeText(text);
  ElMessage({ message: t('copySuccessMsg'), type: 'success', plain: true });
}
</script>

<style scoped lang="scss">
.sec-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sec-card {
  background: var(--cm-bg-surface);
  border: 1px solid var(--cm-border);
  border-radius: var(--cm-radius-lg);
  overflow: hidden;
}

.sec-card-head {
  padding: 13px 18px 11px;
  border-bottom: 1px solid var(--cm-border-subtle);

  h3 {
    font-size: 14px;
    font-weight: 600;
    color: var(--cm-text-primary);
  }
}

.sec-card-body {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.api-step-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;

  .step-num {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--cm-accent);
    color: #fff;
    font-size: 11px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  strong {
    font-size: 13.5px;
    color: var(--cm-text-primary);
  }

  .method-pill {
    font-family: var(--cm-font-mono);
    font-size: 11.5px;
    padding: 2px 7px;
    border-radius: 4px;
    background: var(--cm-bg-subtle);
    border: 1px solid var(--cm-border);
    color: var(--cm-accent);
  }
}

.copy-code-btn {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 4px;
  border: 1px solid var(--cm-border);
  background: var(--cm-bg-list);
  color: var(--cm-text-secondary);
  font-size: 12px;
  cursor: pointer;

  &:hover {
    color: var(--cm-accent);
    border-color: var(--cm-accent-border);
  }
}

.code-block {
  padding: 12px 14px;
  border-radius: var(--cm-radius-sm);
  background: var(--cm-bg-sidebar);
  border: 1px solid var(--cm-border);
  font-family: var(--cm-font-mono);
  font-size: 12px;
  line-height: 1.55;
  color: var(--cm-text-primary);
  overflow-x: auto;
  white-space: pre;
}
</style>
