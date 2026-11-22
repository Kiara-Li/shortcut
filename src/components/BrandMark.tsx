import crosskeyMark from '@/assets/crosskey-glass-ui.png'

/** White app tile with built-in transparent breathing room. */
export function BrandMark() {
  return <span className="brand-mark" aria-hidden="true">
    <img src={crosskeyMark} alt="" width={128} height={128} />
  </span>
}
