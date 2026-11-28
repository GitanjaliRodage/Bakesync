import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { contentService } from '@/services/contentService';
import { mediaService } from '@/services/mediaService';
import type { BlogResponse } from '@/types';
import { formatDateTime } from '@/utils/format';

interface BlogDraft {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverMediaId: string;
  published: boolean;
}

const EMPTY_DRAFT: BlogDraft = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverMediaId: '',
  published: false,
};

function parseNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function BlogAdminPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<BlogDraft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BlogResponse | null>(null);

  const posts = useApi(() => contentService.listAdminBlog(), []);
  const media = useApi(() => mediaService.list('BLOG'), []);

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT });
  };

  const openEdit = (post: BlogResponse) => {
    setEditingId(post.id);
    setDraft({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt ?? '',
      content: post.content,
      coverMediaId: post.coverMediaId == null ? '' : String(post.coverMediaId),
      published: post.published,
    });
  };

  const uploadCover = async (file: File) => {
    setUploading(true);
    try {
      const asset = await mediaService.upload(file, 'BLOG', file.name);
      setDraft((current) => (current ? { ...current, coverMediaId: String(asset.id) } : current));
      media.reload();
      toast.success('Cover uploaded.');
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
        slug: draft.slug.trim() || null,
        excerpt: draft.excerpt.trim() || null,
        content: draft.content,
        coverMediaId: parseNumber(draft.coverMediaId),
        published: draft.published,
      };
      if (editingId == null) {
        await contentService.createBlog(payload);
        toast.success('Post created.');
      } else {
        await contentService.updateBlog(editingId, payload);
        toast.success('Post updated.');
      }
      setDraft(null);
      setEditingId(null);
      posts.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (post: BlogResponse) => {
    setActing(true);
    try {
      await contentService.updateBlog(post.id, {
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content,
        coverMediaId: post.coverMediaId,
        published: !post.published,
      });
      toast.success(post.published ? 'Post unpublished.' : 'Post published.');
      posts.reload();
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
      await contentService.deleteBlog(pendingDelete.id);
      toast.success('Post deleted.');
      setPendingDelete(null);
      posts.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<BlogResponse>[] = [
    {
      key: 'title',
      header: 'Post',
      sortable: true,
      accessor: (row) => row.title,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.title}</strong>
          <small>{row.slug}</small>
        </span>
      ),
    },
    {
      key: 'cover',
      header: 'Cover',
      render: (row) => (row.coverImageUrl ? (
        <img src={row.coverImageUrl} alt={row.title} style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
      ) : <span className="muted">—</span>),
    },
    {
      key: 'publishedAt',
      header: 'Published',
      sortable: true,
      accessor: (row) => row.publishedAt,
      render: (row) => formatDateTime(row.publishedAt) || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.published ? 'ACTIVE' : 'INACTIVE'} label={row.published ? 'Published' : 'Draft'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <span className="admin-actions">
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>Edit</Button>
          <Button size="sm" variant="ghost" disabled={acting} onClick={() => togglePublished(row)}>
            {row.published ? 'Unpublish' : 'Publish'}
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
        title="Blog"
        description="Write and publish stories from the bakery."
        actions={<Button onClick={openCreate}>New post</Button>}
      />
      {posts.error ? (
        <ErrorState message={posts.error} onRetry={posts.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={posts.data ?? []}
          getRowId={(row) => row.id}
          loading={posts.loading}
          emptyMessage="No blog posts yet."
          ariaLabel="Blog posts"
        />
      )}

      <Modal
        open={draft !== null}
        title={editingId == null ? 'New post' : 'Edit post'}
        onClose={() => { setDraft(null); setEditingId(null); }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</Button>
            <Button type="submit" form="blog-form" loading={saving}>Save post</Button>
          </>
        )}
      >
        {draft ? (
          <form id="blog-form" className="admin-form" onSubmit={submit}>
            <TextInput
              label="Title"
              required
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
            <TextInput
              label="Slug"
              hint="Leave blank to generate from the title."
              value={draft.slug}
              onChange={(event) => setDraft({ ...draft, slug: event.target.value })}
            />
            <TextArea
              label="Excerpt"
              value={draft.excerpt}
              onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })}
            />
            <TextArea
              label="Content"
              required
              rows={10}
              value={draft.content}
              onChange={(event) => setDraft({ ...draft, content: event.target.value })}
            />
            <SelectInput
              label="Cover image"
              value={draft.coverMediaId}
              options={[{ value: '', label: 'No cover' }, ...mediaOptions]}
              onChange={(event) => setDraft({ ...draft, coverMediaId: event.target.value })}
            />
            <TextInput
              label="Upload cover"
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) {
                  void uploadCover(file);
                }
              }}
            />
            {uploading ? <LoadingState compact label="Uploading cover" /> : null}
            <label className="admin-actions">
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(event) => setDraft({ ...draft, published: event.target.checked })}
              />
              Published
            </label>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        title="Delete post"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Delete {pendingDelete?.title ?? 'this post'}? This cannot be undone.</p>
      </Modal>
    </>
  );
}
