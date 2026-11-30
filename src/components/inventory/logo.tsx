// naokoffi teacup mark. The asset is white-on-transparent; it's drawn as a CSS mask
// filled with the current text color, so it is dark in light mode, white in dark mode,
// and follows the theme crossfade without swapping images.
const LOGO_SRC = '/brand/naokoffi-logo-white.png'
const ASPECT = 345 / 280

export function Logo({ height = 56, className = '' }: { height?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label="naokoffi"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        height,
        width: Math.round(height * ASPECT),
        maskImage: `url(${LOGO_SRC})`,
        WebkitMaskImage: `url(${LOGO_SRC})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  )
}
