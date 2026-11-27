'use client';

/**
 * Explore filter bar: search box + category/region/province selects + sort.
 * Filter state lives in the URL so results are shareable and the server
 * component can re-render with fresh data.
 */

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ProvinceRecord, RegionRecord } from '@/lib/data-sources/types';
import type { CategoryWithChildren } from '@/lib/data-sources/store';

export interface FilterOptions {
  categories: CategoryWithChildren[];
  regions: RegionRecord[];
  provinces: ProvinceRecord[];
}

export function ExploreFilters({ options }: { options: FilterOptions }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get('search') ?? '');
  const [isPending, startTransition] = React.useTransition();

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page'); // filters reset pagination
    startTransition(() => {
      router.push(`/explore?${params.toString()}`);
    });
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    setParam('search', search.trim() || null);
  }

  const activeCategory = searchParams.get('category');
  const activeRegion = searchParams.get('region');
  const activeProvince = searchParams.get('province');
  const activeSort = searchParams.get('sort') ?? 'relevance';

  return (
    <div className="space-y-3">
      <form onSubmit={submitSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาสถานที่… / Search places…"
            className="pl-9"
            aria-label="Search places"
          />
        </div>
        <Button type="submit" disabled={isPending}>
          {isPending ? '…' : 'Search'}
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Select
          value={activeCategory ?? 'all'}
          onValueChange={(value) => setParam('category', value === 'all' ? null : value)}
        >
          <SelectTrigger className="w-52" aria-label="Category">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {options.categories.map((root) => (
              <SelectItem key={root.slug} value={root.slug}>
                {root.nameTh}
              </SelectItem>
            ))}
            {options.categories
              .filter((root) => root.children.length > 0)
              .map((root) => (
                <React.Fragment key={`group-${root.slug}`}>
                  {root.children.map((child) => (
                    <SelectItem key={child.slug} value={child.slug} className="pl-8 text-fg-muted">
                      ↳ {child.nameTh}
                    </SelectItem>
                  ))}
                </React.Fragment>
              ))}
          </SelectContent>
        </Select>

        <Select
          value={activeRegion ?? 'all'}
          onValueChange={(value) => {
            setParam('region', value === 'all' ? null : value);
            if (value !== 'all') setParam('province', null);
          }}
        >
          <SelectTrigger className="w-44" aria-label="Region">
            <SelectValue placeholder="Region" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All regions</SelectItem>
            {options.regions.map((region) => (
              <SelectItem key={region.slug} value={region.slug}>
                {region.nameTh}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={activeProvince ?? 'all'}
          onValueChange={(value) => setParam('province', value === 'all' ? null : value)}
        >
          <SelectTrigger className="w-44" aria-label="Province">
            <SelectValue placeholder="Province" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All provinces</SelectItem>
            {options.provinces.map((province) => (
              <SelectItem key={province.slug} value={province.slug}>
                {province.nameTh}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={activeSort} onValueChange={(value) => setParam('sort', value === 'relevance' ? null : value)}>
          <SelectTrigger className="w-40" aria-label="Sort">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="relevance">Most complete</SelectItem>
            <SelectItem value="newest">Recently updated</SelectItem>
            <SelectItem value="name">Name (A-อ)</SelectItem>
          </SelectContent>
        </Select>

        {(activeCategory || activeRegion || activeProvince || activeSort !== 'relevance' || searchParams.get('search')) && (
          <Button variant="ghost" onClick={() => startTransition(() => router.push('/explore'))}>
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
