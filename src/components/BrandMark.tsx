import crosskeyMark from '@/assets/crosskey.png'

/** Original artwork; the surrounding frame supplies breathing room. */
export function BrandMark() {
  return <span className="brand-mark" aria-hidden="true">
    <img src={crosskeyMark} alt="" width={1040} height={1036} />
  </span>
}
