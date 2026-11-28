import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import SectionHeading from '@/components/common/SectionHeading';
import CategoryCard from '@/components/products/CategoryCard';
import CollectionSection from '@/components/products/CollectionSection';
import { useApi } from '@/hooks/useApi';
import { catalogService } from '@/services/catalogService';
import { contentService } from '@/services/contentService';
import { settingsService } from '@/services/settingsService';
import type { BannerResponse, BusinessSettingsResponse, CategoryResponse, ProductResponse } from '@/types';

interface HomeData {
  settings: BusinessSettingsResponse | null;
  banners: BannerResponse[];
  products: ProductResponse[];
  categories: CategoryResponse[];
  productCount: number;
  categoryCount: number;
}

function isUsableLink(link: string): boolean {
  return /^(\/|https?:\/\/)/i.test(link);
}

export default function HomePage() {
  const home = useApi<HomeData>(async () => {
    const [settings, banners, featured, categories] = await Promise.all([
      settingsService.getPublicSettings(),
      contentService.listBanners(),
      catalogService.listFeaturedProducts({ size: 8 }),
      catalogService.listCategories({ activeOnly: true, size: 8 }),
    ]);
    return {
      settings,
      banners,
      products: featured.content,
      categories: categories.content,
      productCount: featured.totalElements,
      categoryCount: categories.totalElements,
    };
  }, []);

  if (home.loading) {
    return <LoadingState fullPage label="Preparing your bakery homepage" />;
  }

  if (home.error) {
    return (
      <div className="container">
        <ErrorState message={home.error} onRetry={home.reload} />
      </div>
    );
  }

  if (!home.data) {
    return (
      <div className="container">
        <EmptyState title="Nothing to show yet" description="The bakery has not published any content." />
      </div>
    );
  }

  const { settings, banners, products, categories, productCount, categoryCount } = home.data;
  const tagline = settings?.tagline?.trim();
  const heroTitle = tagline || 'Freshly baked, made for every occasion';
  const heroLead = settings?.businessName
    ? `Explore the collection from ${settings.businessName} and choose something lovely for your table.`
    : 'Browse the collection and choose something lovely for your table.';

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Welcome to the bakery</p>
            <h1>{heroTitle}</h1>
            <p className="lead">{heroLead}</p>
            <div className="hero-actions">
              <Link className="btn btn-gold btn-lg" to="/products">Order Now</Link>
              <Link className="btn btn-outline btn-lg" to="/birthday-cakes">Explore Cakes</Link>
              <Link className="btn btn-ghost btn-lg" to="/custom-cakes">Book a Custom Cake</Link>
            </div>
            <div className="hero-stats">
              <div>
                <strong>{productCount}</strong>
                <span>Featured treats</span>
              </div>
              <div>
                <strong>{categoryCount}</strong>
                <span>Categories</span>
              </div>
            </div>
          </div>
            <div className="hero-visual">
              {banners[0]?.imageUrl ? (
                <img className="hero-image" src={banners[0].imageUrl} alt={banners[0].title} />
              ) : null}
            </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            title="Bakery highlights"
            eyebrow="What's new"
            description="Announcements and features shared by the bakery."
          />
          {banners.length > 0 ? (
            <div className="gallery-grid">
              {banners.map((banner) => (
                <article className="gallery-item" key={banner.id}>
                  {banner.imageUrl ? <img src={banner.imageUrl} alt={banner.title} loading="lazy" /> : null}
                  <h3>{banner.title}</h3>
                  {banner.subtitle ? <p className="muted">{banner.subtitle}</p> : null}
                  {banner.ctaLabel && banner.ctaLink && isUsableLink(banner.ctaLink) ? (
                    <a className="text-link" href={banner.ctaLink}>{banner.ctaLabel} &rarr;</a>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              compact
              title="No highlights yet"
              description="The bakery has not published any highlights."
            />
          )}
        </div>
      </section>

      <CollectionSection
        title="Featured products"
        eyebrow="Customer favourites"
        products={products}
        viewAllHref="/products"
        viewAllLabel="All products"
      />

      <section className="section">
        <div className="container">
          <SectionHeading
            title="Shop by category"
            eyebrow="Collections"
            action={<Link className="text-link" to="/categories">All categories &rarr;</Link>}
          />
          {categories.length > 0 ? (
            <div className="category-grid">
              {categories.map((category) => <CategoryCard category={category} key={category.id} />)}
            </div>
          ) : (
            <EmptyState
              title="No categories yet"
              description="The bakery has not published any product categories."
              to="/products"
              actionLabel="Browse products"
            />
          )}
        </div>
      </section>
    </>
  );
}
