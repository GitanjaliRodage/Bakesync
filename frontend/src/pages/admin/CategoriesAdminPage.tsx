import { useEffect, useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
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
import type { CategoryResponse } from '@/types';

interface CategoryDraft {
  name: string;
  slug: string;
  description: string;
  imageMediaId: string;
  displayOrder: string;
  active: boolean;
}

const EMPTY_DRAFT: CategoryDraft = {
  name: '',
  slug: '',
  description: '',
  imageMediaId: '',
  displayOrder: '',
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

export default function CategoriesAdminPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(0);
  const size = 10;

  const [draft, setDraft] = useState<CategoryDraft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CategoryResponse | null>(null);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  const categories = useApi(
    () => catalogService.listCategories({ activeOnly: false, search: debouncedSearch || undefined, page, size }),
    [debouncedSearch, page],
  );
  const media = useApi(() => mediaService.list('CATEGORY'), []);

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT });
  };

  const openEdit = (category: CategoryResponse) => {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      slug: category.slug ?? '',
      description: category.description ?? '',
      imageMediaId: category.imageMediaId == null ? '' : String(category.imageMediaId),
      displayOrder: category.displayOrder == null ? '' : String(category.displayOrder),
      active: category.active ?? true,
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) {
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        slug: draft.slug.trim() || null,
        description: draft.description.trim() || null,
        imageMediaId: parseNumber(draft.imageMediaId),
        displayOrder: parseNumber(draft.displayOrder),
        active: draft.active,
      };
      if (editingId == null) {
        await catalogService.createCategory(payload);
        toast.success('Category created.');
      } else {
        await catalogService.updateCategory(editingId, payload);
        toast.success('Category updated.');
      }
      setDraft(null);
      setEditingId(null);
      categories.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (category: CategoryResponse) => {
    setActing(true);
    try {
      if (category.active) {
        await catalogService.deactivateCategory(category.id);
        toast.success('Category deactivated.');
      } else {
        await catalogService.activateCategory(category.id);
        toast.success('Category activated.');
      }
      categories.reload();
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
      await catalogService.deleteCategory(pendingDelete.id);
      toast.success('Category deleted.');
      setPendingDelete(null);
      categories.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<CategoryResponse>[] = [
    {
      key: 'name',
      header: 'Category',
      sortable: true,
      accessor: (row) => row.name,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.name}</strong>
          <small>{row.slug ?? '—'}</small>
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      accessor: (row) => row.description,
    },
    {
      key: 'order',
      header: 'Order',
      align: 'center',
      sortable: true,
      accessor: (row) => row.displayOrder,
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
          <Button size="sm" variant="ghost" disabled={acting} onClick={() => toggle(row)}>
            {row.active ? 'Deactivate' : 'Activate'}
          </Button>
          <Button size="sm" variant="danger" disabled={acting} onClick={() => setPendingDelete(row)}>Delete</Button>
        </span>
      ),
    },
  ];

  const mediaOptions = (media.data ?? []).map((asset) => ({
    value: String(asset.id),
    label: asset.originalFilename ?? asset.storedFilename,
  }));

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organize the catalog into customer-facing collections."
        actions={<Button onClick={openCreate}>New category</Button>}
      />
      <div className="admin-toolbar">
        <TextInput
          label="Search"
          type="search"
          placeholder="Search by category name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {categories.error ? (
        <ErrorState message={categories.error} onRetry={categories.reload} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={categories.data?.content ?? []}
            getRowId={(row) => row.id}
            loading={categories.loading}
            emptyMessage="No categories match your search."
            ariaLabel="Categories"
          />
          <Pagination
            page={(categories.data?.page ?? page) + 1}
            totalPages={categories.data?.totalPages ?? 1}
            onPageChange={(next) => setPage(next - 1)}
          />
        </>
      )}

      <Modal
        open={draft !== null}
        title={editingId == null ? 'New category' : 'Edit category'}
        onClose={() => { setDraft(null); setEditingId(null); }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</Button>
            <Button type="submit" form="category-form" loading={saving}>Save category</Button>
          </>
        )}
      >
        {draft ? (
          <form id="category-form" className="admin-form" onSubmit={submit}>
            <TextInput
              label="Name"
              required
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            />
            <TextInput
              label="Slug"
              hint="Leave blank to generate from the name."
              value={draft.slug}
              onChange={(event) => setDraft({ ...draft, slug: event.target.value })}
            />
            <TextArea
              label="Description"
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />
            <SelectInput
              label="Image"
              value={draft.imageMediaId}
              options={[{ value: '', label: 'No image' }, ...mediaOptions]}
              onChange={(event) => setDraft({ ...draft, imageMediaId: event.target.value })}
            />
            <TextInput
              label="Display order"
              type="number"
              value={draft.displayOrder}
              onChange={(event) => setDraft({ ...draft, displayOrder: event.target.value })}
            />
            <label className="admin-actions">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
              />
              Active
            </label>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        title="Delete category"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Delete {pendingDelete?.name ?? 'this category'}? Products in this category may be affected.</p>
      </Modal>
    </>
  );
}
