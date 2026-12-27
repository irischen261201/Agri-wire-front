import Logo from './Logo'

/** 報價檢查與報價單共用的上方選單 */
export default function AppHeader({ page }: { page: 'check' | 'quotation' }) {
  return (
    <header className="border-b border-ink/10 bg-white">
      <div className="mx-auto flex max-w-[1040px] items-center justify-between px-4 py-2">
        <a href="#top" aria-label="回首頁"><Logo className="w-24" /></a>
        <nav aria-label="App 選單" className="flex gap-4 text-[14px] text-forest">
          {page === 'check' ? (
            <a href="#quotation" className="py-2 font-bold hover:underline">做報價單</a>
          ) : (
            <a href="#quote-check" className="py-2 font-bold hover:underline">報價檢查</a>
          )}
          <a href="#notices" className="py-2 hover:underline">看提醒</a>
          <a href="#reminder" className="py-2 hover:underline">設定推播</a>
        </nav>
      </div>
    </header>
  )
}
