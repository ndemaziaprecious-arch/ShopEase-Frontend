import { useEffect, useState } from 'react';

import {
  adminProductApi,
  productImagesApi,
  productsApi
} from '../../services/api';

import { formatCurrency } from '../../utils/currency';

import {
  EmptyState,
  ErrorMessage,
  Loading,
  PageTitle,
  StatusBadge,
  SuccessMessage
} from '../../components/common/Feedback';

const blank = {
  name: '',
  categoryId: '',
  sku: '',
  description: '',
  priceXaf: '',
  compareAtPriceXaf: ''
};

export default function AdminProductsPage() {

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productImages, setProductImages] = useState({});

  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [image, setImage] = useState(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // LOAD SHOP EASE PRODUCTS

  async function load() {

    setLoading(true);
    setError('');

    try {

      const [page, cats] = await Promise.all([

        adminProductApi.list({
          page: 0,
          size: 100
        }),

        productsApi.categories()

      ]);

      const loadedProducts = Array.isArray(page)
        ? page
        : (page?.content || []);

      setProducts(loadedProducts);

      setCategories(
        Array.isArray(cats) ? cats : []
      );

      // Load images for all ShopEase products.

      const imageResults = await Promise.allSettled(

        loadedProducts.map(async (product) => {

          const images = await productImagesApi.listAdmin(
            product.id
          );

          return {
            productId: product.id,
            images: Array.isArray(images) ? images : []
          };

        })

      );

      const imageMap = {};

      imageResults.forEach((result) => {

        if (result.status === 'fulfilled') {

          imageMap[result.value.productId] =
            result.value.images;

        }

      });

      setProductImages(imageMap);

    } catch (e) {

      setError(
        e.message || 'Unable to load products.'
      );

    } finally {

      setLoading(false);

    }

  }

  useEffect(() => {

    load();

  }, []);

  // RESET FORM

  function resetForm() {

    setEditing(null);
    setForm(blank);
    setImage(null);

  }

  // EDIT PRODUCT

  function edit(product) {

    setError('');
    setSuccess('');

    setEditing(product);

    setForm({

      name: product.name || '',

      categoryId: product.categoryId || '',

      sku: product.sku || '',

      description: product.description || '',

      priceXaf: product.priceXaf ?? '',

      compareAtPriceXaf:
        product.compareAtPriceXaf ?? ''

    });

    setImage(null);

  }

  // CREATE OR UPDATE PRODUCT

  async function save(e) {

    e.preventDefault();

    setBusy(true);

    setError('');
    setSuccess('');

    try {

      const payload = {

        ...form,

        priceXaf: Number(form.priceXaf),

        compareAtPriceXaf:
          form.compareAtPriceXaf === ''
            ? null
            : Number(form.compareAtPriceXaf)

      };

      let product;

      if (editing) {

        product = await adminProductApi.update(
          editing.id,
          payload
        );

      } else {

        product = await adminProductApi.create(
          payload
        );

      }

      // Upload image if selected.

      if (image) {

        await productImagesApi.uploadAdmin(
          product.id,
          image
        );

      }

      // Show success only after successful operations.

      setSuccess(

        editing
          ? 'Product updated successfully.'
          : 'ShopEase product created successfully.'

      );

      resetForm();

      await load();

    } catch (e) {

      setError(
        e.message || 'Unable to save product.'
      );

    } finally {

      setBusy(false);

    }

  }

  // ACTIVATE OR REACTIVATE PRODUCT

  async function activate(id) {

    setBusy(true);

    setError('');
    setSuccess('');

    try {

      await adminProductApi.activate(id);

      setSuccess(
        'Product activated successfully.'
      );

      await load();

    } catch (e) {

      setError(
        e.message || 'Unable to activate product.'
      );

    } finally {

      setBusy(false);

    }

  }

  // ARCHIVE PRODUCT

  async function archive(id) {

    const confirmed = window.confirm(
      'Are you sure you want to archive this product?'
    );

    if (!confirmed) {
      return;
    }

    setBusy(true);

    setError('');
    setSuccess('');

    try {

      await adminProductApi.archive(id);

      setSuccess(
        'Product archived successfully.'
      );

      await load();

    } catch (e) {

      setError(
        e.message || 'Unable to archive product.'
      );

    } finally {

      setBusy(false);

    }

  }

  // LOADING STATE

  if (loading) {

    return <Loading />;

  }

  // PAGE

  return (

    <div>

      <PageTitle

        eyebrow="CATALOGUE"

        title="ShopEase product management"

        description="Manage ShopEase-owned products. Draft, active and archived products are displayed here. Seller listings are reviewed separately under Operations."

        action={

          <button

            type="button"

            className="button button-secondary"

            onClick={() => {
              setSuccess('');
              setError('');
              load();
            }}

            disabled={busy}

          >

            ↻ Refresh

          </button>

        }

      />

      {/* MESSAGES */}

      {error && (
        <ErrorMessage>{error}</ErrorMessage>
      )}

      {success && (
        <SuccessMessage>{success}</SuccessMessage>
      )}

      {/* PRODUCT FORM */}

      <section className="panel">

        <div className="inline-between">

          <h2>

            {editing
              ? 'Edit product'
              : 'Create ShopEase product'}

          </h2>

          {editing && (

            <button

              type="button"

              className="button button-secondary"

              onClick={() => {
                resetForm();
                setError('');
                setSuccess('');
              }}

              disabled={busy}

            >

              Cancel

            </button>

          )}

        </div>

        <form
          className="form-grid"
          onSubmit={save}
        >

          {/* PRODUCT NAME */}

          <label className="field">

            Name

            <input

              type="text"

              required

              value={form.name}

              onChange={(e) =>

                setForm({
                  ...form,
                  name: e.target.value
                })

              }

            />

          </label>

          {/* CATEGORY */}

          <label className="field">

            Category

            <select

              required

              value={form.categoryId}

              onChange={(e) =>

                setForm({
                  ...form,
                  categoryId: e.target.value
                })

              }

            >

              <option value="">
                Select category
              </option>

              {categories.map((category) => (

                <option
                  key={category.id}
                  value={category.id}
                >

                  {category.name}

                </option>

              ))}

            </select>

          </label>

          {/* SKU */}

          <label className="field">

            SKU

            <input

              type="text"

              required

              value={form.sku}

              onChange={(e) =>

                setForm({
                  ...form,
                  sku: e.target.value
                })

              }

            />

          </label>

          {/* PRICE */}

          <label className="field">

            Price (XAF)

            <input

              type="number"

              required

              min="1"

              step="1"

              value={form.priceXaf}

              onChange={(e) =>

                setForm({
                  ...form,
                  priceXaf: e.target.value
                })

              }

            />

          </label>

          {/* COMPARE PRICE */}

          <label className="field">

            Compare-at price (XAF)

            <input

              type="number"

              min="1"

              step="1"

              value={form.compareAtPriceXaf}

              onChange={(e) =>

                setForm({
                  ...form,
                  compareAtPriceXaf: e.target.value
                })

              }

            />

          </label>

          {/* PRODUCT IMAGE */}

          <label className="field">

            Product image

            <input

              type="file"

              accept="image/jpeg,image/png,image/webp"

              onChange={(e) =>

                setImage(
                  e.target.files?.[0] || null
                )

              }

            />

          </label>

          {/* DESCRIPTION */}

          <label className="field field-full">

            Description

            <textarea

              rows="3"

              value={form.description}

              onChange={(e) =>

                setForm({
                  ...form,
                  description: e.target.value
                })

              }

            />

          </label>

          {/* SUBMIT */}

          <button

            type="submit"

            className="button button-primary field-full"

            disabled={busy}

          >

            {busy

              ? 'Saving...'

              : editing
                ? 'Update product'
                : 'Create product'

            }

          </button>

        </form>

      </section>

      {/* PRODUCTS TABLE */}

      <section className="panel">

        <h2>ShopEase products</h2>

        <div className="responsive-table">

          <table>

            <thead>

              <tr>

                <th>Image</th>

                <th>Product</th>

                <th>SKU</th>

                <th>Category</th>

                <th>Price</th>

                <th>Status</th>

                <th>Actions</th>

              </tr>

            </thead>

            <tbody>

              {products.map((product) => {

                const images =
                  productImages[product.id] || [];

                const primaryImage =

                  images.find(
                    (img) => img.primary
                  ) || images[0];

                return (

                  <tr key={product.id}>

                    {/* IMAGE */}

                    <td>

                      {primaryImage?.imageUrl ? (

                        <img

                          src={primaryImage.imageUrl}

                          alt={product.name}

                          loading="lazy"

                          style={{

                            width: '65px',

                            height: '65px',

                            objectFit: 'cover',

                            borderRadius: '8px'

                          }}

                        />

                      ) : (

                        <div

                          style={{

                            width: '65px',

                            height: '65px',

                            display: 'flex',

                            alignItems: 'center',

                            justifyContent: 'center',

                            background: '#f1f5f9',

                            borderRadius: '8px',

                            fontSize: '11px',

                            color: '#64748b'

                          }}

                        >

                          No image

                        </div>

                      )}

                    </td>

                    {/* NAME */}

                    <td>
                      {product.name}
                    </td>

                    {/* SKU */}

                    <td>
                      {product.sku}
                    </td>

                    {/* CATEGORY */}

                    <td>
                      {product.categoryName}
                    </td>

                    {/* PRICE */}

                    <td>
                      {formatCurrency(product.priceXaf)}
                    </td>

                    {/* STATUS */}

                    <td>

                      <StatusBadge
                        value={product.status}
                      />

                    </td>

                    {/* ACTIONS */}

                    <td className="action-cell">

                      <button

                        type="button"

                        className="text-button"

                        onClick={() => edit(product)}

                        disabled={busy}

                      >

                        Edit

                      </button>

                      {product.status === 'DRAFT' && (

                        <button

                          type="button"

                          className="text-button"

                          onClick={() => activate(product.id)}

                          disabled={busy}

                        >

                          Activate

                        </button>

                      )}

                      {product.status === 'ARCHIVED' && (

                        <button

                          type="button"

                          className="text-button"

                          onClick={() => activate(product.id)}

                          disabled={busy}

                        >

                          Reactivate

                        </button>

                      )}

                      {(product.status === 'ACTIVE' ||
                        product.status === 'DRAFT') && (

                        <button

                          type="button"

                          className="text-button danger-text"

                          onClick={() => archive(product.id)}

                          disabled={busy}

                        >

                          Archive

                        </button>

                      )}

                    </td>

                  </tr>

                );

              })}

            </tbody>

          </table>

        </div>

        {/* EMPTY STATE */}

        {products.length === 0 && (

          <EmptyState

            title="No ShopEase products yet"

          />

        )}

      </section>

    </div>

  );

}