import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Check,
  Loader2,
  Mail,
} from 'lucide-react';

// Permanently configured EmailJS credentials — no UI or localStorage overrides
const EMAILJS_SERVICE_ID = 'service_i65t995';
const EMAILJS_TEMPLATE_ID = 'template_qqxtq2d';
const EMAILJS_PUBLIC_KEY = 'SN-bHhWaTfMfIOKty';

const FREE_DELIVERY_THRESHOLD = 1000;
const STANDARD_DELIVERY_FEE = 95;
const CART_STORAGE_KEY = 'vault_basket_items_v1';

// Currency formatter for South African Rand (R)
const formatRand = (amount) => {
  return `R${Number(amount).toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

// Realistic curated everyday product catalogue
const PRODUCTS = [
  {
    id: 'vlt-001',
    name: 'Waxed Canvas Weekender',
    category: 'Leather Goods',
    price: 1650,
    note: '18oz canvas & saddle leather · Olive',
    description:
      'Cut for two-day trips without the bulk. Solid brass zip, vegetable-tanned leather grab handles, and a wipe-clean cotton lining.',
    image:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-002',
    name: 'Full-Grain Cardholder',
    category: 'Leather Goods',
    price: 480,
    note: 'Vegetable-tanned leather · Cognac',
    description:
      'Holds up to six cards and folded notes flat in your front pocket. Hand-burnished edges that darken nicely with daily wear.',
    image:
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-003',
    name: 'Heavyweight Boxy Tee',
    category: 'Apparel',
    price: 420,
    note: '280gsm combed cotton · Off-White',
    description:
      'Cut slightly loose with a thick ribbed collar that holds its shape wash after wash. Pre-shrunk and locally stitched.',
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-004',
    name: 'Brushed Fleece Crewneck',
    category: 'Apparel',
    price: 890,
    note: 'Cotton fleece · Washed Slate',
    description:
      'Warm enough for chilly Highveld mornings, breathable enough indoors. Clean cuffs and zero loud logos.',
    image:
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-005',
    name: 'Merino Ribbed Beanie',
    category: 'Accessories',
    price: 340,
    note: '100% merino wool · Espresso',
    description:
      'Soft, non-itchy warmth that packs flat into any jacket pocket. Finished with a neat turn-up cuff.',
    image:
      'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-006',
    name: 'Everyday Sling Pack',
    category: 'Accessories',
    price: 780,
    note: 'Recycled nylon · Matte Black',
    description:
      'Holds keys, wallet, sunglasses, and a small bottle comfortably across your chest or back. Water-resistant outer shell.',
    image:
      'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-007',
    name: 'Insulated Travel Mug (450ml)',
    category: 'Home Objects',
    price: 380,
    note: 'Stainless steel · Forest Green',
    description:
      'Keeps filter coffee hot for six hours and fits neatly into standard car cup holders. Leak-proof flip lid.',
    image:
      'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-008',
    name: 'Hardcover Dot-Grid Notebook',
    category: 'Home Objects',
    price: 260,
    note: 'A5 · 120gsm cream paper',
    description:
      'Lays flat on your desk without fighting back. Fountain-pen friendly pages with a ribbon marker and back pocket.',
    image:
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'vlt-009',
    name: 'Stoneware Pour-Over Carafe',
    category: 'Home Objects',
    price: 620,
    note: 'Matte glaze · Warm Sand',
    description:
      'Wheel-thrown ceramic carafe for slow morning brews. Comfortable handle and a clean, drip-free spout.',
    image:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
  },
];

const CATEGORIES = [
  'All',
  'Apparel',
  'Leather Goods',
  'Accessories',
  'Home Objects',
];

/**
 * Dynamically loads the EmailJS browser SDK once and resolves when window.emailjs is ready.
 */
const loadEmailJSSDK = () => {
  return new Promise((resolve, reject) => {
    try {
      if (typeof window !== 'undefined' && window.emailjs) {
        window.emailjs.init(EMAILJS_PUBLIC_KEY);
        resolve(window.emailjs);
        return;
      }

      const existingScript = document.getElementById('emailjs-browser-sdk');
      if (existingScript) {
        existingScript.addEventListener('load', () => {
          if (window.emailjs) {
            window.emailjs.init(EMAILJS_PUBLIC_KEY);
            resolve(window.emailjs);
          } else {
            reject(new Error('Could not initialize email service.'));
          }
        });
        existingScript.addEventListener('error', () =>
          reject(new Error('Could not load email service script.'))
        );
        return;
      }

      const script = document.createElement('script');
      script.id = 'emailjs-browser-sdk';
      script.src =
        'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
      script.async = true;
      script.onload = () => {
        if (window.emailjs) {
          window.emailjs.init(EMAILJS_PUBLIC_KEY);
          resolve(window.emailjs);
        } else {
          reject(new Error('Email service failed to initialize.'));
        }
      };
      script.onerror = () =>
        reject(new Error('Could not connect to email service.'));
      document.head.appendChild(script);
    } catch (err) {
      reject(err);
    }
  });
};

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isBasketOpen, setIsBasketOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState(null);

  // Email receipt form state
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentConfirmation, setSentConfirmation] = useState(null);

  // Persist basket items to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [cart]);

  // Preload EmailJS SDK in the background on mount
  useEffect(() => {
    loadEmailJSSDK().catch(() => {
      // Handled gracefully when user attempts to send
    });
  }, []);

  // Lock body scroll when basket drawer is open
  useEffect(() => {
    if (isBasketOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isBasketOpen]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return PRODUCTS;
    return PRODUCTS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const delivery =
    cart.length === 0
      ? 0
      : subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;

  const total = subtotal + delivery;
  const amountUntilFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - subtotal
  );

  const handleAddToBasket = (product) => {
    setSentConfirmation(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });

    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  };

  const handleUpdateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const generateOrderId = () => {
    const num = Math.floor(100000 + Math.random() * 900000);
    return `VLT-${num}`;
  };

  const handleSendReceipt = async (e) => {
    e.preventDefault();
    setEmailError('');

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    if (cart.length === 0) {
      setEmailError('Your basket is empty.');
      return;
    }

    setIsSending(true);

    try {
      const emailjs = await loadEmailJSSDK();
      const orderId = generateOrderId();

      const formattedItemsText = cart
        .map(
          (item) =>
            `${item.quantity}x ${item.name} — ${formatRand(
              item.price * item.quantity
            )}`
        )
        .join('\n');

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: trimmedEmail,
          order_id: orderId,
          order_items: formattedItemsText,
          subtotal: formatRand(subtotal),
          delivery: delivery === 0 ? 'Free' : formatRand(delivery),
          total: formatRand(total),
        },
        EMAILJS_PUBLIC_KEY
      );

      setSentConfirmation({
        email: trimmedEmail,
        orderId,
        total: formatRand(total),
      });
      setCart([]);
      setEmail('');
    } catch (err) {
      const exactError =
        (typeof err === 'string' && err) ||
        err?.text ||
        err?.message ||
        'Unknown error occurred while sending your receipt.';
      setEmailError(exactError);
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenBasket = () => {
    setEmailError('');
    setIsBasketOpen(true);
  };

  const handleCloseBasket = () => {
    setIsBasketOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] font-sans antialiased selection:bg-[#1A1A1A] selection:text-[#FAF9F6]">
      {/* Announcement strip */}
      <div className="bg-[#1A1A1A] text-[#FAF9F6] text-xs tracking-wide text-center py-2.5 px-4">
        Free delivery anywhere in South Africa on orders over{' '}
        {formatRand(FREE_DELIVERY_THRESHOLD)} · Standard courier{' '}
        {formatRand(STANDARD_DELIVERY_FEE)}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E5E0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setSelectedCategory('All');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-xl font-bold tracking-tight text-[#1A1A1A]"
          >
            VAULT.
          </a>

          <nav
            aria-label="Product categories"
            className="hidden md:flex items-center gap-6"
          >
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`text-sm transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'text-[#1A1A1A] font-medium underline underline-offset-4'
                    : 'text-[#666660] hover:text-[#1A1A1A]'
                }`}
              >
                {category}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleOpenBasket}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1A1A1A] bg-white border border-[#E5E5E0] hover:border-[#1A1A1A] rounded-full px-4 py-2 transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Basket</span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs bg-[#1A1A1A] text-[#FAF9F6] rounded-full">
              {itemCount}
            </span>
          </button>
        </div>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="py-12 sm:py-16 lg:py-20 border-b border-[#E5E5E0]">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.14em] text-[#666660] mb-4">
              South Africa · Nationwide Courier
            </p>
            <h1 className="text-3xl sm:text-5xl font-serif font-medium tracking-tight leading-[1.12] text-[#1A1A1A]">
              Everyday gear, ready to ship from South Africa.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#666660] leading-relaxed">
              Practical apparel, vegetable-tanned leather goods, and desk objects
              built to be used daily. Put together your basket and we&apos;ll email
              you a clean summary receipt right away.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#catalogue"
                className="inline-flex items-center gap-2 bg-[#1A1A1A] text-[#FAF9F6] text-sm font-medium px-6 py-3 rounded-full hover:bg-[#333330] transition-colors"
              >
                Browse catalogue
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={handleOpenBasket}
                className="inline-flex items-center gap-2 bg-white text-[#1A1A1A] border border-[#E5E5E0] text-sm font-medium px-6 py-3 rounded-full hover:border-[#1A1A1A] transition-colors cursor-pointer"
              >
                View basket ({itemCount})
              </button>
            </div>
          </div>
        </section>

        {/* Category Filter */}
        <section
          id="catalogue"
          className="pt-10 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`whitespace-nowrap text-sm px-4 py-2 rounded-full border transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                    : 'bg-white text-[#666660] border-[#E5E5E0] hover:border-[#1A1A1A] hover:text-[#1A1A1A]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <p className="text-sm text-[#666660]">
            Showing {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'item' : 'items'}
          </p>
        </section>

        {/* Product Grid */}
        <section className="pb-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const isJustAdded = justAddedId === product.id;

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden flex flex-col group transition-colors hover:border-[#CFCFC8]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F0EC]">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#666660] mb-1">
                          {product.category}
                        </p>
                        <h2 className="text-base font-medium text-[#1A1A1A] leading-snug">
                          {product.name}
                        </h2>
                      </div>
                      <span className="text-sm font-medium text-[#1A1A1A] whitespace-nowrap">
                        {formatRand(product.price)}
                      </span>
                    </div>

                    <p className="text-xs text-[#666660] mt-2">{product.note}</p>
                    <p className="text-sm text-[#666660] mt-3 leading-relaxed flex-1">
                      {product.description}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleAddToBasket(product)}
                      className={`mt-5 w-full inline-flex items-center justify-center gap-2 text-sm font-medium py-2.5 px-4 rounded-md border transition-colors cursor-pointer ${
                        isJustAdded
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E5E0] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {isJustAdded ? (
                        <>
                          <Check className="w-4 h-4" />
                          Added to basket
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          Add to basket
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#E5E5E0] py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#666660]">
          <div>
            <span className="font-semibold text-[#1A1A1A]">VAULT.</span> —
            Everyday gear, ready to ship from South Africa.
          </div>
          <p>Free delivery over {formatRand(FREE_DELIVERY_THRESHOLD)}.</p>
        </footer>
      </main>

      {/* Basket Drawer Backdrop */}
      {isBasketOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1A1A1A]/40 backdrop-blur-[1px] transition-opacity"
          onClick={handleCloseBasket}
          aria-hidden="true"
        />
      )}

      {/* Basket Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping basket"
        className={`fixed top-0 right-0 z-50 h-full w-full max-w-md bg-[#FAF9F6] border-l border-[#E5E5E0] flex flex-col transition-transform duration-300 ease-out ${
          isBasketOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#E5E5E0] flex items-center justify-between bg-white">
          <div>
            <h2 className="text-lg font-semibold text-[#1A1A1A]">
              Your basket
            </h2>
            <p className="text-xs text-[#666660] mt-0.5">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseBasket}
            aria-label="Close basket"
            className="p-2 text-[#666660] hover:text-[#1A1A1A] rounded-full hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Indicator */}
        {cart.length > 0 && !sentConfirmation && (
          <div className="px-6 py-3 bg-[#F3F2EE] border-b border-[#E5E5E0] text-xs text-[#1A1A1A]">
            {amountUntilFreeDelivery > 0 ? (
              <span>
                Add <strong>{formatRand(amountUntilFreeDelivery)}</strong> more
                for free delivery.
              </span>
            ) : (
              <span>You&apos;ve unlocked free nationwide delivery.</span>
            )}
            <div className="mt-2 h-1 w-full bg-[#E5E5E0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1A1A1A] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    (subtotal / FREE_DELIVERY_THRESHOLD) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {sentConfirmation ? (
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6 text-center mt-6">
              <div className="w-10 h-10 rounded-full bg-[#1A1A1A] text-[#FAF9F6] flex items-center justify-center mx-auto mb-4">
                <Check className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-[#1A1A1A]">
                Order summary sent.
              </h3>
              <p className="text-sm text-[#666660] mt-2 leading-relaxed">
                We&apos;ve emailed your basket receipt to{' '}
                <span className="font-medium text-[#1A1A1A]">
                  {sentConfirmation.email}
                </span>
                . Check your spam folder if it doesn&apos;t show up in a minute.
              </p>

              <div className="mt-5 pt-4 border-t border-[#E5E5E0] flex items-center justify-between text-xs text-[#666660]">
                <span>Reference</span>
                <span className="font-medium text-[#1A1A1A]">
                  {sentConfirmation.orderId}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-[#666660]">
                <span>Total</span>
                <span className="font-medium text-[#1A1A1A]">
                  {sentConfirmation.total}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSentConfirmation(null);
                  handleCloseBasket();
                }}
                className="mt-6 w-full bg-[#1A1A1A] text-[#FAF9F6] text-sm font-medium py-2.5 px-4 rounded-md hover:bg-[#333330] transition-colors cursor-pointer"
              >
                Keep shopping
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-8 h-8 text-[#666660] mb-3" />
              <p className="text-base font-medium text-[#1A1A1A]">
                Your basket is empty
              </p>
              <p className="text-sm text-[#666660] mt-1 max-w-xs">
                Add a few items to see your subtotal and send yourself a receipt.
              </p>
              <button
                type="button"
                onClick={handleCloseBasket}
                className="mt-6 bg-white border border-[#E5E5E0] hover:border-[#1A1A1A] text-[#1A1A1A] text-sm font-medium px-5 py-2.5 rounded-full transition-colors cursor-pointer"
              >
                Keep shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E5E0]">
              {cart.map((item) => (
                <li key={item.id} className="py-4 flex gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded-md border border-[#E5E5E0] bg-[#F1F0EC] flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#1A1A1A] leading-snug">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#666660] hover:text-[#1A1A1A] p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#666660] mt-0.5">
                      {formatRand(item.price)} each
                    </p>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E5E5E0] bg-white rounded-md">
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-1.5 text-[#666660] hover:text-[#1A1A1A] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-medium text-[#1A1A1A] min-w-[28px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-1.5 text-[#666660] hover:text-[#1A1A1A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-medium text-[#1A1A1A]">
                        {formatRand(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Drawer Footer / Receipt Form */}
        {cart.length > 0 && !sentConfirmation && (
          <div className="border-t border-[#E5E5E0] bg-white px-6 py-5 space-y-4">
            {/* Totals */}
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#666660]">
                <span>Subtotal</span>
                <span>{formatRand(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#666660]">
                <span>Delivery</span>
                <span>
                  {delivery === 0 ? 'Free' : formatRand(delivery)}
                </span>
              </div>
              <div className="flex items-center justify-between font-semibold text-[#1A1A1A] pt-2 border-t border-[#E5E5E0]">
                <span>Total</span>
                <span>{formatRand(total)}</span>
              </div>
            </div>

            {/* Email Receipt Form */}
            <form onSubmit={handleSendReceipt} className="space-y-2.5" noValidate>
              <label
                htmlFor="receipt-email"
                className="block text-xs font-medium text-[#1A1A1A]"
              >
                Email address for your basket receipt
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#666660] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="receipt-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E5E5E0] rounded-md text-[#1A1A1A] placeholder:text-[#999992] focus:outline-none focus:border-[#1A1A1A] transition-colors"
                />
              </div>

              {emailError && (
                <p
                  className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
                  role="alert"
                >
                  {emailError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSending}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#1A1A1A] text-[#FAF9F6] text-sm font-medium py-3 px-4 rounded-md hover:bg-[#333330] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending receipt...
                  </>
                ) : (
                  'Send receipt'
                )}
              </button>
            </form>
          </div>
        )}
      </aside>
    </div>
  );
}