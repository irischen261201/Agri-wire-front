/**
 * 正式 Logo（A1，彩色橫式）。原檔在 public/assets/brand/logo-original.png。
 * inverse：深色底用的反白版，文字與房子是白色，背景透明。
 */
export default function Logo({ inverse = false, className = 'w-40' }: { inverse?: boolean; className?: string }) {
  const [src, height] = inverse ? ['./assets/brand/logo-reverse.webp', 421] : ['./assets/brand/logo.webp', 419]
  return (
    <span className={`block ${className}`}>
      <img src={src} alt="Agri-Wire 蔬菜小道" width={800} height={height} className="block h-auto w-full" />
    </span>
  )
}
