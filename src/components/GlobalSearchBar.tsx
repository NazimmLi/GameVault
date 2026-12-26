import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { api } from '../services/api';
import type { Product } from '../types/marketplace';
import { GameCover } from './GameCover';

interface GlobalSearchBarProps {
  className?: string;
  onNavigate?: () => void;
}

export function GlobalSearchBar({ className = '', onNavigate }: GlobalSearchBarProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.searchProducts(trimmed, 6);
        if (!cancelled) {
          setSuggestions(res.data);
          setOpen(true);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    onNavigate?.();
  }

  function handleSelect(productId: number) {
    setOpen(false);
    setQuery('');
    navigate(`/products/${productId}`);
    onNavigate?.();
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} role="search" className="relative flex items-center">
        <Search className="w-4 h-4 text-[#958eb5] absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onFocus={() => query.trim().length >= 2 && setOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search games, keys, or vouchers..."
          aria-label="Search marketplace products"
          className="w-full h-10 pl-10 pr-9 rounded-lg bg-[#1d163b] border border-white/10 text-sm text-white placeholder:text-[#8880ab] focus:outline-none focus:border-[#7c4dff] focus:ring-1 focus:ring-[#7c4dff] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-2.5 text-[#8880ab] hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-xl bg-[#1b1536] border border-white/12 shadow-2xl shadow-black/50 overflow-hidden">
          {loading ? (
            <div className="p-4 text-xs text-[#9c95bc]">Searching vault...</div>
          ) : suggestions.length === 0 ? (
            <div className="p-4 text-sm text-[#9c95bc]">
              No instant matches for &ldquo;{query}&rdquo;. Press Enter for full search.
            </div>
          ) : (
            <div>
              <ul className="divide-y divide-white/6">
                {suggestions.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-white/5 transition-colors"
                    >
                      <div className="w-9 h-12 rounded overflow-hidden shrink-0 bg-[#120d26]">
                        <GameCover imageUrl={item.image_url} title={item.title} platformName={item.platform_name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-white truncate">{item.title}</div>
                        <div className="text-xs text-[#9c95bc] truncate">
                          {item.platform_name} · {item.region_name}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-semibold text-white tabular-nums shrink-0">
                        €{item.lowest_price.toFixed(2)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full py-2.5 px-4 text-xs font-medium text-[#b89eff] hover:bg-white/5 border-t border-white/8 text-center transition-colors"
              >
                View all results for &ldquo;{query}&rdquo;
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
