import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import { useApi } from '@/hooks/useApi';
import { contentService } from '@/services/contentService';

export default function FaqPage() {
  const faqs = useApi(() => contentService.listFaqs(), []);

  return (
    <div className="container">
      <PageHeader
        title="Frequently asked questions"
        eyebrow="Help"
        description="Answers to the questions we hear most often."
      />

      {faqs.loading ? <LoadingState label="Loading questions" /> : null}
      {faqs.error ? <ErrorState message={faqs.error} onRetry={faqs.reload} /> : null}

      {faqs.data && faqs.data.length === 0 ? (
        <EmptyState
          title="No questions yet"
          description="The bakery has not published any frequently asked questions."
          to="/contact"
          actionLabel="Contact details"
        />
      ) : null}

      {faqs.data && faqs.data.length > 0 ? (
        <div className="faq-list">
          {faqs.data.map((faq) => (
            <div className="faq-item" key={faq.id}>
              <h3>{faq.question}</h3>
              <p>{faq.answer}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
