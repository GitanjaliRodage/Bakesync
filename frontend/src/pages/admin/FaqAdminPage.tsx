import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { contentService } from '@/services/contentService';
import type { FaqResponse } from '@/types';

interface FaqDraft {
  question: string;
  answer: string;
  displayOrder: string;
  active: boolean;
}

const EMPTY_DRAFT: FaqDraft = {
  question: '',
  answer: '',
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

export default function FaqAdminPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<FaqDraft | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<FaqResponse | null>(null);

  const faqs = useApi(() => contentService.listAdminFaqs(), []);

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT });
  };

  const openEdit = (faq: FaqResponse) => {
    setEditingId(faq.id);
    setDraft({
      question: faq.question,
      answer: faq.answer,
      displayOrder: faq.displayOrder == null ? '' : String(faq.displayOrder),
      active: faq.active,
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
        question: draft.question.trim(),
        answer: draft.answer.trim(),
        displayOrder: parseNumber(draft.displayOrder),
        active: draft.active,
      };
      if (editingId == null) {
        await contentService.createFaq(payload);
        toast.success('FAQ created.');
      } else {
        await contentService.updateFaq(editingId, payload);
        toast.success('FAQ updated.');
      }
      setDraft(null);
      setEditingId(null);
      faqs.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (faq: FaqResponse) => {
    setActing(true);
    try {
      await contentService.updateFaq(faq.id, {
        question: faq.question,
        answer: faq.answer,
        displayOrder: faq.displayOrder,
        active: !faq.active,
      });
      toast.success(faq.active ? 'FAQ hidden.' : 'FAQ published.');
      faqs.reload();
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
      await contentService.deleteFaq(pendingDelete.id);
      toast.success('FAQ deleted.');
      setPendingDelete(null);
      faqs.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<FaqResponse>[] = [
    {
      key: 'question',
      header: 'Question',
      sortable: true,
      accessor: (row) => row.question,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.question}</strong>
          <small>{row.answer}</small>
        </span>
      ),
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

  return (
    <>
      <PageHeader
        title="FAQs"
        description="Answer the questions customers ask most."
        actions={<Button onClick={openCreate}>New FAQ</Button>}
      />
      {faqs.error ? (
        <ErrorState message={faqs.error} onRetry={faqs.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={faqs.data ?? []}
          getRowId={(row) => row.id}
          loading={faqs.loading}
          emptyMessage="No FAQs yet."
          ariaLabel="FAQs"
        />
      )}

      <Modal
        open={draft !== null}
        title={editingId == null ? 'New FAQ' : 'Edit FAQ'}
        onClose={() => { setDraft(null); setEditingId(null); }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setDraft(null); setEditingId(null); }}>Cancel</Button>
            <Button type="submit" form="faq-form" loading={saving}>Save FAQ</Button>
          </>
        )}
      >
        {draft ? (
          <form id="faq-form" className="admin-form" onSubmit={submit}>
            <TextInput
              label="Question"
              required
              value={draft.question}
              onChange={(event) => setDraft({ ...draft, question: event.target.value })}
            />
            <TextArea
              label="Answer"
              required
              value={draft.answer}
              onChange={(event) => setDraft({ ...draft, answer: event.target.value })}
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
        title="Delete FAQ"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Delete {pendingDelete?.question ?? 'this FAQ'}?</p>
      </Modal>
    </>
  );
}
