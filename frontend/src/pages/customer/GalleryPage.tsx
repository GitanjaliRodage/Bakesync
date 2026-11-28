import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import { useApi } from '@/hooks/useApi';
import { contentService } from '@/services/contentService';

export default function GalleryPage() {
  const gallery = useApi(() => contentService.listGallery(), []);

  return (
    <div className="container">
      <PageHeader
        title="Gallery"
        eyebrow="From the bakery"
        description="A look at the creations shared by the bakery."
      />

      {gallery.loading ? <LoadingState label="Loading gallery" /> : null}
      {gallery.error ? <ErrorState message={gallery.error} onRetry={gallery.reload} /> : null}

      {gallery.data && gallery.data.length > 0 ? (
        <section className="section">
          <SectionHeading title="Gallery" eyebrow="Images" />
          <div className="gallery-grid">
            {gallery.data.map((item) => (
              <article className="gallery-item" key={item.id}>
                {item.imageUrl ? <img src={item.imageUrl} alt={item.title ?? 'Bakery gallery image'} loading="lazy" /> : null}
                {item.title ? <h3>{item.title}</h3> : null}
                {item.description ? <p className="muted">{item.description}</p> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {gallery.data && gallery.data.length === 0 ? (
        <EmptyState
          title="No gallery images yet"
          description="The bakery has not published any gallery images."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}
    </div>
  );
}
