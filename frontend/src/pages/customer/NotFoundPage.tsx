import EmptyState from '@/components/common/EmptyState';
import PageHeader from '@/components/common/PageHeader';

export default function NotFoundPage() {
  return (
    <div className="container section">
      <PageHeader title="Page not found" eyebrow="404" description="We could not find the page you were looking for." />
      <EmptyState
        title="This page does not exist"
        description="The link may be out of date, or the page may have moved."
        to="/"
        actionLabel="Back to home"
      />
    </div>
  );
}
