'use client';

import { useState } from 'react';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import type { Product } from '@/lib/types';

export function AddToCartButton({
  product,
  brandColor,
}: {
  product: Product;
  brandColor: string;
}) {
  const { addLine } = useCart();
  const [added, setAdded] = useState(false);

  return (
    <Button
      type="button"
      className="mt-8"
      style={{ backgroundColor: brandColor }}
      disabled={product.in_stock === false}
      onClick={async () => {
        await addLine({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.image_thumbnail || product.image,
          price: product.price,
          quantity: 1,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
      }}
    >
      {added ? 'Added to cart' : 'Add to cart'}
    </Button>
  );
}