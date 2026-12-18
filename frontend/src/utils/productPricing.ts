import type { Product } from '@/types';

type VariantSelection = {
  size?: string;
  color?: string;
};

export function getVariantPriceOverride(
  product: Pick<Product, 'sizes' | 'colors'>,
  selection: VariantSelection
): number | undefined {
  const sizePrice = product.sizes?.find((variant) => variant.name === selection.size)?.price;
  if (sizePrice != null) return sizePrice;

  return product.colors.find((variant) => variant.name === selection.color)?.price;
}

export function getVariantImage(
  product: Pick<Product, 'images' | 'colors'>,
  color?: string
): string {
  return (
    product.colors?.find((variant) => variant.name === color)?.image ||
    product.images[0] ||
    '/ee976c31-e0c9-4d59-a85f-bc2c81c58448.jpg'
  );
}
