import { Page } from '../components/Parts'
import { faq } from '../data/faq'

export default function FaqPage() {
  return (
    <Page page="faq" title="常見問題">
      {faq.map((group) => (
        <section key={group.title} className="mt-6">
          <h2 className="text-[20px] font-bold">{group.title}</h2>
          <div className="mt-2 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
            {group.items.map((item) => (
              <details key={item.q}>
                <summary className="cursor-pointer px-5 py-4 text-[17px] font-bold">{item.q}</summary>
                <p className="px-5 pb-5 text-[16px] leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </Page>
  )
}
