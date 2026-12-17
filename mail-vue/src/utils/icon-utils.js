import { getExtName } from "@/utils/file-utils.js";

export function getIconByName(filename) {
    const extName = getExtName(filename);
    if (['zip', 'rar', '7z', 'tar', 'tgz'].includes(extName)) return {
        icon: 'lucide:file-archive',
        width: '18px',
        height: '18px',
        color: 'var(--cm-warning)',
    };
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'jfif'].includes(extName)) return {
        icon: 'lucide:image',
        width: '18px',
        height: '18px',
        color: 'var(--cm-accent)',
    };
    if (['mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv'].includes(extName)) return {
        icon: 'lucide:film',
        width: '18px',
        height: '18px',
        color: 'var(--cm-accent)',
    };
    if (['txt', 'md', 'ini', 'conf'].includes(extName)) return {
        icon: 'lucide:file-text',
        width: '18px',
        height: '18px',
        color: 'var(--cm-text-secondary)',
    };
    if (['doc', 'docx'].includes(extName)) return {
        icon: 'lucide:file-text',
        width: '18px',
        height: '18px',
        color: 'var(--cm-accent)',
    };
    if (['xls', 'csv', 'xlsx'].includes(extName)) return {
        icon: 'lucide:file-spreadsheet',
        width: '18px',
        height: '18px',
        color: 'var(--cm-success)',
    };
    if (['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a'].includes(extName)) return {
        icon: 'lucide:music',
        width: '18px',
        height: '18px',
        color: 'var(--cm-stamp)',
    };
    if (['ppt', 'pptx', 'pps', 'potx', 'pot'].includes(extName)) return {
        icon: 'lucide:presentation',
        width: '18px',
        height: '18px',
        color: 'var(--cm-stamp)',
    };
    if (extName === 'pdf') return {
        icon: 'lucide:file-text',
        width: '18px',
        height: '18px',
        color: 'var(--cm-danger)',
    };
    return {
        icon: 'lucide:paperclip',
        width: '18px',
        height: '18px',
        color: 'var(--cm-text-secondary)',
    };
}
