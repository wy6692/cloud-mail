import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
    state: () => ({
        asideShow: window.innerWidth > 1024,
        accountShow: false,
        backgroundLoading: true,
        changeNotice: 0,
        writerRef: null,
        changePreview: 0,
        previewData: {},
        key: 0,
        dark: false,
        // Fastmail 风格阅读与工作区偏好
        splitView: true,
        density: 'comfortable', // 'comfortable' | 'compact'
        readingExpanded: false,
        wsConnected: false,
        asideCount: {
            email: 0,
            send: 0,
            sysEmail: 0
        }
    }),
    actions: {
        showNotice() {
            this.changeNotice++
        },
        previewNotice(data) {
            this.previewData = data
            this.changePreview++
        },
        setDark(nextIsDark) {
            const val = Boolean(nextIsDark)
            this.dark = val
            document.documentElement.classList.toggle('dark', val)
            document.getElementById('theme-color-meta')?.setAttribute(
                'content',
                val ? '#161614' : '#F4F3EF'
            )
        },
        toggleDark() {
            this.setDark(!this.dark)
        }
    },
    persist: {
        pick: ['accountShow', 'dark', 'splitView', 'density'],
    },
})
