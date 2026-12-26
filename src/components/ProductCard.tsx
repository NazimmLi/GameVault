import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { Product } from '../types/marketplace';
import { GameCover } from './GameCover';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col rounded-xl bg-[#1b1536] border border-white/8 overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-[#7c4dff]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c4dff]"
    >
      {/* 3:4 Game Box Art Cover */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#140f2c]">
        <GameCover
          imageUrl={product.image_url}
          title={product.title}
          platformName={product.platform_name}
          className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1b1536] via-[#1b1536]/30 to-transparent" />
      </div>

      {/* Structured Card Content — Zero Pill Spam */}
      <div className="flex flex-1 flex-col justify-between p-4 pt-2.5 gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#a59ec4] truncate">
            <span className="font-medium text-[#d4cff0]">{product.platform_name}</span>
            <span aria-hidden="true">·</span>
            <span>{product.region_name}</span>
          </div>

          <h3 className="font-display text-[15px] font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#cbb8ff] transition-colors">
            {product.title}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-[#9b94ba]">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            <span className="tabular-nums font-medium text-[#e4e1f2]">{product.rating.toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {product.offer_count} {product.offer_count === 1 ? 'seller' : 'sellers'}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-white/6 flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] text-[#8d86ad]">From</div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-semibold text-white tabular-nums">
                €{product.lowest_price.toFixed(2)}
              </span>
              {product.discount_percent > 0 && (
                <span className="font-mono text-xs text-[#7c759e] line-through tabular-nums">
                  €{product.original_price.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          {product.discount_percent > 0 && (
            <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
              -{product.discount_percent}%
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
