import { signOut, useSession } from '../data/session'
import Logo from './Logo'

export type AppPage = 'dashboard' | 'check' | 'quotation' | 'workbench' | 'admin' | 'login' | 'faq'

const links: { page: AppPage; href: string; label: string }[] = [
  { page: 'dashboard', href: '#dashboard', label: '儀表板' },
  { page: 'check', href: '#quote-check', label: '報價檢查' },
  { page: 'quotation', href: '#quotation', label: '做報價單' },
  { page: 'workbench', href: '#workbench', label: '工作台' },
]

/** 首頁以外共用的上方選單；手機上選單放第二列，太長可以左右滑 */
export default function AppHeader({ page }: { page: AppPage }) {
  const session = useSession()
  return (
    <header className="border-b border-ink/10 bg-white">
      <div className="mx-auto flex max-w-[1040px] flex-wrap items-center gap-x-6 px-4 py-2">
        <a href="#top" aria-label="回首頁"><Logo className="w-24" /></a>
        <nav aria-label="App 選單" className="order-last flex w-full gap-5 overflow-x-auto text-[15px] text-forest sm:order-none sm:w-auto">
          {links.map((l) => (
            <a key={l.page} href={l.href} aria-current={l.page === page ? 'page' : undefined}
              className={`border-b-2 py-2 whitespace-nowrap ${l.page === page ? 'border-forest font-bold' : 'border-transparent hover:underline'}`}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4 text-[14px] text-forest">
          <a href="#notices" className="py-2 hover:underline">看提醒</a>
          {session ? (
            <button type="button" onClick={signOut} title={session.email} className="py-2 hover:underline">登出</button>
          ) : (
            page !== 'login' && <a href="#login" className="py-2 font-bold hover:underline">登入</a>
          )}
        </div>
      </div>
    </header>
  )
}
