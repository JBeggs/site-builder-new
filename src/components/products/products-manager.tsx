'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Package,
  Plus,
  Trash2,
  Pencil,
  Upload,
  Download,
  Rows3,
  Loader2,
} from 'lucide-react';
import {
  products,
  categories as categoryApi,
  productImages,
  ApiError,
  getOwnerApiCredentials,
} from '@/lib/api';
import { formatClientApiError } from '@/lib/api-client-error';
import { parseApiFieldErrors } from '@/lib/api-errors';
import {
  parseProductCsv,
  productCsvTemplate,
  type ProductCsvRow,
} from '@/lib/products-csv';
import type { Category, Product, ProductCreatePayload } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AppImage } from '@/components/ui/app-image';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import type { ProductLimitSnapshot } from '@/lib/commerce/product-limits';

type TabId = 'quick' | 'list' | 'bulk';

const emptyQuickForm = () => ({
  name: '',
  price: '',
  description: '',
  categoryId: '',
  stockQuantity: '',
  sku: '',
  status: 'active' as 'active' | 'draft',
});

const emptyBulkRow = (): ProductCsvRow => ({
  name: '',
  price: '',
  description: '',
  category_slug: '',
  stock_quantity: '',
  sku: '',
  status: 'active',
});

class FieldValidationError extends Error {
  fields: Record<string, string>;
  constructor(fields: Record<string, string>) {
    super('validation');
    this.fields = fields;
  }
}

interface ProductsManagerProps {
  compact?: boolean;
  readOnly?: boolean;
  initialTab?: TabId;
  initialEditProductId?: string;
}

export function ProductsManager({
  compact,
  readOnly,
  initialTab = 'quick',
  initialEditProductId,
}: ProductsManagerProps) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [items, setItems] = useState<Product[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [quick, setQuick] = useState(emptyQuickForm);
  const [quickImage, setQuickImage] = useState<File | null>(null);
  const [quickPreview, setQuickPreview] = useState<string | null>(null);
  const [quickErrors, setQuickErrors] = useState<Record<string, string>>({});
  const [quickSaving, setQuickSaving] = useState(false);

  const [editing, setEditing] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState(emptyQuickForm);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [editSaving, setEditSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [bulkRows, setBulkRows] = useState<ProductCsvRow[]>([emptyBulkRow(), emptyBulkRow()]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState<string | null>(null);
  const [limitSnapshot, setLimitSnapshot] = useState<ProductLimitSnapshot | null>(null);

  const categoryBySlug = useMemo(() => {
    const map = new Map<string, Category>();
    cats.forEach((c) => map.set(c.slug, c));
    return map;
  }, [cats]);

  const loadLimitSnapshot = useCallback(async () => {
    try {
      const { access, companyId } = getOwnerApiCredentials();
      if (!access || !companyId) return;
      const res = await fetch('/api/owner/products', {
        headers: {
          Authorization: `Bearer ${access}`,
          'X-Company-Id': companyId,
        },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { snapshot: ProductLimitSnapshot };
      setLimitSnapshot(data.snapshot);
    } catch (err) {
      console.warn('product limit snapshot:', formatClientApiError(err));
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoadingList(true);
    setGlobalError(null);
    try {
      const [productList, categoryList] = await Promise.all([
        products.list(),
        categoryApi.list(),
      ]);
      setItems(productList);
      setCats(categoryList);
      await loadLimitSnapshot();
    } catch (err) {
      setGlobalError(formatClientApiError(err));
    } finally {
      setLoadingList(false);
    }
  }, [loadLimitSnapshot]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount-only data fetch
    void loadAll();
  }, [loadAll]);

  const resolveCategoryId = (slugOrId: string): string | null => {
    const trimmed = slugOrId.trim();
    if (!trimmed) return null;
    const bySlug = categoryBySlug.get(trimmed);
    if (bySlug) return bySlug.id;
    const byId = cats.find((c) => c.id === trimmed);
    return byId?.id ?? null;
  };

  const uploadProductImage = async (file: File): Promise<string> => {
    const uploaded = await productImages.upload(file);
    return uploaded.url;
  };

  const buildPayload = async (
    row: {
      name: string;
      price: string;
      description: string;
      categoryId: string;
      stockQuantity: string;
      sku: string;
      status: 'active' | 'draft';
    },
    imageFile: File | null,
    existingImageUrl?: string
  ): Promise<ProductCreatePayload> => {
    let imageUrl = existingImageUrl || '';
    if (imageFile) {
      imageUrl = await uploadProductImage(imageFile);
    }
    if (!imageUrl) {
      throw new FieldValidationError({ image: 'Product image is required' });
    }

    const stockRaw = row.stockQuantity.trim();
    const stockQty = stockRaw === '' ? null : Number(stockRaw);
    if (stockRaw !== '' && Number.isNaN(stockQty)) {
      throw new FieldValidationError({ stock_quantity: 'Stock must be a number' });
    }

    return {
      name: row.name.trim(),
      description: row.description.trim() || row.name.trim(),
      price: row.price.trim(),
      category: row.categoryId,
      image: imageUrl,
      status: row.status,
      in_stock: stockQty === null ? true : stockQty > 0,
      stock_quantity: stockQty,
      track_inventory: stockQty !== null,
      sku: row.sku.trim() || undefined,
    };
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    setQuickErrors({});
    setQuickSaving(true);
    try {
      if (!quick.categoryId) {
        setQuickErrors({ category: 'Category is required' });
        return;
      }
      const payload = await buildPayload(quick, quickImage);
      await products.create(payload);
      setQuick(emptyQuickForm());
      setQuickImage(null);
      setQuickPreview(null);
      await loadAll();
      setTab('list');
    } catch (err) {
      if (err instanceof FieldValidationError) {
        setQuickErrors(err.fields);
        return;
      }
      if (err instanceof ApiError) {
        const data = err.data as { code?: string; error?: string } | undefined;
        if (data?.code === 'product_limit_exceeded') {
          setGlobalError(data.error || err.message);
          await loadLimitSnapshot();
          return;
        }
        setQuickErrors(parseApiFieldErrors(err.data));
        if (Object.keys(parseApiFieldErrors(err.data)).length === 0) {
          setGlobalError(formatClientApiError(err));
        }
        return;
      }
      setGlobalError(formatClientApiError(err));
    } finally {
      setQuickSaving(false);
    }
  };

  const openEdit = (product: Product) => {
    const categoryId =
      typeof product.category === 'string' ? product.category : product.category?.id || '';
    setEditing(product);
    setEditForm({
      name: product.name,
      price: product.price,
      description: product.description,
      categoryId,
      stockQuantity:
        product.stock_quantity === null || product.stock_quantity === undefined
          ? ''
          : String(product.stock_quantity),
      sku: product.sku || '',
      status: product.status === 'draft' ? 'draft' : 'active',
    });
    setEditErrors({});
  };

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!initialEditProductId || readOnly || loadingList) return;
    const product = items.find((p) => p.id === initialEditProductId);
    if (product) {
      openEdit(product);
      return;
    }
    if (items.length > 0) {
      setGlobalError(`Product ${initialEditProductId} was not found.`);
    }
  }, [initialEditProductId, items, loadingList, readOnly]);

  const saveEdit = async () => {
    if (!editing || readOnly) return;
    setEditErrors({});
    setEditSaving(true);
    try {
      const payload = await buildPayload(editForm, null, editing.image);
      await products.update(editing.id, payload);
      setEditing(null);
      await loadAll();
    } catch (err) {
      if (err instanceof FieldValidationError) {
        setEditErrors(err.fields);
        return;
      }
      if (err instanceof ApiError) {
        const fields = parseApiFieldErrors(err.data);
        setEditErrors(fields);
        if (Object.keys(fields).length === 0) {
          setGlobalError(formatClientApiError(err));
        }
        return;
      }
      setGlobalError(formatClientApiError(err));
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId || readOnly) return;
    setDeleteLoading(true);
    try {
      await products.delete(deleteId);
      setDeleteId(null);
      await loadAll();
    } catch (err) {
      setGlobalError(formatClientApiError(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const importCsv = async (file: File) => {
    const text = await file.text();
    const rows = parseProductCsv(text);
    if (rows.length === 0) {
      setBulkResult('No product rows found in CSV.');
      return;
    }
    setBulkRows(rows);
    setBulkResult(`Loaded ${rows.length} rows from CSV. Review and click “Create all”.`);
    setTab('bulk');
  };

  const runBulkCreate = async (rows: ProductCsvRow[]) => {
    if (readOnly) return;
    const validRows = rows.filter((r) => r.name.trim());
    if (limitSnapshot && validRows.length > limitSnapshot.remaining) {
      setBulkResult(
        `This import would add ${validRows.length} products, but your plan has ${limitSnapshot.remaining} slot(s) left. Remove some rows or upgrade when ready.`
      );
      return;
    }
    setBulkSaving(true);
    setBulkResult(null);
    let ok = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row.name.trim()) continue;
      const categoryId = resolveCategoryId(row.category_slug);
      if (!categoryId) {
        failed += 1;
        errors.push(`Row ${i + 1}: unknown category “${row.category_slug}”`);
        continue;
      }
      try {
        const payload: ProductCreatePayload = {
          name: row.name.trim(),
          description: row.description.trim() || row.name.trim(),
          price: row.price.trim() || '0',
          category: categoryId,
          image: 'https://placehold.co/600x600?text=Product',
          status: row.status === 'draft' ? 'draft' : 'active',
          in_stock: true,
          sku: row.sku.trim() || undefined,
        };
        const stockRaw = row.stock_quantity.trim();
        if (stockRaw) {
          const qty = Number(stockRaw);
          if (!Number.isNaN(qty)) {
            payload.stock_quantity = qty;
            payload.track_inventory = true;
            payload.in_stock = qty > 0;
          }
        }
        await products.create(payload);
        ok += 1;
      } catch (err) {
        failed += 1;
        const msg =
          err instanceof ApiError
            ? Object.values(parseApiFieldErrors(err.data)).join(', ') ||
              formatClientApiError(err)
            : formatClientApiError(err);
        errors.push(`Row ${i + 1} (${row.name}): ${msg}`);
      }
    }

    setBulkResult(
      `Created ${ok} product(s). ${failed} failed.${errors.length ? ` ${errors.slice(0, 3).join(' ')}` : ''}`
    );
    setBulkSaving(false);
    await loadAll();
  };

  const tabs: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'quick', label: 'Quick add', icon: Plus },
    { id: 'list', label: 'All products', icon: Package },
    { id: 'bulk', label: 'Bulk add', icon: Rows3 },
  ];

  const atLimit = limitSnapshot?.atLimit ?? false;

  return (
    <div className={cn('space-y-4', compact ? '' : 'mx-auto max-w-5xl')}>
      {limitSnapshot && (
        <p
          className={cn(
            'rounded-lg border px-3 py-2 text-sm',
            atLimit
              ? 'border-amber-200/80 bg-amber-50/90 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
          )}
        >
          {limitSnapshot.currentCount} / {limitSnapshot.limit} products on your{' '}
          {limitSnapshot.planLabel} plan.
          {atLimit ? (
            <>
              {' '}
              You can keep editing existing products. To add more, upgrade in{' '}
              <Link href="/settings" className="font-medium text-indigo-600 hover:underline dark:text-indigo-300">
                Settings → Plan
              </Link>{' '}
              when it suits you.
            </>
          ) : null}
        </p>
      )}
      {!compact && (
        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium',
                  tab === t.id ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                )}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {compact && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <Button
              key={t.id}
              type="button"
              size="sm"
              variant={tab === t.id ? 'primary' : 'outline'}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
      )}

      {globalError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{globalError}</div>
      )}

      {readOnly && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          View only — you need business owner access to add or edit products.
        </div>
      )}

      {tab === 'quick' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick add product</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  name="name"
                  label="Name"
                  value={quick.name}
                  onChange={(e) => setQuick((p) => ({ ...p, name: e.target.value }))}
                  required
                  disabled={readOnly}
                  error={quickErrors.name}
                />
              </div>
              <Input
                label="Price"
                value={quick.price}
                onChange={(e) => setQuick((p) => ({ ...p, price: e.target.value }))}
                placeholder="0.00"
                required
                disabled={readOnly}
                error={quickErrors.price}
              />
              <CategorySelect
                label="Category"
                categories={cats}
                value={quick.categoryId}
                onChange={(id) => setQuick((p) => ({ ...p, categoryId: id }))}
                disabled={readOnly}
                error={quickErrors.category}
                onRefresh={loadAll}
              />
              <div className="sm:col-span-2">
                <Textarea
                  label="Description"
                  value={quick.description}
                  onChange={(e) => setQuick((p) => ({ ...p, description: e.target.value }))}
                  rows={3}
                  disabled={readOnly}
                  error={quickErrors.description}
                />
              </div>
              <Input
                label="Stock quantity (optional)"
                value={quick.stockQuantity}
                onChange={(e) => setQuick((p) => ({ ...p, stockQuantity: e.target.value }))}
                disabled={readOnly}
                error={quickErrors.stock_quantity}
              />
              <Input
                label="SKU (optional)"
                value={quick.sku}
                onChange={(e) => setQuick((p) => ({ ...p, sku: e.target.value }))}
                disabled={readOnly}
                error={quickErrors.sku}
              />
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Image</label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={readOnly}
                  className="block w-full text-sm text-gray-600"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setQuickImage(file || null);
                    setQuickPreview(file ? URL.createObjectURL(file) : null);
                  }}
                />
                {quickErrors.image && (
                  <p className="mt-1 text-sm text-red-600">{quickErrors.image}</p>
                )}
                {quickPreview && (
                  <div className="relative mt-2 h-32 w-32 overflow-hidden rounded-lg">
                    <AppImage src={quickPreview} alt="" fill className="object-cover" />
                  </div>
                )}
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={readOnly || atLimit}
                  isLoading={quickSaving}
                  className="w-full sm:w-auto"
                >
                  Add product
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'list' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">Products ({items.length})</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={loadAll}>
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            {loadingList ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : items.length === 0 ? (
              <div className="py-12 text-center text-gray-500">
                <Package className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <p>No products yet. Use Quick add to create your first one.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {items.map((product) => {
                  const thumb = product.image_thumbnail || product.image;
                  const catLabel =
                    product.category_name ||
                    (typeof product.category === 'object' ? product.category?.name : '');
                  return (
                    <li
                      key={product.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                          {thumb ? (
                            <AppImage src={thumb} alt="" fill className="object-cover" />
                          ) : (
                            <Package className="m-auto h-6 w-6 text-gray-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-900">{product.name}</p>
                          <p className="text-sm text-gray-500">
                            {formatCurrency(product.price)}
                            {catLabel ? ` · ${catLabel}` : ''}
                            {product.status !== 'active' ? ` · ${product.status}` : ''}
                          </p>
                        </div>
                      </div>
                      {!readOnly && (
                        <div className="flex shrink-0 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(product)}
                          >
                            <Pencil className="mr-1 h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteId(product.id)}
                          >
                            <Trash2 className="mr-1 h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'bulk' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">CSV import</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const blob = new Blob([productCsvTemplate()], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'products-template.csv';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                Download template
              </Button>
              <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                <Upload className="mr-2 h-4 w-4" />
                Upload CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  disabled={readOnly}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) importCsv(f);
                  }}
                />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg">Add multiple rows</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={readOnly}
                onClick={() => setBulkRows((r) => [...r, emptyBulkRow()])}
              >
                <Plus className="mr-1 h-4 w-4" />
                Row
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 overflow-x-auto">
              {bulkRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid min-w-[640px] grid-cols-2 gap-2 rounded-lg border border-gray-100 p-3 sm:grid-cols-4"
                >
                  <Input
                    placeholder="Name"
                    value={row.name}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, name: val } : r))
                      );
                    }}
                  />
                  <Input
                    placeholder="Price"
                    value={row.price}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, price: val } : r))
                      );
                    }}
                  />
                  <Input
                    placeholder="Category slug"
                    value={row.category_slug}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, category_slug: val } : r))
                      );
                    }}
                  />
                  <Input
                    placeholder="Stock"
                    value={row.stock_quantity}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBulkRows((rows) =>
                        rows.map((r, i) => (i === idx ? { ...r, stock_quantity: val } : r))
                      );
                    }}
                  />
                </div>
              ))}
              <Button
                type="button"
                disabled={readOnly || bulkSaving}
                isLoading={bulkSaving}
                onClick={() => runBulkCreate(bulkRows)}
              >
                Create all
              </Button>
              {bulkResult && <p className="text-sm text-gray-600">{bulkResult}</p>}
              <p className="text-xs text-gray-500">
                CSV rows without an image use a placeholder URL until you edit each product and
                upload a real image.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(editing)}
        title="Edit product"
        confirmLabel="Save"
        isLoading={editSaving}
        onConfirm={saveEdit}
        onCancel={() => setEditing(null)}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Name"
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              error={editErrors.name}
            />
          </div>
          <Input
            label="Price"
            value={editForm.price}
            onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))}
            error={editErrors.price}
          />
          <CategorySelect
            label="Category"
            categories={cats}
            value={editForm.categoryId}
            onChange={(id) => setEditForm((p) => ({ ...p, categoryId: id }))}
            error={editErrors.category}
            onRefresh={loadAll}
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              value={editForm.description}
              onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              error={editErrors.description}
            />
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete product?"
        description="This archives the product on the backend (soft delete)."
        confirmLabel="Delete"
        isLoading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

function CategorySelect({
  label,
  categories,
  value,
  onChange,
  disabled,
  error,
  onRefresh,
}: {
  label: string;
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  error?: string;
  onRefresh: () => void;
}) {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const createCategory = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const cat = await categoryApi.create({ name: newName.trim() });
      await onRefresh();
      onChange(cat.id);
      setNewName('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      {label && <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full rounded-lg border px-3 py-2 text-sm',
          error ? 'border-red-300' : 'border-gray-300',
          disabled && 'cursor-not-allowed bg-gray-50'
        )}
      >
        <option value="">Select category</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      {!disabled && (
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category name"
            className="flex-1 rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
          />
          <Button type="button" size="sm" variant="outline" isLoading={creating} onClick={createCategory}>
            Add
          </Button>
        </div>
      )}
    </div>
  );
}