import './nodus-mark.css'

/** Approved source-derived brand artwork; decorative beside the existing product name. */
export function NodusMark({ className = '' }: { className?: string }) {
  return <img className={`nodus-mark ${className}`} src="./brand/nodus-mark.svg" alt="" aria-hidden="true" draggable={false} />
}
