import Link from "next/link";
import { MdxContent } from "@/components/blog/MdxContent";
import { PostToc } from "@/components/blog/PostToc";
import { formatPostDate, type BlogPost } from "@/lib/blog";

type PostArticleProps = {
  post: BlogPost;
};

/** Layout padrão de qualquer post. Um `.mdx` novo em `content/blog` já entra aqui. */
export function PostArticle({ post }: PostArticleProps) {
  const headline = post.headline ?? post.title;

  return (
    <article className="post-article">
      <header className="post-header max-w-2xl">
        <p className="font-[family-name:var(--font-mono)] text-[0.75rem] text-[var(--color-ink-muted)]">
          <Link
            href="/blog"
            className="transition-colors hover:text-[var(--color-accent)]"
          >
            Blog
          </Link>
          <span aria-hidden className="mx-2">
            /
          </span>
          <time dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt)}
          </time>
        </p>
        <h1
          data-post-title
          className="mt-4 font-[family-name:var(--font-display)] font-bold tracking-[-0.02em]"
        >
          {headline}
        </h1>
        <p className="mt-4 text-base text-[var(--color-ink-muted)] sm:text-lg">
          {post.description}
        </p>
      </header>

      <PostToc
        title={headline}
        headings={post.headings}
        readingMinutes={post.readingMinutes}
      />

      <div className="prose-post" data-post-body>
        <MdxContent source={post.content} />
      </div>
    </article>
  );
}
