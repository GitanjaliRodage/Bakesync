import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import FormField from '@/components/forms/FormField';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import SelectInput from '@/components/forms/SelectInput';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { catalogService } from '@/services/catalogService';
import { contentService } from '@/services/contentService';
import type { ProductResponse, ReviewResponse } from '@/types';
import { formatDate } from '@/utils/format';

interface ReviewsData {
  reviews: ReviewResponse[];
  products: ProductResponse[];
}

export default function ReviewsPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();
  const [productId, setProductId] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  const reviews = useApi<ReviewsData>(async () => {
    const [approvedReviews, products] = await Promise.all([
      contentService.listPublicReviews(null, true),
      catalogService.listProducts({ activeOnly: true, size: 100 }),
    ]);
    return { reviews: approvedReviews, products: products.content };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!title.trim() || !comment.trim()) {
      toast.error('Please add a title and a comment.');
      return;
    }
    setSubmitting(true);
    try {
      await contentService.createReview({
        productId: productId ? Number(productId) : null,
        title: title.trim(),
        comment: comment.trim(),
        rating,
      });
      toast.success('Thank you. Your review has been submitted for approval.');
      setProductId('');
      setTitle('');
      setComment('');
      setRating(5);
      reviews.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <PageHeader
        title="Customer reviews"
        eyebrow="Community"
        description="Read what customers have said about the bakery."
      />

      {isAuthenticated && !isAdmin ? (
        <form className="form-card" onSubmit={handleSubmit}>
          <h2>Share your experience</h2>
          <FormField label="Product" hint="Optional. Choose a product if your review is about a specific item.">
            <SelectInput
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              options={[
                { value: '', label: 'General review' },
                ...(reviews.data?.products ?? []).map((product) => ({
                  value: String(product.id),
                  label: product.name,
                })),
              ]}
            />
          </FormField>
          <FormField label="Title" required>
            <TextInput value={title} onChange={(event) => setTitle(event.target.value)} />
          </FormField>
          <FormField label="Rating" required>
            <SelectInput
              value={String(rating)}
              onChange={(event) => setRating(Number(event.target.value))}
              options={[1, 2, 3, 4, 5].map((value) => ({ value, label: `${value} star${value === 1 ? '' : 's'}` }))}
            />
          </FormField>
          <FormField label="Comment" required>
            <TextArea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} />
          </FormField>
          <div className="form-actions">
            <Button type="submit" variant="gold" loading={submitting}>Submit review</Button>
          </div>
        </form>
      ) : null}

      {!isAuthenticated ? (
        <EmptyState
          compact
          title="Want to leave a review?"
          description="Sign in as a customer to share your experience."
          to="/login"
          actionLabel="Sign in"
        />
      ) : null}

      {isAdmin ? <p className="muted">Only customers can submit reviews.</p> : null}

      <section className="section">
        <SectionHeading title="Reviews" eyebrow="Approved reviews" />
        {reviews.loading ? <LoadingState label="Loading reviews" /> : null}
        {reviews.error ? <ErrorState message={reviews.error} onRetry={reviews.reload} /> : null}
        {reviews.data && reviews.data.reviews.length === 0 ? (
          <EmptyState compact title="No reviews yet" description="No approved reviews have been published yet." />
        ) : null}
        {reviews.data && reviews.data.reviews.length > 0 ? (
          <div className="review-grid">
            {reviews.data.reviews.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="order-card-head">
                  <h3>{review.title}</h3>
                  <span className="badge status-chip status-warning">{'★'.repeat(review.rating ?? 0)}</span>
                </div>
                {review.comment ? <blockquote className="blockquote">{review.comment}</blockquote> : null}
                <p className="muted">
                  {review.customerName ?? 'Customer'}
                  {review.productName ? ` · ${review.productName}` : ''}
                  {review.createdAt ? ` · ${formatDate(review.createdAt)}` : ''}
                </p>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
