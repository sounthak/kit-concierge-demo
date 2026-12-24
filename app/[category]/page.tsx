import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HeaderLinks from "../components/HeaderLinks";
import { getCategories, getProducts } from "../data/catalogue";

function categorySlug(category: string) {
  return category
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ category: categorySlug(category) }));
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
          <p role="status" className="p-8 text-sm text-[#74776f]">Loading category...</p>
        </main>
      }
    >
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: categoryParam } = await params;
  const categories = await getCategories();
  const category = categories.find((item) => categorySlug(item) === categoryParam);

  if (!category) {
    notFound();
  }

  const products = (await getProducts()).filter((item) => item.category === category);

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Wayfell home" className="font-serif text-[25px] leading-none tracking-[-0.06em]">
          wayfell
        </Link>
        <HeaderLinks />
      </header>

      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <Link href="/#shop" className="text-[10px] uppercase tracking-[0.15em] text-[#63675f] hover:text-[#313b33]">
          &larr; Back to the collection
        </Link>
        <h1 className="mt-5 font-serif text-4xl tracking-[-0.05em] text-[#292d28] sm:text-5xl">
          {category}
        </h1>

        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-3">
          {products.map((product) => (
            <article id={product.id} key={product.id} className="scroll-mt-8">
              <Link href={`/products/${product.id}`} className="group block">
                <div className="relative aspect-square overflow-hidden bg-[#e8e6de]">
                  <Image
                    src={product.image}
                    alt={product.alt}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 29vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex items-start justify-between gap-2 pt-4 sm:pt-5">
                  <div>
                    <h2 className="font-serif text-[16px] leading-tight tracking-[-0.02em] text-[#30332e] sm:text-xl">
                      {product.name}
                    </h2>
                    <p className="mt-2 hidden text-[11px] text-[#878980] sm:block">{product.note}</p>
                  </div>
                  <span className="pt-1 text-[11px] text-[#4f534c] sm:text-xs">{product.price}</span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
