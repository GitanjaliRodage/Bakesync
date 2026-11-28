import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import { useApi } from '@/hooks/useApi';
import { settingsService } from '@/services/settingsService';

function isUsableLink(link: string | null): link is string {
  return Boolean(link && /^(\/|https?:\/\/)/i.test(link));
}

export default function ContactPage() {
  const settings = useApi(() => settingsService.getPublicSettings(), []);

  const data = settings.data;
  const hasContact = Boolean(
    data && [data.contactPhone, data.contactEmail, data.address, data.openingHours]
      .some((value) => value && value.trim()),
  );
  const socialLinks = data
    ? [
      { label: 'Facebook', url: data.facebookUrl },
      { label: 'Instagram', url: data.instagramUrl },
      { label: 'YouTube', url: data.youtubeUrl },
    ].filter((item): item is { label: string; url: string } => isUsableLink(item.url))
    : [];

  return (
    <div className="container">
      <PageHeader
        title="Contact"
        eyebrow="Get in touch"
        description={data?.tagline ?? 'Reach out using the details published by the bakery.'}
      />

      {settings.loading ? <LoadingState label="Loading contact details" /> : null}
      {settings.error ? <ErrorState message={settings.error} onRetry={settings.reload} /> : null}

      {data && hasContact ? (
        <section className="section">
          <SectionHeading title={data.businessName} eyebrow="Published details" />
          <div className="card-grid">
            {data.contactPhone && data.contactPhone.trim() ? (
              <div className="faq-item">
                <h3>Phone</h3>
                <p><a href={`tel:${data.contactPhone}`}>{data.contactPhone}</a></p>
              </div>
            ) : null}
            {data.contactEmail && data.contactEmail.trim() ? (
              <div className="faq-item">
                <h3>Email</h3>
                <p><a href={`mailto:${data.contactEmail}`}>{data.contactEmail}</a></p>
              </div>
            ) : null}
            {data.address && data.address.trim() ? (
              <div className="faq-item">
                <h3>Address</h3>
                <p>{data.address}</p>
              </div>
            ) : null}
            {data.openingHours && data.openingHours.trim() ? (
              <div className="faq-item">
                <h3>Opening hours</h3>
                <p>{data.openingHours}</p>
              </div>
            ) : null}
            {socialLinks.length > 0 ? (
              <div className="faq-item">
                <h3>Social</h3>
                <ul>
                  {socialLinks.map((link) => (
                    <li key={link.label}>
                      <a href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {data && !hasContact ? (
        <EmptyState
          title="Contact details not available"
          description="The bakery has not configured contact details yet. Please check back later."
        />
      ) : null}
    </div>
  );
}
