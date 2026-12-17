import { getExtName } from '@/utils/file-utils.js'
import {
  FileArchive,
  Image,
  Film,
  FileText,
  FileSpreadsheet,
  Music,
  Presentation,
  Paperclip,
} from 'lucide-vue-next'

export function getIconByName(filename) {
  const extName = getExtName(filename)
  if (['zip', 'rar', '7z', 'tar', 'tgz'].includes(extName)) {
    return { component: FileArchive, color: 'var(--cm-warning)' }
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'jfif'].includes(extName)) {
    return { component: Image, color: 'var(--cm-accent)' }
  }
  if (['mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv'].includes(extName)) {
    return { component: Film, color: 'var(--cm-accent)' }
  }
  if (['txt', 'md', 'ini', 'conf'].includes(extName)) {
    return { component: FileText, color: 'var(--cm-text-secondary)' }
  }
  if (['doc', 'docx'].includes(extName)) {
    return { component: FileText, color: 'var(--cm-accent)' }
  }
  if (['xls', 'csv', 'xlsx'].includes(extName)) {
    return { component: FileSpreadsheet, color: 'var(--cm-success)' }
  }
  if (['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a'].includes(extName)) {
    return { component: Music, color: 'var(--cm-stamp)' }
  }
  if (['ppt', 'pptx', 'pps', 'potx', 'pot'].includes(extName)) {
    return { component: Presentation, color: 'var(--cm-stamp)' }
  }
  if (extName === 'pdf') {
    return { component: FileText, color: 'var(--cm-danger)' }
  }
  return { component: Paperclip, color: 'var(--cm-text-secondary)' }
}
