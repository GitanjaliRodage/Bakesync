import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import SelectInput from '@/components/forms/SelectInput';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { mediaService } from '@/services/mediaService';
import type { MediaKind, MediaResponse } from '@/types';
import { humanizeEnum } from '@/utils/format';

const MEDIA_KINDS: MediaKind[] = [
  'PRODUCT',
  'CATEGORY',
  'GALLERY',
  'BANNER',
  'BLOG',
  'CUSTOM_CAKE_REFERENCE',
  'PROFILE',
  'GENERAL',
];

function formatBytes(value: number | null): string {
  if (value == null) {
    return '—';
  }
  if (value < 1024) {
    return `${value} B`;
  }
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaManagerPage() {
  const toast = useToast();
  const [kindFilter, setKindFilter] = useState('');
  const [uploadKind, setUploadKind] = useState<MediaKind>('GENERAL');
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MediaResponse | null>(null);

  const media = useApi(
    () => mediaService.list(kindFilter === '' ? null : (kindFilter as MediaKind)),
    [kindFilter],
  );

  const submitUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!uploadFile) {
      toast.error('Choose a file to upload.');
      return;
    }
    setUploading(true);
    try {
      await mediaService.upload(uploadFile, uploadKind, uploadAlt.trim() || null);
      toast.success('Media uploaded.');
      setUploadFile(null);
      setUploadAlt('');
      media.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setUploading(false);
    }
  };

  const replace = async (asset: MediaResponse, file: File) => {
    setActing(true);
    try {
      await mediaService.replace(asset.id, file, asset.kind, asset.altText);
      toast.success('Media replaced.');
      media.reload();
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
      await mediaService.delete(pendingDelete.id);
      toast.success('Media deleted.');
      setPendingDelete(null);
      media.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const kindOptions = [
    { value: '', label: 'All kinds' },
    ...MEDIA_KINDS.map((kind) => ({ value: kind, label: humanizeEnum(kind) })),
  ];

  return (
    <>
      <PageHeader title="Media manager" description="Upload, replace and organize imagery used across the store." />
      <section className="admin-panel" style={{ marginBottom: '1rem' }}>
        <h2>Upload media</h2>
        <form className="admin-form" onSubmit={submitUpload}>
          <div className="admin-grid-3">
            <TextInput
              label="File"
              type="file"
              accept="image/*"
              required
              onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)}
            />
            <SelectInput
              label="Kind"
              value={uploadKind}
              options={MEDIA_KINDS.map((kind) => ({ value: kind, label: humanizeEnum(kind) }))}
              onChange={(event) => setUploadKind(event.target.value as MediaKind)}
            />
            <TextInput
              label="Alt text"
              value={uploadAlt}
              onChange={(event) => setUploadAlt(event.target.value)}
            />
          </div>
          <div className="admin-actions">
            <Button type="submit" loading={uploading} disabled={!uploadFile}>Upload</Button>
          </div>
        </form>
      </section>
      <div className="admin-toolbar">
        <SelectInput
          label="Filter by kind"
          value={kindFilter}
          options={kindOptions}
          onChange={(event) => setKindFilter(event.target.value)}
        />
      </div>
      {media.loading ? <LoadingState label="Loading media" /> : null}
      {media.error ? <ErrorState message={media.error} onRetry={media.reload} /> : null}
      {!media.loading && !media.error ? (
        (media.data ?? []).length === 0 ? (
          <EmptyState title="No media found" description="Upload imagery or change the kind filter." />
        ) : (
          <div className="media-grid">
            {(media.data ?? []).map((asset) => (
              <div className="media-tile" key={asset.id}>
                <img src={asset.publicUrl ?? mediaService.fileUrl(asset.id)} alt={asset.altText ?? asset.originalFilename ?? 'Media asset'} />
                <p>
                  <strong>{asset.originalFilename ?? asset.storedFilename}</strong>
                  <br />
                  <span className="admin-badge">{humanizeEnum(asset.kind)}</span>
                  <span className="muted"> {formatBytes(asset.sizeBytes)}</span>
                  <span className="admin-actions" style={{ marginTop: '0.4rem' }}>
                    <label className="btn btn-outline btn-sm">
                      Replace
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={acting}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = '';
                          if (file) {
                            void replace(asset, file);
                          }
                        }}
                      />
                    </label>
                    <Button size="sm" variant="danger" disabled={acting} onClick={() => setPendingDelete(asset)}>Delete</Button>
                  </span>
                </p>
              </div>
            ))}
          </div>
        )
      ) : null}

      <Modal
        open={pendingDelete !== null}
        title="Delete media"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>
          Delete {pendingDelete?.originalFilename ?? 'this file'}? Anything still referencing it may lose its image.
        </p>
      </Modal>
    </>
  );
}
