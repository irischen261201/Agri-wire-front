/**
 * 正式 Logo（A1，彩色橫式）。原檔在 public/assets/brand/logo-original.png。
 * 深色底上（頁尾）先放在白色圓角底板上，等反白版 Logo 出來再換。
 */
export default function Logo({ inverse = false, className = 'w-40' }: { inverse?: boolean; className?: string }) {
  const img = <img src="./assets/brand/logo.webp" alt="Agri-Wire 蔬菜小道" width={800} height={419} className="block h-auto w-full" />
  if (inverse) {
    return <span className={`block rounded-xl bg-white px-3 py-2 ${className}`}>{img}</span>
  }
  return <span className={`block ${className}`}>{img}</span>
}
