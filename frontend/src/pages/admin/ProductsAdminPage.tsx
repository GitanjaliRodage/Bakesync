import { useEffect, useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import Pagination from '@/components/common/Pagination';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { getErrorMessage } from '@/services/api';
import { catalogService } from '@/services/catalogService';
import { mediaService } from '@/services/mediaService';
import type { ProductResponse, ProductVariantResponse } from '@/types';
import { formatMoney } from '@/utils/format';

interface ProductDraft {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  preparationNotes: string;
  active: boolean;
  featured: boolean;
  bestSeller: boolean;
}

interface VariantDraft {
  id: number | null;
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  weightGrams: string;
  customWeight: boolean;
  active: boolean;
}

interface PendingDelete {
  kind: 'product' | 'variant' | 'image';
  id: number;
  label: string;
}

const EMPTY_PRODUCT: ProductDraft = {
  categoryId: '',
  name: '',
  slug: '',
  description: '',
  preparationNotes: '',
  active: true,
  featured: false,
  bestSeller: false,
};

const EMPTY_VARIANT: VariantDraft = {
  id: null,
  name: '',
  sku: '',
  price: '',
  compareAtPrice: '',
  weightGrams: '',
  customWeight: false,
  active: true,
};

function parseNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function toVariantDraft(variant: ProductVariantResponse): VariantDraft {
  return {
    id: variant.id,
    name: variant.name,
    sku: variant.sku,
    price: String(variant.price),
    compareAtPrice: variant.compareAtPrice == null ? '' : String(variant.compareAtPrice),
    weightGrams: variant.weightGrams == null ? '' : String(variant.weightGrams),
    customWeight: variant.customWeight,
    active: variant.active,
  };
}

export default function ProductsAdminPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(0);
  const size = 10;

  const [productDraft, setProductDraft] = useState<ProductDraft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [managingId, setManagingId] = useState<number | null>(null);
  const [variantDraft, setVariantDraft] = useState<VariantDraft | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  const products = useApi(
    () => catalogService.listProducts({ activeOnly: false, search: debouncedSearch || undefined, page, size }),
    [debouncedSearch, page],
  );
  const categories = useApi(() => catalogService.listCategories({ activeOnly: false, size: 200 }), []);
  const managed = useApi(
    () => (managingId == null ? Promise.resolve(null) : catalogService.getProduct(managingId)),
    [managingId],
  );

  const refreshManaged = () => {
    managed.reload();
    products.reload();
  };

  const openCreate = () => {
    setEditingId(null);
    setProductDraft({ ...EMPTY_PRODUCT });
  };

  const openEdit = (product: ProductResponse) => {
    setEditingId(product.id);
    setProductDraft({
      categoryId: String(product.categoryId),
      name: product.name,
      slug: product.slug ?? '',
      description: product.description ?? '',
      preparationNotes: product.preparationNotes ?? '',
      active: product.active,
      featured: product.featured,
      bestSeller: product.bestSeller,
    });
  };

  const submitProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productDraft) {
      return;
    }
    const categoryId = parseNumber(productDraft.categoryId);
    if (categoryId == null) {
      toast.error('Choose a category for this product.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        categoryId,
        name: productDraft.name.trim(),
        slug: productDraft.slug.trim() || null,
        description: productDraft.description.trim() || null,
        preparationNotes: productDraft.preparationNotes.trim() || null,
        active: productDraft.active,
        featured: productDraft.featured,
        bestSeller: productDraft.bestSeller,
      };
      if (editingId == null) {
        await catalogService.createProduct(payload);
        toast.success('Product created.');
      } else {
        await catalogService.updateProduct(editingId, payload);
        toast.success('Product updated.');
      }
      setProductDraft(null);
      setEditingId(null);
      products.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggleProduct = async (product: ProductResponse) => {
    setActing(true);
    try {
      if (product.active) {
        await catalogService.deactivateProduct(product.id);
        toast.success('Product deactivated.');
      } else {
        await catalogService.activateProduct(product.id);
        toast.success('Product activated.');
      }
      products.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const submitVariant = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!variantDraft || managingId == null) {
      return;
    }
    const price = parseNumber(variantDraft.price);
    if (price == null || price < 0) {
      toast.error('Enter a valid price.');
      return;
    }
    const weightGrams = variantDraft.customWeight ? null : parseNumber(variantDraft.weightGrams);
    if (!variantDraft.customWeight && (weightGrams == null || weightGrams <= 0)) {
      toast.error('Enter a weight in grams or mark the variant as custom weight.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: variantDraft.name.trim(),
        sku: variantDraft.sku.trim(),
        price,
        compareAtPrice: parseNumber(variantDraft.compareAtPrice),
        weightGrams,
        customWeight: variantDraft.customWeight,
        active: variantDraft.active,
      };
      if (variantDraft.id == null) {
        await catalogService.addVariant(managingId, payload);
        toast.success('Variant added.');
      } else {
        await catalogService.updateVariant(variantDraft.id, payload);
        toast.success('Variant updated.');
      }
      setVariantDraft(null);
      refreshManaged();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggleVariant = async (variant: ProductVariantResponse) => {
    setActing(true);
    try {
      if (variant.active) {
        await catalogService.deactivateVariant(variant.id);
        toast.success('Variant deactivated.');
      } else {
        await catalogService.activateVariant(variant.id);
        toast.success('Variant activated.');
      }
      refreshManaged();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const uploadImage = async (file: File) => {
    if (managingId == null) {
      return;
    }
    setUploading(true);
    try {
      const media = await mediaService.upload(file, 'PRODUCT', file.name);
      const images = managed.data?.images ?? [];
      await catalogService.addProductImage(managingId, {
        mediaId: media.id,
        displayOrder: images.length,
        primaryImage: images.length === 0,
      });
      toast.success('Image added.');
      refreshManaged();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setUploading(false);
    }
  };

  const makePrimary = async (imageId: number) => {
    setActing(true);
    try {
      await catalogService.setPrimaryProductImage(imageId);
      toast.success('Primary image updated.');
      refreshManaged();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    setActing(true);
    try {
      if (pendingDelete.kind === 'product') {
        await catalogService.deleteProduct(pendingDelete.id);
        toast.success('Product deleted.');
        products.reload();
      } else if (pendingDelete.kind === 'variant') {
        await catalogService.deleteVariant(pendingDelete.id);
        toast.success('Variant deleted.');
        refreshManaged();
      } else {
        await catalogService.deleteProductImage(pendingDelete.id);
        toast.success('Image removed.');
        refreshManaged();
      }
      setPendingDelete(null);
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<ProductResponse>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      accessor: (row) => row.name,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.name}</strong>
          <small>{row.categoryName}</small>
        </span>
      ),
    },
    {
      key: 'variants',
      header: 'Variants',
      align: 'center',
      accessor: (row) => row.variants.length,
    },
    {
      key: 'price',
      header: 'From',
      align: 'right',
      sortable: true,
      accessor: (row) => (row.variants.length > 0 ? Math.min(...row.variants.map((variant) => variant.price)) : null),
      render: (row) => (row.variants.length > 0 ? formatMoney(Math.min(...row.variants.map((variant) => variant.price))) : '—'),
    },
    {
      key: 'flags',
      header: 'Flags',
      render: (row) => (
        <span className="admin-actions">
          {row.featured ? <span className="admin-badge">Featured</span> : null}
          {row.bestSeller ? <span className="admin-badge">Best seller</span> : null}
          {!row.featured && !row.bestSeller ? <span className="muted">—</span> : null}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <span className="admin-actions">
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>Edit</Button>
          <Button size="sm" variant="ghost" onClick={() => { setManagingId(row.id); setVariantDraft(null); }}>Manage</Button>
          <Button size="sm" variant="ghost" disabled={acting} onClick={() => toggleProduct(row)}>
            {row.active ? 'Deactivate' : 'Activate'}
          </Button>
          <Button size="sm" variant="danger" disabled={acting} onClick={() => setPendingDelete({ kind: 'product', id: row.id, label: row.name })}>
            Delete
          </Button>
        </span>
      ),
    },
  ];

  const categoryOptions = (categories.data?.content ?? []).map((category) => ({
    value: String(category.id),
    label: category.name,
  }));

  return (
    <>
      <PageHeader
        title="Products"
        description="Manage the catalog, variants and product imagery."
        actions={<Button onClick={openCreate}>New product</Button>}
      />
      <div className="admin-toolbar">
        <TextInput
          label="Search"
          type="search"
          placeholder="Search by product name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {products.error ? (
        <ErrorState message={products.error} onRetry={products.reload} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={products.data?.content ?? []}
            getRowId={(row) => row.id}
            loading={products.loading}
            emptyMessage="No products match your search."
            ariaLabel="Products"
          />
          <Pagination
            page={(products.data?.page ?? page) + 1}
            totalPages={products.data?.totalPages ?? 1}
            onPageChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      <Modal
        open={productDraft !== null}
        title={editingId == null ? 'New product' : 'Edit product'}
        onClose={() => { setProductDraft(null); setEditingId(null); }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setProductDraft(null); setEditingId(null); }}>Cancel</Button>
            <Button type="submit" form="product-form" loading={saving}>Save product</Button>
          </>
        )}
      >
        {productDraft ? (
          <form id="product-form" className="admin-form" onSubmit={submitProduct}>
            <SelectInput
              label="Category"
              required
              placeholder="Choose a category"
              value={productDraft.categoryId}
              options={categoryOptions}
              onChange={(event) => setProductDraft({ ...productDraft, categoryId: event.target.value })}
            />
            <TextInput
              label="Name"
              required
              value={productDraft.name}
              onChange={(event) => setProductDraft({ ...productDraft, name: event.target.value })}
            />
            <TextInput
              label="Slug"
              hint="Leave blank to generate from the name."
              value={productDraft.slug}
              onChange={(event) => setProductDraft({ ...productDraft, slug: event.target.value })}
            />
            <TextArea
              label="Description"
              value={productDraft.description}
              onChange={(event) => setProductDraft({ ...productDraft, description: event.target.value })}
            />
            <TextArea
              label="Preparation notes"
              value={productDraft.preparationNotes}
              onChange={(event) => setProductDraft({ ...productDraft, preparationNotes: event.target.value })}
            />
            <label className="admin-actions">
              <input
                type="checkbox"
                checked={productDraft.active}
                onChange={(event) => setProductDraft({ ...productDraft, active: event.target.checked })}
              />
              Active
            </label>
            <label className="admin-actions">
              <input
                type="checkbox"
                checked={productDraft.featured}
                onChange={(event) => setProductDraft({ ...productDraft, featured: event.target.checked })}
              />
              Featured
            </label>
            <label className="admin-actions">
              <input
                type="checkbox"
                checked={productDraft.bestSeller}
                onChange={(event) => setProductDraft({ ...productDraft, bestSeller: event.target.checked })}
              />
              Best seller
            </label>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={managingId !== null}
        title={managed.data ? `Manage ${managed.data.name}` : 'Manage product'}
        onClose={() => { setManagingId(null); setVariantDraft(null); }}
      >
        {managed.loading ? <LoadingState compact label="Loading product" /> : null}
        {managed.error ? <ErrorState compact message={managed.error} onRetry={managed.reload} /> : null}
        {managed.data ? (
          <div className="admin-form">
            <section className="admin-panel">
              <div className="panel-head">
                <div>
                  <h2>Variants</h2>
                  <p className="muted">Only configured variants are sold.</p>
                </div>
                <Button size="sm" onClick={() => setVariantDraft({ ...EMPTY_VARIANT })}>Add variant</Button>
              </div>
              {managed.data.variants.length === 0 ? (
                <p className="admin-empty">No variants configured yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table" aria-label="Variants">
                    <thead>
                      <tr>
                        <th scope="col">Variant</th>
                        <th scope="col">SKU</th>
                        <th scope="col">Weight</th>
                        <th scope="col">Price</th>
                        <th scope="col">Status</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {managed.data.variants.map((variant) => (
                        <tr key={variant.id}>
                          <td>{variant.name}</td>
                          <td>{variant.sku}</td>
                          <td>{variant.customWeight ? 'Custom' : `${variant.weightGrams ?? 0} g`}</td>
                          <td>{formatMoney(variant.price)}</td>
                          <td><StatusBadge status={variant.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                          <td>
                            <span className="admin-actions">
                              <Button size="sm" variant="outline" onClick={() => setVariantDraft(toVariantDraft(variant))}>Edit</Button>
                              <Button size="sm" variant="ghost" disabled={acting} onClick={() => toggleVariant(variant)}>
                                {variant.active ? 'Deactivate' : 'Activate'}
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={acting}
                                onClick={() => setPendingDelete({ kind: 'variant', id: variant.id, label: variant.name })}
                              >
                                Delete
                              </Button>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {variantDraft ? (
                <form className="admin-form" style={{ marginTop: '1rem' }} onSubmit={submitVariant}>
                  <div className="admin-grid-2">
                    <TextInput
                      label="Variant name"
                      required
                      value={variantDraft.name}
                      onChange={(event) => setVariantDraft({ ...variantDraft, name: event.target.value })}
                    />
                    <TextInput
                      label="SKU"
                      required
                      value={variantDraft.sku}
                      onChange={(event) => setVariantDraft({ ...variantDraft, sku: event.target.value })}
                    />
                    <TextInput
                      label="Price"
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={variantDraft.price}
                      onChange={(event) => setVariantDraft({ ...variantDraft, price: event.target.value })}
                    />
                    <TextInput
                      label="Compare-at price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={variantDraft.compareAtPrice}
                      onChange={(event) => setVariantDraft({ ...variantDraft, compareAtPrice: event.target.value })}
                    />
                    <TextInput
                      label="Weight (grams)"
                      type="number"
                      min="1"
                      disabled={variantDraft.customWeight}
                      required={!variantDraft.customWeight}
                      value={variantDraft.weightGrams}
                      onChange={(event) => setVariantDraft({ ...variantDraft, weightGrams: event.target.value })}
                    />
                  </div>
                  <label className="admin-actions">
                    <input
                      type="checkbox"
                      checked={variantDraft.customWeight}
                      onChange={(event) => setVariantDraft({ ...variantDraft, customWeight: event.target.checked, weightGrams: event.target.checked ? '' : variantDraft.weightGrams })}
                    />
                    Custom weight (sold by request)
                  </label>
                  <label className="admin-actions">
                    <input
                      type="checkbox"
                      checked={variantDraft.active}
                      onChange={(event) => setVariantDraft({ ...variantDraft, active: event.target.checked })}
                    />
                    Active
                  </label>
                  <div className="admin-actions">
                    <Button type="submit" loading={saving}>{variantDraft.id == null ? 'Add variant' : 'Save variant'}</Button>
                    <Button variant="ghost" onClick={() => setVariantDraft(null)}>Cancel</Button>
                  </div>
                </form>
              ) : null}
            </section>
            <section className="admin-panel">
              <div className="panel-head">
                <div>
                  <h2>Images</h2>
                  <p className="muted">Upload imagery and choose the primary photo.</p>
                </div>
              </div>
              <TextInput
                label="Upload image"
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) {
                    void uploadImage(file);
                  }
                }}
              />
              {uploading ? <LoadingState compact label="Uploading image" /> : null}
              {managed.data.images.length === 0 ? (
                <p className="admin-empty">No images yet.</p>
              ) : (
                <div className="media-grid" style={{ marginTop: '1rem' }}>
                  {managed.data.images.map((image) => (
                    <div className="media-tile" key={image.id}>
                      <img src={image.url} alt={managed.data?.name ?? 'Product image'} />
                      <p>
                        {image.primaryImage ? <StatusBadge status="ACTIVE" label="Primary" /> : null}
                        <span className="admin-actions" style={{ marginTop: '0.4rem' }}>
                          {!image.primaryImage ? (
                            <Button size="sm" variant="outline" disabled={acting} onClick={() => makePrimary(image.id)}>Set primary</Button>
                          ) : null}
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={acting}
                            onClick={() => setPendingDelete({ kind: 'image', id: image.id, label: 'this image' })}
                          >
                            Remove
                          </Button>
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        title="Confirm deletion"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Delete {pendingDelete?.label ?? 'this item'}? This cannot be undone from the dashboard.</p>
      </Modal>
    </>
  );
}
