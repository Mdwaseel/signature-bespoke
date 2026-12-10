import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Reads a Tailwind theme token (e.g. 'gold-light') as it stands under the active theme. */
export const token = (name: string, fallback = '#ffffff') =>
  (typeof window !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()) || fallback

export const isV2 = () => typeof document !== 'undefined' && document.documentElement.dataset.theme === 'v2'
