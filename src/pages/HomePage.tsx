import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gamepad2, Monitor, Sparkles, Tv } from 'lucide-react';
import { api } from '../services/api';
import type { Banner, FilterOption, HomepageSection, Product } from '../types/marketplace';
import { ProductCard } from '../components/ProductCard';
import { ErrorState, LoadingGrid } from '../components/UiStates';

function platformIcon(slug?: string) {
  switch (slug) {
    case 'pc':
      return <Monitor className="w-6 h-6" />;
    case 'playstation':
      return <Gamepad2 className="w-6 h-6" />;
    case 'xbox':
      return <Tv className="w-6 h-6" />;
    default:
      return <Sparkles className="w-6 h-6" />;
  }
}

export function HomePage() {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [platforms, setPlatforms] = useState<FilterOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomepage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Strictly fetch each homepage section from its own dedicated backend API endpoint
      const [bannerRes, sectionsRes, bestRes, dealsRes, recentRes, filtersRes] = await Promise.all([
        api.getBanner(),
        api.getHomepageSections(),
        api.getBestsellers(),
        api.getDeals(),
        api.getRecent(),
        api.getFilters(),
      ]);
      setBanner(bannerRes.data.primary);
      setSections(sectionsRes.data);
      setBestsellers(bestRes.data);
      setDeals(dealsRes.data);
      setRecent(recentRes.data);
      setPlatforms(filtersRes.data.platforms);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load marketplace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomepage();
  }, [loadHomepage]);

  const sectionMap = new Map(sections.map((s) => [s.section_key, s]));
  const orderedKeys =
    sections.length > 0
      ? sections.map((s) => s.section_key)
      : ['bestsellers', 'deals', 'platforms', 'recent'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-14">
      {error && <ErrorState message={error} onRetry={loadHomepage} />}

      {/* Dynamic Hero Banner from GET /api/homepage/banner */}
      {loading ? (
        <div className="h-[360px] sm:h-[420px] rounded-2xl bg-[#1b1536] border border-white/8 animate-pulse" />
      ) : banner ? (
        <section
          aria-label="Featured promotion"
          className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#1b1536] min-h-[340px] sm:min-h-[420px] flex items-end"
        >
          <img
            src={banner.image_url}
            alt={banner.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#120d26]/95 via-[#120d26]/75 to-[#120d26]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120d26]/90 via-transparent to-transparent" />

          <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl space-y-4">
            {banner.highlight_text && (
              <p className="text-xs sm:text-sm font-medium text-[#cbb8ff]">
                {banner.highlight_text}
              </p>
            )}
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.1] tracking-tight">
              {banner.title}
            </h1>
            <p className="text-sm sm:text-base text-[#d2cce8] leading-relaxed max-w-xl">
              {banner.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to={banner.cta_link || '/store'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>{banner.cta_label}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/store?sort=price_asc"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#d4cff0] hover:text-white transition-colors"
              >
                <span>Browse Lowest Prices</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Dynamically Ordered Sections from GET /api/homepage/sections */}
      {orderedKeys.map((key) => {
        const meta = sectionMap.get(key);

        if (key === 'bestsellers') {
          return (
            <section key="bestsellers" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {meta?.title || 'Best Sellers'}
                  </h2>
                  {meta?.subtitle && <p className="text-sm text-[#9e97ba] mt-1">{meta.subtitle}</p>}
                </div>
                <Link
                  to="/store?sort=bestselling"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#b89eff] hover:text-white transition-colors whitespace-nowrap"
                >
                  <span>View all best sellers</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              {loading ? (
                <LoadingGrid count={4} />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {bestsellers.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (key === 'deals') {
          return (
            <section key="deals" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {meta?.title || 'Special Deals'}
                  </h2>
                  {meta?.subtitle && <p className="text-sm text-[#9e97ba] mt-1">{meta.subtitle}</p>}
                </div>
                <Link
                  to="/store?sort=price_asc"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#b89eff] hover:text-white transition-colors whitespace-nowrap"
                >
                  <span>See all deals</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              {loading ? (
                <LoadingGrid count={4} />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {deals.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (key === 'platforms') {
          return (
            <section key="platforms" className="space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {meta?.title || 'Browse by Platform'}
                </h2>
                {meta?.subtitle && <p className="text-sm text-[#9e97ba] mt-1">{meta.subtitle}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {platforms.map((plat) => (
                  <Link
                    key={plat.id}
                    to={`/store?platform=${encodeURIComponent(plat.slug || '')}`}
                    className="group rounded-xl bg-[#1b1536] border border-white/8 hover:border-[#7c4dff]/60 p-5 flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <div className="space-y-1">
                      <div className="font-display text-lg font-semibold text-white group-hover:text-[#cbb8ff] transition-colors">
                        {plat.name}
                      </div>
                      <div className="text-xs text-[#9c95bc] tabular-nums">
                        {plat.product_count} {plat.product_count === 1 ? 'title' : 'titles'} available
                      </div>
                    </div>
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${plat.accent_color || '#7c4dff'}22`,
                        color: plat.accent_color || '#b89eff',
                      }}
                    >
                      {platformIcon(plat.slug)}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        }

        if (key === 'recent') {
          return (
            <section key="recent" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {meta?.title || 'Recently Added'}
                  </h2>
                  {meta?.subtitle && <p className="text-sm text-[#9e97ba] mt-1">{meta.subtitle}</p>}
                </div>
                <Link
                  to="/store?sort=newest"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#b89eff] hover:text-white transition-colors whitespace-nowrap"
                >
                  <span>Browse newest releases</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              {loading ? (
                <LoadingGrid count={4} />
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {recent.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
