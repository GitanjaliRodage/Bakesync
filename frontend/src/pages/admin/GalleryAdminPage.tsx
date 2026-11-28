import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import SelectInput from '@/components/forms/SelectInput';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { contentService } from '@/services/contentService';
import { mediaService } from '@/services/mediaService';
import type { GalleryResponse } from '@/types';

interface GalleryDraft {
  mediaId: string;
  title: string;
  description: string;
  displayOrder: string;
  active: boolean;
}

const EMPTY_DRAFT: GalleryDraft = {
  mediaId: '',
  title: '',
  description: '',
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

export default function GalleryAdminPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<GalleryDraft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<GalleryResponse | null>(null);

  const gallery = useApi(() => contentService.listAdminGallery(), []);
  const media = useApi(() => mediaService.list('GALLERY'), []);

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT });
  };

  const openEdit = (item: GalleryResponse) => {
    setEditingId(item.id);
    setDraft({
      mediaId: item.mediaId == null ? '' : String(item.mediaId),
      title: item.title ?? '',
      description: item.description ?? '',
      displayOrder: item.displayOrder == null ? '' : String(item.displayOrder),
      active: item.active,
    });
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const asset = await mediaService.upload(file, 'GALLERY', file.name);
      setDraft((current) => (current ? { ...current, mediaId: String(asset.id) } : current));
      media.reload();
      toast.success('Image uploaded.');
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
    const mediaId = parseNumber(draft.mediaId);
    if (mediaId == null) {
      toast.error('Choose or upload an image first.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        mediaId,
        title: draft.title.trim() || null,
        description: draft.description.trim() || null,
        displayOrder: parseNumber(draft.displayOrder),
        active: draft.active,
      };
      if (editingId == null) {
        await contentService.createGallery(payload);
        toast.success('Gallery image added.');
      } else {
        await contentService.updateGallery(editingId, payload);
        toast.success('Gallery image updated.');
      }
      setDraft(null);
      setEditingId(null);
      gallery.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item: GalleryResponse) => {
    if (item.mediaId == null) {
      return;
    }
    setActing(true);
    try {
      await contentService.updateGallery(item.id, {
        mediaId: item.mediaId,
        title: item.title,
        description: item.description,
        displayOrder: item.displayOrder,
        active: !item.active,
      });
      toast.success(item.active ? 'Image hidden.' : 'Image published.');
      gallery.reload();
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
      await contentService.deleteGallery(pendingDelete.id);
      toast.success('Gallery image deleted.');
      setPendingDelete(null);
      gallery.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const mediaOptions = (media.data ?? []).map((asset) => ({
    value: String(asset.id),
    label: asset.originalFilename ?? asset.storedFilename,
  }));

  return (
    <>
      <PageHeader
        title="Gallery"
        description="Curate the storefront gallery."
        actions={<Button onClick={openCreate}>Add image</Button>}
      />
      {gallery.loading ? <LoadingState label="Loading gallery" /> : null}
      {gallery.error ? <ErrorState message={gallery.error} onRetry={gallery.reload} /> : null}
      {!gallery.loading && !gallery.error ? (
        (gallery.data ?? []).length === 0 ? (
          <EmptyState title="Gallery is empty" description="Upload imagery to showcase your bakes." actionLabel="Add image" onAction={openCreate} />
        ) : (
          <div className="media-grid">
            {(gallery.data ?? []).map((item) => (
              <div className="media-tile" key={item.id}>
                {item.imageUrl ? <img src={item.imageUrl} alt={item.title ?? 'Gallery image'} /> : null}
                <p>
                  <strong>{item.title ?? 'Untitled'}</strong>
                  <br />
                  <StatusBadge status={item.active ? 'ACTIVE' : 'INACTIVE'} />
                  {item.displayOrder != null ? <span className="admin-badge">Order {item.displayOrder}</span> : null}
                  <span className="admin-actions" style={{ marginTop: '0.4rem' }}>
                    <Button size="sm" variant="outline" onClick={() => openEdit(item)}>Edit</Button>
                    <Button size="sm" variant="ghost" disabled={acting || item.mediaId == null} onClick={() => toggle(item)}>
                      {item.active ? 'Hide' : 'Publish'}
                    </Button>
                    <Button size="sm" variant="danger" disabled={acting} onClick={() => setPendingDelete(item)}>Delete</Button>
                  </span>
                </p>
              </div>
            ))}
          </div>
        )
      ) : null}

      <Modal
        open={draft !== null}
        title={editingId == null ? 'Add gallery image' : 'Edit gallery image'}
        onClose={() => { setDraft(null); setEditingId(null); }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</Button>
            <Button type="submit" form="gallery-form" loading={saving}>Save image</Button>
          </>
        )}
      >
        {draft ? (
          <form id="gallery-form" className="admin-form" onSubmit={submit}>
            <SelectInput
              label="Image"
              required
              placeholder="Choose an image"
              value={draft.mediaId}
              options={mediaOptions}
              onChange={(event) => setDraft({ ...draft, mediaId: event.target.value })}
            />
            <TextInput
              label="Upload new image"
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
              label="Title"
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
            <TextArea
              label="Description"
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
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
              Visible on storefront
            </label>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        title="Delete gallery image"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Remove {pendingDelete?.title ?? 'this image'} from the gallery?</p>
      </Modal>
    </>
  );
}
