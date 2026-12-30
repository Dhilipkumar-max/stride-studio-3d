import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PRODUCTS, getMainGalleryImage, getProductBySlug, getRelatedProducts } from "@/data/products";
import { ProductDetail } from "@/components/product/ProductDetail";
import { ProductDetailSkeleton } from "@/components/product/ProductDetailSkeleton";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/** Pre-render every catalogue product; unknown slugs are resolved at request time and 404. */
export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product not found" };

  const image = getMainGalleryImage(product);
  return {
    title: `${product.name} — ${product.collection}`,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} · Stride Studio`,
      description: product.shortDescription,
      images: image ? [{ url: image.src, alt: image.alt }] : undefined,
    },
  };
}

async function ProductRoute({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const related = getRelatedProducts(product, 4);
  return <ProductDetail product={product} related={related} />;
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductRoute params={params} />
    </Suspense>
  );
}
