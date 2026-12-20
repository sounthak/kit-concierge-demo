import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import CartLink from "./components/CartLink";
import WayfinderDrawer from "./components/WayfinderDrawer";
import { getProducts } from "./data/catalogue";

function ArrowRight() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
      <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

const productCollections = [
  { value: "all", label: "Shop all" },
  { value: "clothing", label: "Clothing" },
  { value: "packs-and-gear", label: "Packs & gear" },
] as const;

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <div className="border-b border-[#e5e3dc] bg-[#f1f0eb] px-5 py-2 text-center text-[10px] font-medium uppercase tracking-[0.18em] text-[#51574f]">
        Thoughtful kit for the long way round <span className="px-2 text-[#a2a399]">·</span> Free UK delivery over £100
      </div>

      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <a href="#" aria-label="Wayfell home" className="group flex items-center gap-2.5">
          <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-7 text-[#596b5d]">
            <path d="M4 23.5 13.4 8l5.2 8.1L22.4 10 29 23.5H4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="m10.5 23.5 4.1-6.7 4.2 6.7" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="font-serif text-[25px] leading-none tracking-[-0.06em]">wayfell</span>
        </a>

        <nav aria-label="Main navigation" className="hidden items-center gap-9 text-[11px] font-medium uppercase tracking-[0.14em] text-[#51574f] md:flex">
          <Link href="/?category=all#shop" className="transition-colors hover:text-[#26362d]">Shop all</Link>
          <Link href="/?category=clothing#shop" className="transition-colors hover:text-[#26362d]">Clothing</Link>
          <Link href="/?category=packs-and-gear#shop" className="transition-colors hover:text-[#26362d]">Packs &amp; gear</Link>
          <a href="#wayfinder" className="transition-colors hover:text-[#26362d]">Our field notes</a>
        </nav>

        <CartLink />
      </header>

      <section className="relative isolate min-h-[560px] overflow-hidden bg-[#465449] sm:min-h-[650px] lg:min-h-[700px]">
        <Image
          src="/images/misty-fells-hero.jpg"
          alt="Two hikers making their way beneath cloud-wrapped mountain peaks"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[62%_center] saturate-[.72]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1b2720]/75 via-[#1b2720]/35 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1b2720]/45 via-transparent to-[#dce0db]/20 mix-blend-screen" />
        <div className="relative mx-auto flex min-h-[560px] max-w-[1440px] flex-col items-start justify-center px-5 pb-28 pt-16 sm:min-h-[650px] sm:px-8 sm:pb-32 lg:min-h-[700px] lg:px-12">
          <div className="relative z-10 inline-flex max-w-[820px] flex-col items-start bg-gradient-to-r from-[#111a14]/55 via-[#111a14]/30 to-transparent px-5 py-6 sm:px-7 sm:py-8">
            <p className="mb-8 flex items-center gap-3 text-[9px] font-medium uppercase tracking-[0.22em] text-white sm:text-[10px]">
              <span className="h-px w-8 bg-white/80" />
              The outdoors, considered
            </p>
            <h1 className="max-w-[760px] font-serif text-[clamp(4.5rem,10vw,9rem)] leading-[0.82] tracking-[-0.075em] text-[#fbfaf6]">
              Take the
              <br />
              <span className="pl-8 text-[#f0f0e7] sm:pl-16">long way.</span>
            </h1>
            <p className="mt-8 max-w-[390px] text-[13px] leading-6 text-white sm:text-[15px] sm:leading-7">
              Well-made things for wherever the path takes you. Chosen to go further, and stay with you longer.
            </p>
            <Link
              href="/?category=all#shop"
              className="group mt-8 inline-flex items-center gap-5 border border-white/80 bg-[#111a14]/25 px-5 py-3.5 text-[9px] font-medium uppercase tracking-[0.17em] text-white transition-colors hover:border-[#f5f2e7] hover:bg-[#f5f2e7] hover:text-[#28342c]"
            >
              Explore the collection
              <ArrowRight />
            </Link>
          </div>
        </div>
        <div className="absolute inset-x-5 bottom-5 flex items-end justify-between border-t border-white/25 pt-4 text-white/70 sm:inset-x-8 sm:bottom-7 lg:inset-x-12">
          <p className="text-[8px] uppercase tracking-[0.2em] sm:text-[9px]">A walk into the wild <span className="px-2 text-white/40">/</span> The high country</p>
          <p className="text-[8px] uppercase tracking-[0.16em] sm:text-[9px]">Take only what you need</p>
        </div>
      </section>

      <Suspense
        fallback={
          <section id="shop" className="border-t border-[#e4e2db] bg-[#f2f1ed]">
            <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
              <p role="status" className="text-sm text-[#74776f]">Loading the collection...</p>
            </div>
          </section>
        }
      >
        <ProductCollection searchParams={searchParams} />
      </Suspense>

      <section id="wayfinder" className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 sm:py-20 md:flex-row md:items-center lg:px-12 lg:py-24">
        <div className="max-w-[600px]">
          <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-[#82867c]">A little help from the trail</p>
          <h2 className="font-serif text-4xl leading-[1.04] tracking-[-0.05em] text-[#2c302b] sm:text-5xl">Not sure what to bring?</h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#74776f]">Tell Wayfinder where you&apos;re headed. We&apos;ll help you put together a kit that feels just right.</p>
        </div>
        <WayfinderDrawer />
      </section>

      <footer className="border-t border-[#e4e2db]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-7 text-[9px] uppercase tracking-[0.16em] text-[#92948b] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <span>Wayfell — Good things for going further.</span>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <Link href="/help" className="transition-colors hover:text-[#51574f]">Help &amp; policies</Link>
            <span>Made for outside, wherever you find it.</span>
          </div>
        </div>
      </footer>
    </main>
  );
}

async function ProductCollection({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const { category } = await searchParams;
  const products = await getProducts();
  const selectedCollection =
    productCollections.find((collection) => collection.value === category)?.value ?? "all";
  const visibleProducts = products.filter((product) =>
    selectedCollection === "all" ||
    (selectedCollection === "clothing"
      ? product.category === "Clothing"
      : product.category !== "Clothing"),
  );
  const collectionTitle =
    selectedCollection === "clothing"
      ? "Clothing for the long way."
      : selectedCollection === "packs-and-gear"
        ? "Gear for the journey."
        : "Things worth taking.";

  return (
    <section id="shop" className="border-t border-[#e4e2db] bg-[#f2f1ed]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mb-9 flex flex-col justify-between gap-5 sm:mb-12 sm:flex-row sm:items-end">
          <div>
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-[#85887f]">Chosen for the journey</p>
            <h2 className="font-serif text-4xl tracking-[-0.05em] text-[#292d28] sm:text-5xl">{collectionTitle}</h2>
          </div>
          <Link href="/?category=all#shop" className="inline-flex items-center gap-3 self-start border-b border-[#b8b9b1] pb-2 text-[10px] uppercase tracking-[0.15em] text-[#63675f] transition-colors hover:border-[#606f60] hover:text-[#313b33] sm:self-auto">
            View everything <ArrowRight />
          </Link>
        </div>

        <nav aria-label="Product categories" className="mb-8 flex gap-6 border-b border-[#deddd5] text-[10px] font-medium uppercase tracking-[0.15em] sm:mb-10 sm:gap-8">
          {productCollections.map((collection) => (
            <Link
              key={collection.value}
              href={`/?category=${collection.value}#shop`}
              aria-current={selectedCollection === collection.value ? "page" : undefined}
              className={`border-b-2 pb-3 transition-colors ${
                selectedCollection === collection.value
                  ? "border-[#596b5d] text-[#26362d]"
                  : "border-transparent text-[#777a71] hover:text-[#313b33]"
              }`}
            >
              {collection.label}
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-3">
          {visibleProducts.map((product) => (
            <article id={product.id} key={product.name} className="scroll-mt-8">
              <Link href={`/products/${product.id}`} className="group block">
                <div className="relative aspect-square overflow-hidden bg-[#e8e6de]">
                  <Image
                    src={product.image}
                    alt={product.alt}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 29vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#171c18]/10 via-transparent to-transparent" />
                </div>
                <div className="flex items-start justify-between gap-2 pt-4 sm:pt-5">
                  <div>
                    <p className="text-[8px] uppercase tracking-[0.16em] text-[#8b8d84] sm:text-[9px]">{product.category}</p>
                    <h3 className="mt-1.5 font-serif text-[16px] leading-tight tracking-[-0.02em] text-[#30332e] sm:text-xl">{product.name}</h3>
                    <p className="mt-2 hidden text-[11px] text-[#878980] sm:block">{product.note}</p>
                  </div>
                  <span className="pt-4 text-[11px] text-[#4f534c] sm:pt-5 sm:text-xs">{product.price}</span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
