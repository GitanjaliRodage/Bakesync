import { api } from '@/services/api';
import type {
  BannerRequest,
  BannerResponse,
  BlogRequest,
  BlogResponse,
  FaqRequest,
  FaqResponse,
  GalleryRequest,
  GalleryResponse,
  ReviewRequest,
  ReviewResponse,
} from '@/types';

export const contentService = {
  async createReview(review: ReviewRequest): Promise<ReviewResponse> {
    const { data } = await api.post<ReviewResponse>('/reviews', review);
    return data;
  },

  async listPublicReviews(productId?: number | null, approvedOnly?: boolean): Promise<ReviewResponse[]> {
    const { data } = await api.get<ReviewResponse[]>('/reviews', {
      params: { productId, approvedOnly },
    });
    return data;
  },

  async listAdminReviews(): Promise<ReviewResponse[]> {
    const { data } = await api.get<ReviewResponse[]>('/admin/reviews');
    return data;
  },

  async approveReview(id: number): Promise<ReviewResponse> {
    const { data } = await api.patch<ReviewResponse>(`/admin/reviews/${id}/approve`);
    return data;
  },

  async deleteReview(id: number): Promise<void> {
    await api.delete(`/admin/reviews/${id}`);
  },

  async listGallery(): Promise<GalleryResponse[]> {
    const { data } = await api.get<GalleryResponse[]>('/gallery');
    return data;
  },

  async listAdminGallery(): Promise<GalleryResponse[]> {
    const { data } = await api.get<GalleryResponse[]>('/admin/gallery');
    return data;
  },

  async createGallery(gallery: GalleryRequest): Promise<GalleryResponse> {
    const { data } = await api.post<GalleryResponse>('/admin/gallery', gallery);
    return data;
  },

  async updateGallery(id: number, gallery: GalleryRequest): Promise<GalleryResponse> {
    const { data } = await api.put<GalleryResponse>(`/admin/gallery/${id}`, gallery);
    return data;
  },

  async deleteGallery(id: number): Promise<void> {
    await api.delete(`/admin/gallery/${id}`);
  },

  async listBlog(): Promise<BlogResponse[]> {
    const { data } = await api.get<BlogResponse[]>('/blog');
    return data;
  },

  async getBlog(id: number): Promise<BlogResponse> {
    const { data } = await api.get<BlogResponse>(`/blog/${id}`);
    return data;
  },

  async getBlogBySlug(slug: string): Promise<BlogResponse> {
    const { data } = await api.get<BlogResponse>(`/blog/slug/${encodeURIComponent(slug)}`);
    return data;
  },

  async listAdminBlog(): Promise<BlogResponse[]> {
    const { data } = await api.get<BlogResponse[]>('/admin/blog');
    return data;
  },

  async createBlog(blog: BlogRequest): Promise<BlogResponse> {
    const { data } = await api.post<BlogResponse>('/admin/blog', blog);
    return data;
  },

  async updateBlog(id: number, blog: BlogRequest): Promise<BlogResponse> {
    const { data } = await api.put<BlogResponse>(`/admin/blog/${id}`, blog);
    return data;
  },

  async deleteBlog(id: number): Promise<void> {
    await api.delete(`/admin/blog/${id}`);
  },

  async listFaqs(): Promise<FaqResponse[]> {
    const { data } = await api.get<FaqResponse[]>('/faqs');
    return data;
  },

  async listAdminFaqs(): Promise<FaqResponse[]> {
    const { data } = await api.get<FaqResponse[]>('/admin/faqs');
    return data;
  },

  async createFaq(faq: FaqRequest): Promise<FaqResponse> {
    const { data } = await api.post<FaqResponse>('/admin/faqs', faq);
    return data;
  },

  async updateFaq(id: number, faq: FaqRequest): Promise<FaqResponse> {
    const { data } = await api.put<FaqResponse>(`/admin/faqs/${id}`, faq);
    return data;
  },

  async deleteFaq(id: number): Promise<void> {
    await api.delete(`/admin/faqs/${id}`);
  },

  async listBanners(): Promise<BannerResponse[]> {
    const { data } = await api.get<BannerResponse[]>('/banners');
    return data;
  },

  async listAdminBanners(): Promise<BannerResponse[]> {
    const { data } = await api.get<BannerResponse[]>('/admin/banners');
    return data;
  },

  async createBanner(banner: BannerRequest): Promise<BannerResponse> {
    const { data } = await api.post<BannerResponse>('/admin/banners', banner);
    return data;
  },

  async updateBanner(id: number, banner: BannerRequest): Promise<BannerResponse> {
    const { data } = await api.put<BannerResponse>(`/admin/banners/${id}`, banner);
    return data;
  },

  async deleteBanner(id: number): Promise<void> {
    await api.delete(`/admin/banners/${id}`);
  },
};

export default contentService;
