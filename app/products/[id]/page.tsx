import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CartLink from "../../components/CartLink";
import ProductPurchaseActions from "../../components/ProductPurchaseActions";
import { getProducts } from "../../data/catalogue";

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map(({ id }) => ({ id }));
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
          <p role="status" className="p-8 text-sm text-[#74776f]">Loading product...</p>
        </main>
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const products = await getProducts();
  const product = products.find((item) => item.id === id);

  if (!product) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Wayfell home" className="font-serif text-[25px] leading-none tracking-[-0.06em]">
          wayfell
        </Link>
        <CartLink />
      </header>

      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <Link href="/#shop" className="text-[10px] uppercase tracking-[0.15em] text-[#63675f] hover:text-[#313b33]">
          &larr; Back to the collection
        </Link>

        <article className="mt-6 grid gap-8 sm:mt-8 sm:gap-12 md:grid-cols-2 md:items-center">
          <div className="relative aspect-square overflow-hidden bg-[#e8e6de]">
            <Image
              src={product.image}
              alt={product.alt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="max-w-xl">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#687766]">
              {product.category}
            </p>
            <h1 className="mt-3 font-serif text-4xl tracking-[-0.05em] text-[#292d28] sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-3 text-sm text-[#687766]">{product.note}</p>

            <div className="mt-8 border-y border-[#e1dfd7] py-6">
              <h2 className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#51574f]">
                Description
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#555a51]">
                {product.description}
              </p>
            </div>

            <div className="mt-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#51574f]">
                Price
              </p>
              <p className="mt-1 text-2xl text-[#30332e]">{product.price}</p>
            </div>
            <ProductPurchaseActions productId={product.id} productName={product.name} />
          </div>
        </article>
      </div>
    </main>
  );
}
