import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { contentService } from '@/services/contentService';
import { mediaService } from '@/services/mediaService';
import type { BannerResponse } from '@/types';

interface BannerDraft {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  mediaId: string;
  displayOrder: string;
  active: boolean;
}

const EMPTY_DRAFT: BannerDraft = {
  title: '',
  subtitle: '',
  ctaLabel: '',
  ctaLink: '',
  mediaId: '',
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

export default function BannersAdminPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<BannerDraft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BannerResponse | null>(null);

  const banners = useApi(() => contentService.listAdminBanners(), []);
  const media = useApi(() => mediaService.list('BANNER'), []);

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT });
  };

  const openEdit = (banner: BannerResponse) => {
    setEditingId(banner.id);
    setDraft({
      title: banner.title,
      subtitle: banner.subtitle ?? '',
      ctaLabel: banner.ctaLabel ?? '',
      ctaLink: banner.ctaLink ?? '',
      mediaId: banner.mediaId == null ? '' : String(banner.mediaId),
      displayOrder: banner.displayOrder == null ? '' : String(banner.displayOrder),
      active: banner.active,
    });
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const asset = await mediaService.upload(file, 'BANNER', file.name);
      setDraft((current) => (current ? { ...current, mediaId: String(asset.id) } : current));
      media.reload();
      toast.success('Banner image uploaded.');
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) {
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: draft.title.trim(),
        subtitle: draft.subtitle.trim() || null,
        ctaLabel: draft.ctaLabel.trim() || null,
        ctaLink: draft.ctaLink.trim() || null,
        mediaId: parseNumber(draft.mediaId),
        displayOrder: parseNumber(draft.displayOrder),
        active: draft.active,
      };
      if (editingId == null) {
        await contentService.createBanner(payload);
        toast.success('Banner created.');
      } else {
        await contentService.updateBanner(editingId, payload);
        toast.success('Banner updated.');
      }
      setDraft(null);
      setEditingId(null);
      banners.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (banner: BannerResponse) => {
    setActing(true);
    try {
      await contentService.updateBanner(banner.id, {
        title: banner.title,
        subtitle: banner.subtitle,
        ctaLabel: banner.ctaLabel,
        ctaLink: banner.ctaLink,
        mediaId: banner.mediaId,
        displayOrder: banner.displayOrder,
        active: !banner.active,
      });
      toast.success(banner.active ? 'Banner hidden.' : 'Banner published.');
      banners.reload();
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
      await contentService.deleteBanner(pendingDelete.id);
      toast.success('Banner deleted.');
      setPendingDelete(null);
      banners.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<BannerResponse>[] = [
    {
      key: 'title',
      header: 'Banner',
      sortable: true,
      accessor: (row) => row.title,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.title}</strong>
          <small>{row.subtitle ?? '—'}</small>
        </span>
      ),
    },
    {
      key: 'image',
      header: 'Image',
      render: (row) => (row.imageUrl ? (
        <img src={row.imageUrl} alt={row.title} style={{ width: 96, height: 48, objectFit: 'cover', borderRadius: 8 }} />
      ) : <span className="muted">—</span>),
    },
    {
      key: 'cta',
      header: 'Call to action',
      render: (row) => (row.ctaLabel ? `${row.ctaLabel}${row.ctaLink ? ` → ${row.ctaLink}` : ''}` : '—'),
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
            {row.active ? 'Hide' : 'Publish'}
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
        title="Banners"
        description="Control the hero promotions on the storefront."
        actions={<Button onClick={openCreate}>New banner</Button>}
      />
      {banners.error ? (
        <ErrorState message={banners.error} onRetry={banners.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={banners.data ?? []}
          getRowId={(row) => row.id}
          loading={banners.loading}
          emptyMessage="No banners yet."
          ariaLabel="Banners"
        />
      )}

      <Modal
        open={draft !== null}
        title={editingId == null ? 'New banner' : 'Edit banner'}
        onClose={() => { setDraft(null); setEditingId(null); }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</Button>
            <Button type="submit" form="banner-form" loading={saving}>Save banner</Button>
          </>
        )}
      >
        {draft ? (
          <form id="banner-form" className="admin-form" onSubmit={submit}>
            <TextInput
              label="Title"
              required
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
            <TextInput
              label="Subtitle"
              value={draft.subtitle}
              onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })}
            />
            <div className="admin-grid-2">
              <TextInput
                label="CTA label"
                value={draft.ctaLabel}
                onChange={(event) => setDraft({ ...draft, ctaLabel: event.target.value })}
              />
              <TextInput
                label="CTA link"
                value={draft.ctaLink}
                onChange={(event) => setDraft({ ...draft, ctaLink: event.target.value })}
              />
            </div>
            <SelectInput
              label="Image"
              value={draft.mediaId}
              options={[{ value: '', label: 'No image' }, ...mediaOptions]}
              onChange={(event) => setDraft({ ...draft, mediaId: event.target.value })}
            />
            <TextInput
              label="Upload image"
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) {
                  void upload(file);
                }
              }}
            />
            {uploading ? <LoadingState compact label="Uploading" /> : null}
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
              Visible on storefront
            </label>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        title="Delete banner"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Delete {pendingDelete?.title ?? 'this banner'}?</p>
      </Modal>
    </>
  );
}
