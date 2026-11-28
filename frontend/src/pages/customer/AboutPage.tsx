import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import { useApi } from '@/hooks/useApi';
import { settingsService } from '@/services/settingsService';

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="faq-item">
      <h3>{label}</h3>
      {value && value.trim() ? (
        <p>{value}</p>
      ) : (
        <p className="muted">The bakery has not configured this detail yet.</p>
      )}
    </div>
  );
}

export default function AboutPage() {
  const settings = useApi(() => settingsService.getPublicSettings(), []);

  return (
    <div className="container">
      <PageHeader title="About us" eyebrow="Our story" description="Learn more about the bakery behind your orders." />

      {settings.loading ? <LoadingState label="Loading bakery details" /> : null}
      {settings.error ? <ErrorState message={settings.error} onRetry={settings.reload} /> : null}

      {settings.data ? (
        <>
          <section className="section">
            <div className="card-grid">
              <Detail label="About" value={settings.data.aboutText} />
              <Detail label="Tagline" value={settings.data.tagline} />
            </div>
          </section>

          <section className="section">
            <SectionHeading title="Visit and contact" eyebrow="Bakery details" />
            <div className="card-grid">
              <Detail label="Address" value={settings.data.address} />
              <Detail label="Opening hours" value={settings.data.openingHours} />
            </div>
          </section>
        </>
      ) : null}

      {!settings.loading && !settings.error && !settings.data ? (
        <EmptyState
          title="Bakery details unavailable"
          description="The bakery has not configured these details yet."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}
    </div>
  );
}
