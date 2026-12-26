import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../services/api';
import type { Product } from '../types/marketplace';
import { ProductCard } from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingGrid } from '../components/UiStates';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [input, setInput] = useState(initialQuery);
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInput(initialQuery);
    if (!initialQuery.trim()) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .searchProducts(initialQuery.trim(), 24)
      .then((res) => {
        if (!cancelled) setResults(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Search failed.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-4 pb-6 border-b border-white/8">
        <h1 className="font-display text-3xl font-bold text-white">Search Marketplace</h1>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#958eb5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Try partial titles or minor typos like 'cyberpnk' or 'eldn'..."
              className="w-full h-11 pl-10 pr-4 rounded-lg bg-[#1b1536] border border-white/12 text-sm text-white placeholder:text-[#8880ab] focus:outline-none focus:border-[#7c4dff]"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-6 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            Search
          </button>
        </form>
        {initialQuery && !loading && (
          <p className="text-sm text-[#a69fc6] tabular-nums">
            Found {results.length} {results.length === 1 ? 'result' : 'results'} for &ldquo;{initialQuery}&rdquo;
          </p>
        )}
      </div>

      {error ? (
        <ErrorState message={error} />
      ) : loading ? (
        <LoadingGrid count={4} />
      ) : !initialQuery.trim() ? (
        <EmptyState
          title="Enter a search term"
          description="Search by game title, platform, or category. Minor typing mistakes are automatically matched."
          action={
            <Link
              to="/store"
              className="px-5 py-2.5 rounded-lg bg-[#7c4dff] text-sm font-semibold text-white hover:bg-[#6c3bf5]"
            >
              Browse Full Store
            </Link>
          }
        />
      ) : results.length === 0 ? (
        <EmptyState
          title={`No matches for "${initialQuery}"`}
          description="Check the spelling or browse our full catalog by platform and genre."
          action={
            <Link
              to="/store"
              className="px-5 py-2.5 rounded-lg bg-[#7c4dff] text-sm font-semibold text-white hover:bg-[#6c3bf5]"
            >
              Explore All Games
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
