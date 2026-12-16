/** 首屏與產地地圖之間的田園帶：農田插畫＋慢慢開過的貨車（從產地到市場）。 */
export default function FarmStrip() {
  return (
    <div className="relative -mb-px h-36 overflow-hidden md:h-52" aria-hidden="true">
      <img src="/assets/web/farmland.webp" alt="" className="absolute bottom-6 left-1/2 w-[1100px] max-w-none -translate-x-1/2 md:w-[1600px]" />
      <img src="/assets/web/truck.webp" alt="" className="anim-drive absolute bottom-3 left-0 w-32 md:w-44" />
      <svg className="absolute bottom-0 left-0 h-10 w-full" viewBox="0 0 1440 40" preserveAspectRatio="none">
        <path d="M0 22 Q180 4 360 20 T720 18 T1080 22 T1440 16 V40 H0 Z" fill="#ffffff" />
      </svg>
    </div>
  )
}
