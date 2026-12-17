'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import ProductModal from '@/components/ProductModal';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { TEMP_LABELS, type Category, type Product, type Topping } from '@/lib/types';
import styles from './MenuStorefront.module.css';

interface MenuStorefrontProps {
  categories: Category[];
  products: Product[];
  toppings: Topping[];
}

type QuickFilter = 'all' | 'featured' | 'hot' | 'cold';

export default function MenuStorefront({
  categories,
  products,
  toppings,
}: MenuStorefrontProps) {
  const { user } = useAuth();
  const { itemCount, subtotal, openDrawer } = useCart();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.category_slug !== activeCategory) {
        return false;
      }
      if (quickFilter === 'featured' && !p.badge) {
        return false;
      }
      if (quickFilter === 'hot' && !p.allowed_temps.includes('hot')) {
        return false;
      }
      if (quickFilter === 'cold' && !p.allowed_temps.includes('cold')) {
        return false;
      }
      if (q) {
        const hay = `${p.name_zh} ${p.name_en} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, activeCategory, quickFilter, searchQuery]);

  const sections = useMemo(() => {
    return categories
      .map((cat) => ({
        category: cat,
        items: filteredProducts.filter((p) => p.category_slug === cat.slug),
      }))
      .filter((section) => section.items.length > 0);
  }, [categories, filteredProducts]);

  const resetFilters = () => {
    setActiveCategory('all');
    setQuickFilter('all');
    setSearchQuery('');
  };

  return (
    <>
      <section className={styles.heroSection}>
        <div className="container">
          <div className={styles.heroCard}>
            <div className={styles.heroContent}>
              <div className={styles.heroEyebrow}>MONG KOK ・ FRESHLY STONE-GROUND</div>
              <h1 className={styles.heroTitle}>晚甜・港式糖水</h1>
              <p className={styles.heroLead}>
                石磨黑芝麻糊、十年新會陳皮紅豆沙、鮮切呂宋芒楊枝甘露及手工芋圓仙草。網上預先自選甜度與配料，落單後直接到旺角專櫃憑號碼取餐，免卻現場等位。
              </p>

              <div className={styles.heroMetaRow}>
                <span className={styles.heroMetaTag}>自取預計：約 15 分鐘</span>
                <span className={styles.heroMetaTag}>支援 FPS / PayMe / 信用卡</span>
                <span className={styles.heroMetaTag}>全單免費可選走餐具</span>
              </div>

              <div className={styles.heroActions}>
                <a href="#menu-browser" className="btn btn-accent btn-lg">
                  立即揀糖水
                </a>
                {user ? (
                  <Link href="/member" className="btn btn-secondary btn-lg">
                    會員中心（{user.points} 積分）
                  </Link>
                ) : (
                  <Link href="/auth" className="btn btn-secondary btn-lg">
                    會員登入 / 註冊送 50 分
                  </Link>
                )}
              </div>
            </div>

            <div className={styles.heroMedia}>
              <img
                src="/images/hero_tongshui.jpg"
                alt="晚甜港式糖水招牌糖水組合：楊枝甘露、陳皮紅豆沙湯圓及黑芝麻糊"
                className={styles.heroImg}
              />
            </div>
          </div>
        </div>
      </section>

      <div id="menu-browser" className={styles.filterBarWrap}>
        <div className="container">
          <div className={styles.filterTopRow}>
            <div className={styles.searchBox}>
              <input
                type="search"
                id="menu-search-input"
                className={styles.searchInput}
                placeholder="搜尋糖水，例如：芝麻糊、楊枝甘露、桃膠、豆腐花…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="搜尋糖水餐牌"
              />
              {searchQuery && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={() => setSearchQuery('')}
                  aria-label="清除搜尋字詞"
                >
                  ✕
                </button>
              )}
            </div>

            <div className={styles.quickFilters} role="group" aria-label="快速篩選">
              {(
                [
                  { key: 'all', label: '全部糖水' },
                  { key: 'featured', label: '招牌推介' },
                  { key: 'hot', label: '熱食暖胃' },
                  { key: 'cold', label: '凍食消暑' },
                ] as { key: QuickFilter; label: string }[]
              ).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className={`${styles.quickPill} ${
                    quickFilter === chip.key ? styles.quickPillActive : ''
                  }`}
                  onClick={() => setQuickFilter(chip.key)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.categoryTabs} role="tablist" aria-label="糖水分類">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              className={`${styles.categoryTab} ${
                activeCategory === 'all' ? styles.categoryTabActive : ''
              }`}
              onClick={() => setActiveCategory('all')}
            >
              全部分類 ({products.length})
            </button>
            {categories.map((cat) => {
              const catCount = products.filter((p) => p.category_slug === cat.slug).length;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.slug}
                  className={`${styles.categoryTab} ${
                    activeCategory === cat.slug ? styles.categoryTabActive : ''
                  }`}
                  onClick={() => setActiveCategory(cat.slug)}
                >
                  {cat.name_zh} ({catCount})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <section className={styles.menuMain}>
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
          {sections.length === 0 ? (
            <div className={styles.emptySearch}>
              <h2 style={{ fontSize: '1.2rem', marginBottom: 8 }}>
                搵唔到符合條件嘅糖水甜品
              </h2>
              <p style={{ color: 'var(--ink-secondary)', marginBottom: 16 }}>
                試吓改用其他關鍵字，或者重設分類及冷熱篩選。
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={resetFilters}
              >
                顯示全部糖水
              </button>
            </div>
          ) : (
            sections.map(({ category, items }) => (
              <div
                key={category.slug}
                id={`cat-${category.slug}`}
                className={styles.categorySection}
              >
                <div className={styles.categoryHeader}>
                  <h2 className={styles.categoryTitle}>
                    <span>{category.name_zh}</span>
                    <span className={styles.categoryEn}>{category.name_en}</span>
                  </h2>
                  <p className={styles.categoryDesc}>{category.description}</p>
                </div>

                <div className={styles.productGrid}>
                  {items.map((product) => {
                    const isSoldOut = product.in_stock !== 1;
                    return (
                      <article
                        key={product.id}
                        className={`${styles.productCard} ${
                          isSoldOut ? styles.productCardSoldOut : ''
                        }`}
                        onClick={() => {
                          if (!isSoldOut) setSelectedProduct(product);
                        }}
                      >
                        <div className={styles.cardImageWrap}>
                          <img
                            src={product.image_url}
                            alt={product.name_zh}
                            className={styles.cardImage}
                            loading="lazy"
                          />
                          {product.badge && (
                            <span className={styles.cardBadge}>{product.badge}</span>
                          )}
                          {isSoldOut && (
                            <div className={styles.soldOutOverlay}>
                              <span className={styles.soldOutLabel}>今日售罄</span>
                            </div>
                          )}
                        </div>

                        <div className={styles.cardBody}>
                          <div className={styles.cardTitleRow}>
                            <div>
                              <h3 className={styles.cardTitle}>{product.name_zh}</h3>
                              <div className={styles.cardEn}>{product.name_en}</div>
                            </div>
                          </div>

                          <p className={styles.cardDesc}>{product.description}</p>

                          <div className={styles.tempRow}>
                            {product.allowed_temps.map((t) => (
                              <span
                                key={t}
                                className={`${styles.tempPill} ${
                                  t === 'hot' ? styles.tempHot : styles.tempCold
                                }`}
                              >
                                {TEMP_LABELS[t]}
                              </span>
                            ))}
                          </div>

                          <div className={styles.cardFooter}>
                            <span className={`${styles.cardPrice} tabular-nums`}>
                              HK${product.price_hkd}
                            </span>

                            <button
                              type="button"
                              className="btn btn-accent btn-sm"
                              disabled={isSoldOut}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProduct(product);
                              }}
                              data-product-slug={product.slug}
                            >
                              {isSoldOut ? '暫時售罄' : '+ 揀甜度配料'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {itemCount > 0 && (
          <div className={styles.floatingCartBar}>
            <button
              type="button"
              className="btn btn-accent btn-lg tabular-nums"
              onClick={openDrawer}
              style={{ width: '100%', boxShadow: 'var(--shadow-lg)' }}
            >
              查看外賣車 ({itemCount} 件) ・ HK${subtotal}
            </button>
          </div>
        )}
      </section>

      {selectedProduct && (
        <ProductModal
          key={selectedProduct.id}
          product={selectedProduct}
          toppings={toppings}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </>
  );
}
