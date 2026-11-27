import type { Metadata } from 'next';
import Link from 'next/link';
import { getCategoryTree } from '@/lib/data-sources/store';
import { Card, Badge } from '@/components/ui/primitives';

export const metadata: Metadata = {
  title: 'Categories',
  description: 'Browse places by category — nature, history & culture, activities, and source-typed subcategories.',
};

export default async function CategoriesPage() {
  let categories: ReturnType<typeof getCategoryTree> = [];
  let error: string | null = null;
  try {
    categories = getCategoryTree();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Could not load categories.';
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold">Categories</h1>
      <p className="mt-1 text-sm text-fg-muted">
        Root categories come from the data source&apos;s official classification; subcategories are
        the source&apos;s own type labels, never invented by this website.
      </p>

      {error && (
        <Card className="mt-6 border-warning/40 bg-warning-soft p-4 text-sm text-warning">{error}</Card>
      )}

      <div className="mt-8 space-y-8">
        {categories.map((category) => (
          <section key={category.slug}>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/explore?category=${category.slug}`}
                className="text-lg font-semibold hover:text-accent"
              >
                {category.nameTh}
              </Link>
              <span className="text-sm text-fg-muted">{category.nameEn}</span>
              <Badge variant="accent">{category.placeCount.toLocaleString('en-US')} places</Badge>
            </div>
            {category.children.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {category.children.map((child) => (
                  <Link
                    key={child.slug}
                    href={`/explore?category=${child.slug}`}
                    className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-fg-muted transition-colors hover:border-accent/50 hover:text-accent"
                  >
                    {child.nameTh}
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
