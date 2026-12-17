'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import {
  SWEETNESS_OPTIONS,
  TEMP_LABELS,
  type Product,
  type SweetnessOption,
  type TemperatureOption,
  type Topping,
} from '@/lib/types';
import styles from './ProductModal.module.css';

interface ProductModalProps {
  product: Product;
  toppings: Topping[];
  onClose: () => void;
}

export default function ProductModal({
  product,
  toppings,
  onClose,
}: ProductModalProps) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();

  const initialTemp =
    user && product.allowed_temps.includes(user.default_temp)
      ? user.default_temp
      : product.default_temp;

  const [temperature, setTemperature] = useState<TemperatureOption>(initialTemp);
  const [sweetness, setSweetness] = useState<SweetnessOption>(
    user?.default_sweetness || '少甜'
  );
  const [selectedToppingIds, setSelectedToppingIds] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const chosenToppings = toppings.filter((t) => selectedToppingIds.includes(t.id));
  const toppingsTotal = chosenToppings.reduce((sum, t) => sum + t.price_hkd, 0);
  const totalHkd = (product.price_hkd + toppingsTotal) * quantity;

  const toggleTopping = (id: number) => {
    setSelectedToppingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      name_zh: product.name_zh,
      name_en: product.name_en,
      image_url: product.image_url,
      unitPriceHkd: product.price_hkd,
      temperature,
      sweetness,
      toppings: chosenToppings.map((t) => ({
        id: t.id,
        name_zh: t.name_zh,
        price_hkd: t.price_hkd,
      })),
      note: note.trim(),
      quantity,
    });
    showToast(`已將「${product.name_zh}（${TEMP_LABELS[temperature]}・${sweetness}）」加入外賣車`);
    onClose();
  };

  const modalNode = (
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        id="product-custom-modal"
      >
        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="關閉視窗"
        >
          ✕
        </button>

        <div className={styles.scrollBody}>
          <div className={styles.heroImageWrap}>
            <img
              src={product.image_url}
              alt={product.name_zh}
              className={styles.heroImage}
            />
            {product.badge && (
              <span className={styles.badgeOverlay}>{product.badge}</span>
            )}
          </div>

          <div className={styles.content}>
            <div className={styles.headerRow}>
              <div>
                <h2 id="product-modal-title" className={styles.title}>
                  {product.name_zh}
                </h2>
                <div className={styles.subtitle}>{product.name_en}</div>
                <p className={styles.desc}>{product.description}</p>
              </div>
              <div className={`${styles.basePrice} tabular-nums`}>
                HK${product.price_hkd}
              </div>
            </div>

            <div className={styles.section}>
              <div className={styles.sectionTitle}>
                <span>溫度選擇</span>
                <span className={styles.sectionHint} id="modal-selected-temp">
                  已選：{TEMP_LABELS[temperature]}
                </span>
              </div>
              <div className={styles.pillRow}>
                {product.allowed_temps.map((temp) => {
                  const isActive = temperature === temp;
                  return (
                    <button
                      key={temp}
                      type="button"
                      aria-pressed={isActive}
                      className={`${styles.choiceBtn} ${
                        isActive ? styles.choiceBtnActive : ''
                      }`}
                      onClick={() => setTemperature(temp)}
                    >
                      {isActive ? '✓ ' : ''}
                      {TEMP_LABELS[temp]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.section}>
              <div className={styles.sectionTitle}>
                <span>甜度選擇</span>
                <span className={styles.sectionHint} id="modal-selected-sweetness">
                  已選：{sweetness}
                </span>
              </div>
              <div className={styles.pillRow}>
                {SWEETNESS_OPTIONS.map((opt) => {
                  const isActive = sweetness === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={isActive}
                      className={`${styles.choiceBtn} ${
                        isActive ? styles.choiceBtnActive : ''
                      }`}
                      onClick={() => setSweetness(opt)}
                    >
                      {isActive ? '✓ ' : ''}
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.section}>
              <div className={styles.sectionTitle}>
                <span>加配手作配料</span>
                <span className={styles.sectionHintMuted}>可複選</span>
              </div>
              <div className={styles.toppingGrid}>
                {toppings.map((topping) => {
                  const active = selectedToppingIds.includes(topping.id);
                  return (
                    <button
                      key={topping.id}
                      type="button"
                      aria-pressed={active}
                      className={`${styles.toppingCard} ${
                        active ? styles.toppingCardActive : ''
                      }`}
                      onClick={() => toggleTopping(topping.id)}
                    >
                      <span className={styles.toppingName}>
                        {active ? '✓ ' : '+ '}
                        {topping.name_zh}
                      </span>
                      <span className={`${styles.toppingPrice} tabular-nums`}>
                        +HK${topping.price_hkd}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.section}>
              <label htmlFor="product-item-note" className={styles.sectionTitle}>
                <span>特別要求（選填）</span>
                <span className={styles.sectionHintMuted}>例如：另上花奶 / 走冰</span>
              </label>
              <input
                id="product-item-note"
                type="text"
                className="field-input"
                placeholder="如有敏感或包裝要求可在此填寫…"
                maxLength={100}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.qtyStepper} aria-label="數量選擇">
            <button
              type="button"
              className={styles.qtyBtn}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="減少數量"
            >
              −
            </button>
            <span className={`${styles.qtyValue} tabular-nums`}>{quantity}</span>
            <button
              type="button"
              className={styles.qtyBtn}
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="增加數量"
            >
              +
            </button>
          </div>

          <button
            type="button"
            className={`btn btn-accent btn-lg ${styles.addCta} tabular-nums`}
            onClick={handleAddToCart}
            id="modal-add-to-cart-btn"
          >
            加入外賣車・HK${totalHkd}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalNode, document.body);
}
