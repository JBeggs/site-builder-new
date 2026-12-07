'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import type { Product } from '@/lib/types';
export function ProductPurchaseCta({
  product,
  brandColor,
  onlineCheckoutEnabled,
  enquiriesEnabled,
  contactPhone,
  contactEmail,
}: {
  product: Product;
  brandColor: string;
  onlineCheckoutEnabled: boolean;
  enquiriesEnabled: boolean;
  contactPhone?: string;
  contactEmail?: string;
}) {
  const { addLine } = useCart();
  const [added, setAdded] = useState(false);

  if (onlineCheckoutEnabled) {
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

  if (!enquiriesEnabled) {
    return (
      <p className="mt-8 text-sm text-[var(--muted)]">
        The site owner has not enabled enquiry buttons yet. Visit the contact page or check back later.
      </p>
    );
  }

  const enquiryText = `Hi, I'd like to enquire about ${product.name} (${product.price}).`;
  const wa =
    contactPhone && contactPhone.replace(/\s/g, '').length >= 9
      ? `https://wa.me/${contactPhone.replace(/\D/g, '')}?text=${encodeURIComponent(enquiryText)}`
      : null;

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-white"
          style={{ backgroundColor: '#25D366' }}
        >
          WhatsApp enquiry
        </a>
      )}
      <Link
        href={contactEmail ? `mailto:${contactEmail}?subject=${encodeURIComponent(`Enquiry: ${product.name}`)}` : '/contact'}
        className="inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium"
      >
        {contactEmail ? 'Email enquiry' : 'Contact us'}
      </Link>
      <p className="text-sm text-[var(--muted)] sm:w-full">
        Online checkout is on the Start plan — your Free site uses enquiries instead.
      </p>
    </div>
  );
}