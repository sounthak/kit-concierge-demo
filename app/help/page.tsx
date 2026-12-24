import type { Metadata } from "next";
import Link from "next/link";
import HeaderLinks from "../components/HeaderLinks";
import { faqs, policies } from "../data/policies";

export const metadata: Metadata = {
  title: "Help & policies | Wayfell",
  description: "Delivery, returns, warranty and answers to common Wayfell questions.",
};

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <div className="border-b border-[#e5e3dc] bg-[#f1f0eb] px-5 py-2 text-center text-[10px] font-medium uppercase tracking-[0.18em] text-[#51574f]">
        Thoughtful kit for the long way round <span className="px-2 text-[#a2a399]">·</span> Free UK delivery over £100
      </div>

      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Wayfell home" className="flex items-center gap-2.5">
          <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-7 text-[#596b5d]">
            <path d="M4 23.5 13.4 8l5.2 8.1L22.4 10 29 23.5H4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="m10.5 23.5 4.1-6.7 4.2 6.7" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="font-serif text-[25px] leading-none tracking-[-0.06em]">wayfell</span>
        </Link>
        <HeaderLinks />
      </header>

      <div className="mx-auto max-w-[1000px] px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:px-12 lg:pt-24">
        <section aria-labelledby="help-title" className="border-b border-[#e4e2db] pb-10 sm:pb-14">
          <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-[#82867c]">The useful details</p>
          <h1 id="help-title" className="font-serif text-5xl leading-[0.98] tracking-[-0.05em] text-[#292d28] sm:text-6xl">Help &amp; policies</h1>
          <p className="mt-5 max-w-xl text-sm leading-6 text-[#74776f]">A few clear notes on getting your kit, sending it back, and looking after it.</p>
        </section>

        <section aria-labelledby="policies-title" className="pt-10 sm:pt-14">
          <h2 id="policies-title" className="mb-6 font-serif text-3xl tracking-[-0.04em] text-[#30332e]">Our policies</h2>
          <div className="grid gap-x-12 sm:grid-cols-2">
            {policies.map((policy) => (
              <article key={policy.title} className="border-t border-[#dcdad2] py-5 sm:py-6">
                <h3 className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#596b5d]">{policy.title}</h3>
                <p className="mt-3 text-[13px] leading-6 text-[#666a62]">{policy.content}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-title" className="mt-10 border-t border-[#e4e2db] pt-10 sm:mt-14 sm:pt-14">
          <h2 id="faq-title" className="mb-6 font-serif text-3xl tracking-[-0.04em] text-[#30332e]">Good to know</h2>
          <div>
            {faqs.map((faq) => (
              <details key={faq.question} className="group border-t border-[#dcdad2] py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-[13px] font-medium text-[#3d433c] marker:hidden">
                  {faq.question}
                  <span aria-hidden="true" className="text-lg leading-none text-[#798176] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-2xl pt-3 pr-8 text-[13px] leading-6 text-[#74776f]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <footer className="border-t border-[#e4e2db]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-7 text-[9px] uppercase tracking-[0.16em] text-[#92948b] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Link href="/" className="transition-colors hover:text-[#51574f]">Wayfell — Good things for going further.</Link>
          <Link href="/" className="transition-colors hover:text-[#51574f]">Back to the shop</Link>
        </div>
      </footer>
    </main>
  );
}