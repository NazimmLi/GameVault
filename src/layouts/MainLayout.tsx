import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck, ShoppingCart, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { GlobalSearchBar } from '../components/GlobalSearchBar';

export function MainLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!accountMenuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [accountMenuOpen]);

  async function handleLogout() {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#120d26] text-[#f4f3fa]">
      {/* Sticky Single-Row Marketplace Navigation */}
      <header className="sticky top-0 z-40 bg-[#120d26]/95 backdrop-blur-md border-b border-white/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Clean Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="w-7 h-7 rounded-lg bg-[#7c4dff] flex items-center justify-center text-sm font-extrabold text-white">
              G
            </span>
            <span>GameVault</span>
          </Link>

          {/* Zone 2: Primary Nav Links + Global Search */}
          <div className="hidden md:flex items-center gap-6 flex-1 max-w-3xl">
            <nav aria-label="Main navigation" className="flex items-center gap-5 text-sm font-medium text-[#b9b3d4]">
              <NavLink
                to="/store"
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 transition-colors hover:text-white ${isActive ? 'text-white' : ''}`
                }
              >
                Store
              </NavLink>
              <NavLink
                to="/store?sort=bestselling"
                className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
              >
                Best Sellers
              </NavLink>
              <NavLink
                to="/store?category=subscriptions"
                className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
              >
                Gift Cards
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `whitespace-nowrap shrink-0 transition-colors hover:text-white ${isActive ? 'text-[#b89eff]' : 'text-[#a88eff]'}`
                  }
                >
                  Admin
                </NavLink>
              )}
            </nav>

            <GlobalSearchBar className="flex-1 max-w-md" />
          </div>

          {/* Zone 3: Cart & Account Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/cart"
              aria-label={`Shopping cart with ${cart.item_count} items`}
              className="relative h-10 px-3 rounded-lg bg-[#1d163b] border border-white/10 hover:border-[#7c4dff]/60 flex items-center gap-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-4 h-4 text-[#b89eff]" />
              <span className="tabular-nums">{cart.item_count}</span>
            </Link>

            {isAuthenticated && user ? (
              <div ref={accountMenuRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="h-10 px-3.5 rounded-lg bg-[#1d163b] border border-white/10 hover:border-[#7c4dff]/60 flex items-center gap-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <UserIcon className="w-4 h-4 text-[#b89eff]" />
                  <span className="max-w-[120px] truncate">{user.full_name}</span>
                </button>
                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#1b1536] border border-white/12 shadow-2xl py-1.5 text-sm z-50">
                    <div className="px-4 py-2 border-b border-white/8">
                      <div className="font-medium text-white truncate">{user.full_name}</div>
                      <div className="text-xs text-[#9c95bc] truncate">{user.email}</div>
                    </div>
                    <Link
                      to="/account"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-2 text-[#d9d4f0] hover:bg-white/5 hover:text-white"
                    >
                      Account &amp; Keys
                    </Link>
                    <Link
                      to="/account?tab=orders"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-2 text-[#d9d4f0] hover:bg-white/5 hover:text-white"
                    >
                      Order History
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-[#b89eff] hover:bg-white/5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-rose-300 hover:bg-white/5 border-t border-white/8 mt-1"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="h-10 px-3.5 rounded-lg text-sm font-medium text-[#d4cff0] hover:text-white flex items-center transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="h-10 px-4 rounded-lg bg-[#7c4dff] hover:bg-[#6c3bf5] text-sm font-semibold text-white flex items-center transition-colors whitespace-nowrap shrink-0"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden h-10 w-10 rounded-lg bg-[#1d163b] border border-white/10 flex items-center justify-center text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/8 bg-[#16102e] px-4 py-4 space-y-4">
            <GlobalSearchBar onNavigate={() => setMobileMenuOpen(false)} />
            <nav className="flex flex-col gap-1 text-sm font-medium">
              <Link
                to="/store"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-white/5 text-white"
              >
                Browse Store
              </Link>
              <Link
                to="/store?sort=bestselling"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-white/5 text-[#cfc9e8]"
              >
                Best Sellers
              </Link>
              <Link
                to="/store?category=subscriptions"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-white/5 text-[#cfc9e8]"
              >
                Gift Cards &amp; Passes
              </Link>
              {isAuthenticated ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2.5 rounded-lg hover:bg-white/5 text-white"
                  >
                    My Account &amp; Demo Keys
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2.5 rounded-lg hover:bg-white/5 text-[#b89eff]"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-left px-3 py-2.5 rounded-lg hover:bg-white/5 text-rose-300"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 rounded-lg bg-[#231b46] text-center text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 rounded-lg bg-[#7c4dff] text-center text-white font-semibold"
                  >
                    Register
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Page Body */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Marketplace Footer */}
      <footer className="mt-20 border-t border-white/8 bg-[#0e0a1f]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <div className="font-display text-lg font-bold text-white">GameVault</div>
            <p className="text-xs text-[#9b94ba] leading-relaxed">
              Independent digital gaming marketplace comparing verified seller offers across PC, PlayStation, Xbox, and Nintendo Switch. All purchases issue simulated DEMO keys for university coursework evaluation.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-semibold text-white">Marketplace</h4>
            <ul className="space-y-2 text-[#9b94ba]">
              <li><Link to="/store" className="hover:text-white transition-colors">All Products</Link></li>
              <li><Link to="/store?platform=pc" className="hover:text-white transition-colors">PC Keys</Link></li>
              <li><Link to="/store?platform=playstation" className="hover:text-white transition-colors">PlayStation</Link></li>
              <li><Link to="/store?platform=xbox" className="hover:text-white transition-colors">Xbox</Link></li>
              <li><Link to="/store?platform=nintendo-switch" className="hover:text-white transition-colors">Nintendo Switch</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-semibold text-white">Information</h4>
            <ul className="space-y-2 text-[#9b94ba]">
              <li><Link to="/info/about" className="hover:text-white transition-colors">About GameVault</Link></li>
              <li><Link to="/info/contact" className="hover:text-white transition-colors">Contact Support</Link></li>
              <li><Link to="/info/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link to="/info/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-semibold text-white">Community</h4>
            <ul className="space-y-2 text-[#9b94ba]">
              <li><a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">GitHub</a></li>
              <li><a href="https://discord.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Discord</a></li>
              <li><a href="https://x.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">X / Twitter</a></li>
              <li><a href="https://youtube.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">YouTube</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/6 py-4 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7e779e]">
            <span>© {new Date().getFullYear()} GameVault Marketplace. Simulated checkout &amp; demo keys only.</span>
            <span>React · TypeScript · PHP 8.2+ REST API · MySQL</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
