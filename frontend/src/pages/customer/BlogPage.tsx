import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import { useApi } from '@/hooks/useApi';
import { contentService } from '@/services/contentService';
import type { BlogResponse } from '@/types';
import { formatDate } from '@/utils/format';

export default function BlogPage() {
  const blog = useApi<BlogResponse[]>(async () => {
    const posts = await contentService.listBlog();
    return posts.filter((post) => post.published);
  }, []);

  return (
    <div className="container">
      <PageHeader
        title="Blog"
        eyebrow="Bakery journal"
        description="Stories, ideas and updates from the bakery."
      />

      {blog.loading ? <LoadingState label="Loading posts" /> : null}
      {blog.error ? <ErrorState message={blog.error} onRetry={blog.reload} /> : null}

      {blog.data && blog.data.length === 0 ? (
        <EmptyState
          title="No posts yet"
          description="The bakery has not published any posts yet."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}

      {blog.data && blog.data.length > 0 ? (
        <div className="blog-grid">
          {blog.data.map((post) => (
            <article className="post-card" key={post.id}>
              {post.coverImageUrl ? (
                <img className="gallery-image" src={post.coverImageUrl} alt={post.title} loading="lazy" />
              ) : null}
              <h2>{post.title}</h2>
              {post.publishedAt ? <p className="muted">{formatDate(post.publishedAt)}</p> : null}
              {post.excerpt ? <p className="lead">{post.excerpt}</p> : null}
              {post.content ? <p>{post.content}</p> : null}
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
