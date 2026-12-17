import { gsap } from 'gsap'

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 克制的单元素入场（仅使用 transform + opacity，动画完成后清除内联样式）
 */
export function animateEnter(target, { y = 8, duration = 0.22, delay = 0, ease = 'power2.out' } = {}) {
  if (!target || prefersReducedMotion()) return null
  return gsap.fromTo(
    target,
    { opacity: 0, y },
    {
      opacity: 1,
      y: 0,
      duration,
      delay,
      ease,
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    }
  )
}

/**
 * 克制的卡片/列表微交错入场
 */
export function animateStagger(targets, { y = 10, duration = 0.24, stagger = 0.04, ease = 'power2.out' } = {}) {
  if (!targets || prefersReducedMotion()) return null
  return gsap.fromTo(
    targets,
    { opacity: 0, y },
    {
      opacity: 1,
      y: 0,
      duration,
      stagger,
      ease,
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    }
  )
}

/**
 * 浮层/弹窗/菜单展开微动效
 */
export function animatePanelIn(target, { y = 10, scale = 0.985, duration = 0.2, ease = 'power3.out' } = {}) {
  if (!target || prefersReducedMotion()) return null
  return gsap.fromTo(
    target,
    { opacity: 0, y, scale },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration,
      ease,
      overwrite: 'auto',
      clearProps: 'transform,opacity',
    }
  )
}

/**
 * 触感微弹反馈（星标、复制成功、主题切换等小图标）
 */
export function animatePop(target, { scale = 1.18, duration = 0.22 } = {}) {
  if (!target || prefersReducedMotion()) return null
  return gsap.fromTo(
    target,
    { scale: 0.86 },
    {
      scale: 1,
      duration,
      ease: 'back.out(2.2)',
      overwrite: 'auto',
      clearProps: 'transform',
      keyframes: [
        { scale, duration: duration * 0.45, ease: 'power2.out' },
        { scale: 1, duration: duration * 0.55, ease: 'power2.out' },
      ],
    }
  )
}

/**
 * 轻按反馈
 */
export function animateTap(target) {
  if (!target || prefersReducedMotion()) return null
  return gsap.fromTo(
    target,
    { scale: 0.95 },
    {
      scale: 1,
      duration: 0.16,
      ease: 'power2.out',
      overwrite: 'auto',
      clearProps: 'transform',
    }
  )
}
