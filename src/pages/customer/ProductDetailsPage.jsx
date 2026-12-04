
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  productsApi,
  ordersApi,
} from "../../services/api";

import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

import { formatCurrency } from "../../utils/currency";

import {
  ErrorMessage,
  Loading,
  SuccessMessage,
  EmptyState,
} from "../../components/common/Feedback";


/* -----------------------------------------
   RESPONSE HELPERS
----------------------------------------- */

function getRows(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.content)) {
    return response.content;
  }

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  return [];
}


/* -----------------------------------------
   PRODUCT IMAGE HELPERS
----------------------------------------- */

function getImageUrl(image) {
  if (!image) return null;

  if (typeof image === "string") {
    return image;
  }

  return (
    image.imageUrl ||
    image.url ||
    image.secureUrl ||
    image.secure_url ||
    null
  );
}

function getPrimaryImage(images) {
  if (!Array.isArray(images) || images.length === 0) {
    return null;
  }

  const primary =
    images.find(
      (image) =>
        image.isPrimary === true ||
        image.primary === true ||
        image.is_primary === true
    ) || images[0];

  return getImageUrl(primary);
}


/* -----------------------------------------
   PRODUCT NORMALIZATION
----------------------------------------- */

function normalizeProduct(product) {
  const category =
    product.categoryName ||
    product.category?.name ||
    (typeof product.category === "string"
      ? product.category
      : null) ||
    "General";

  return {
    ...product,

    id: product.id,

    name: product.name || "Unnamed product",

    categoryName: category,

    priceXaf: Number(
      product.priceXaf ??
      product.price ??
      0
    ),

    compareAtPriceXaf:
      product.compareAtPriceXaf ??
      product.oldPrice ??
      null,

    description: product.description || "",

    stockQuantity:
      product.stockQuantity ??
      product.availableQuantity ??
      product.quantityAvailable ??
      null,
  };
}


/* -----------------------------------------
   REVIEW NORMALIZATION
----------------------------------------- */

function normalizeReviews(response) {
  return getRows(response);
}


/* -----------------------------------------
   PRODUCT DETAILS PAGE
----------------------------------------- */

export default function ProductDetailsPage() {
  const { id } = useParams();

  const { addToCart } = useCart();

  const { isAuthenticated, hasRole } = useAuth();

  const isCustomer =
    isAuthenticated && hasRole("CUSTOMER");


  /* -----------------------------------------
     STATE
  ----------------------------------------- */

  const [product, setProduct] = useState(null);

  const [images, setImages] = useState([]);

  const [reviews, setReviews] = useState([]);

  const [orders, setOrders] = useState([]);

  const [orderId, setOrderId] = useState("");

  const [rating, setRating] = useState(5);

  const [title, setTitle] = useState("");

  const [comment, setComment] = useState("");

  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [addingToCart, setAddingToCart] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");


  /* -----------------------------------------
     LOAD PRODUCT, IMAGES AND REVIEWS
  ----------------------------------------- */

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productResponse, imageResponse, reviewResponse] =
        await Promise.all([
          productsApi.get(id),

          productsApi.images(id).catch(() => []),

          productsApi.reviews(id).catch(() => []),
        ]);

      const normalizedProduct =
        normalizeProduct(productResponse);

      const returnedImages =
        getRows(imageResponse);

      // Use images embedded in the product response
      // when the separate endpoint returns no images.
      const productImages =
        returnedImages.length > 0
          ? returnedImages
          : Array.isArray(productResponse.images)
            ? productResponse.images
            : [];

      setProduct(normalizedProduct);

      setImages(productImages);

      setReviews(
        normalizeReviews(reviewResponse)
      );

    } catch (err) {
      console.error(
        "Failed to load product details:",
        err
      );

      setError(
        err.message ||
          "Unable to load this product. Please try again."
      );

      setProduct(null);

    } finally {
      setLoading(false);
    }
  }, [id]);


  useEffect(() => {
    load();
  }, [load]);


  /* -----------------------------------------
     LOAD CUSTOMER ORDERS
  ----------------------------------------- */

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      if (!isCustomer) {
        setOrders([]);
        return;
      }

      try {
        const response = await ordersApi.list();

        if (active) {
          setOrders(getRows(response));
        }

      } catch (err) {
        console.warn(
          "Could not load customer orders:",
          err.message
        );

        if (active) {
          setOrders([]);
        }
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, [isCustomer]);


  /* -----------------------------------------
     APPROVED REVIEWS
  ----------------------------------------- */

  const approvedReviews = useMemo(
    () =>
      reviews.filter(
        (review) => review.status === "APPROVED"
      ),
    [reviews]
  );


  /* -----------------------------------------
     PRODUCT IMAGE
  ----------------------------------------- */

  const primaryImage = useMemo(() => {
    return getPrimaryImage(images);
  }, [images]);


  const displayImage =
    primaryImage ||
    product?.primaryImageUrl ||
    product?.imageUrl ||
    null;


  /* -----------------------------------------
     CUSTOMER ORDERS CONTAINING PRODUCT
  ----------------------------------------- */

  const eligibleOrders = useMemo(() => {
    return orders.filter((order) => {
      const items =
        order.items ||
        order.orderItems ||
        [];

      return items.some(
        (item) =>
          String(
            item.productId ??
            item.product?.id ??
            ""
          ) === String(id)
      );
    });
  }, [orders, id]);


  /* -----------------------------------------
     STOCK VALIDATION
  ----------------------------------------- */

  const stockQuantity =
    product?.stockQuantity === null ||
    product?.stockQuantity === undefined
      ? null
      : Number(product.stockQuantity);

  const outOfStock =
    stockQuantity !== null &&
    stockQuantity <= 0;

  const insufficientStock =
    stockQuantity !== null &&
    quantity > stockQuantity;


  /* -----------------------------------------
     ADD TO CART
  ----------------------------------------- */

  async function handleAdd() {
    if (!product || addingToCart || outOfStock) {
      return;
    }

    if (insufficientStock) {
      setError(
        `Only ${stockQuantity} item(s) are currently available.`
      );
      return;
    }

    setAddingToCart(true);

    setError("");
    setSuccess("");

    try {
      const result = await addToCart(
        product,
        Number(quantity)
      );

      if (result?.success === false) {
        setError(
          result.message ||
            "Unable to add this product to your cart."
        );
      } else {
        setSuccess(
          "Product added to your cart."
        );
      }

    } catch (err) {
      setError(
        err.message ||
          "Unable to add this product to your cart."
      );

    } finally {
      setAddingToCart(false);
    }
  }


  /* -----------------------------------------
     SUBMIT PRODUCT REVIEW
  ----------------------------------------- */

  async function submitReview(event) {
    event.preventDefault();

    if (!orderId) {
      setError("Please select an order.");
      return;
    }

    if (!title.trim() || !comment.trim()) {
      setError(
        "Please provide a review title and comment."
      );
      return;
    }

    setBusy(true);

    setError("");
    setSuccess("");

    try {
      await productsApi.createReview(
        id,
        orderId,
        {
          rating: Number(rating),
          title: title.trim(),
          comment: comment.trim(),
        }
      );

      setSuccess(
        "Your review has been submitted for moderation. It will appear after approval."
      );

      setTitle("");
      setComment("");
      setOrderId("");
      setRating(5);

    } catch (err) {
      setError(
        err.message ||
          "Unable to submit your review."
      );

    } finally {
      setBusy(false);
    }
  }


  /* -----------------------------------------
     LOADING STATE
  ----------------------------------------- */

  if (loading) {
    return (
      <main className="page-shell">
        <Loading label="Loading product..." />
      </main>
    );
  }


  /* -----------------------------------------
     ERROR STATE
  ----------------------------------------- */

  if (error && !product) {
    return (
      <main className="page-shell">
        <ErrorMessage>
          {error}
        </ErrorMessage>

        <Link
          to="/products"
          className="button button-secondary"
        >
          Back to products
        </Link>
      </main>
    );
  }


  if (!product) {
    return (
      <main className="page-shell">
        <EmptyState
          title="Product not found"
          description="This product may have been removed or is no longer available."
        />

        <Link
          to="/products"
          className="button button-secondary"
        >
          Browse products
        </Link>
      </main>
    );
  }


  /* -----------------------------------------
     PAGE
  ----------------------------------------- */

  return (
    <main className="page-shell">

      {/* BREADCRUMBS */}

      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        {" / "}
        <Link to="/products">Products</Link>
        {" / "}
        {product.name}
      </div>


      {/* NOTIFICATIONS */}

      <ErrorMessage>
        {error}
      </ErrorMessage>

      <SuccessMessage>
        {success}
      </SuccessMessage>


      {/* PRODUCT INFORMATION */}

      <section className="product-detail-layout">

        {/* PRODUCT IMAGE */}

        <div className="product-detail-image">

          {displayImage ? (
            <img
              src={displayImage}
              alt={product.name}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="image-placeholder">
              🛍️
            </div>
          )}

        </div>


        {/* PRODUCT DETAILS */}

        <div className="product-detail-copy">

          <span className="eyebrow">
            {product.categoryName ||
              "SHOP EASE COLLECTION"}
          </span>

          <h1>
            {product.name}
          </h1>


          {/* REVIEWS SUMMARY */}

          <div className="rating-line">
            {approvedReviews.length > 0
              ? `★ ${approvedReviews.length} customer reviews`
              : "New listing"}
          </div>


          {/* PRICE */}

          <strong className="product-detail-price">
            {formatCurrency(product.priceXaf)}
          </strong>

          {product.compareAtPriceXaf &&
            Number(product.compareAtPriceXaf) >
              product.priceXaf && (
              <del>
                {formatCurrency(
                  product.compareAtPriceXaf
                )}
              </del>
            )}


          {/* DESCRIPTION */}

          <p>
            {product.description ||
              "Quality product from ShopEase."}
          </p>


          {/* STOCK */}

          <div className="stock-note">

            <span className="stock-dot" />

            {outOfStock
              ? "Currently out of stock"
              : stockQuantity !== null
                ? `${stockQuantity} item(s) available`
                : "Available while stock lasts"}

          </div>


          {/* PURCHASE CONTROLS */}

          <div className="buy-row">

            <label className="field quantity-field">
              Quantity

              <input
                type="number"
                min="1"
                max={
                  stockQuantity !== null
                    ? Math.min(99, stockQuantity)
                    : 99
                }
                value={quantity}
                disabled={outOfStock}
                onChange={(event) => {
                  const value = Math.max(
                    1,
                    Math.min(
                      99,
                      Number(event.target.value) || 1
                    )
                  );

                  setQuantity(
                    stockQuantity !== null
                      ? Math.min(value, Math.max(1, stockQuantity))
                      : value
                  );
                }}
              />

            </label>


            <button
              className="button button-primary"
              onClick={handleAdd}
              disabled={
                addingToCart ||
                outOfStock ||
                insufficientStock
              }
            >
              {outOfStock
                ? "Out of stock"
                : addingToCart
                  ? "Adding..."
                  : "Add to cart"}
            </button>

          </div>


          {/* TRUST INFORMATION */}

          <div className="trust-row">
            <span>✓ Secure checkout</span>
            <span>✓ XAF pricing</span>
            <span>✓ Customer support</span>
          </div>

        </div>

      </section>


      {/* CUSTOMER REVIEWS */}

      <section className="panel review-section">

        <div className="inline-between">

          <div>
            <h2>
              Customer reviews
            </h2>

            <p className="muted">
              Reviews are displayed after administrator moderation.
            </p>
          </div>

          <span className="review-count">
            {approvedReviews.length} published
          </span>

        </div>


        {/* REVIEW LIST */}

        {approvedReviews.length === 0 ? (

          <EmptyState
            title="No published reviews yet"
            description="Be the first customer to share feedback after purchasing this product."
          />

        ) : (

          <div className="review-list">

            {approvedReviews.map((review) => {

              const stars = Math.max(
                0,
                Math.min(
                  5,
                  Number(review.rating) || 0
                )
              );

              return (
                <article
                  className="review-card"
                  key={review.id}
                >

                  <div className="inline-between">

                    <strong>
                      {review.customerFirstName || "Customer"}{" "}
                      {review.customerLastName || ""}
                    </strong>

                    <span className="rating-stars">
                      {"★".repeat(stars)}
                      {"☆".repeat(5 - stars)}
                    </span>

                  </div>

                  <h3>
                    {review.title}
                  </h3>

                  <p>
                    {review.comment}
                  </p>

                  <small>
                    {review.createdAt
                      ? new Date(
                          review.createdAt
                        ).toLocaleDateString()
                      : ""}
                  </small>

                </article>
              );
            })}

          </div>

        )}


        {/* CUSTOMER REVIEW FORM */}

        {isCustomer && (

          <form
            className="review-form"
            onSubmit={submitReview}
          >

            <h3>
              Write a review
            </h3>

            <p className="muted">
              Select a completed purchase of this product.
              The backend verifies your purchase.
            </p>


            {/* ORDER */}

            <label className="field">
              Your order

              <select
                required
                value={orderId}
                onChange={(event) =>
                  setOrderId(event.target.value)
                }
              >

                <option value="">
                  Choose an order containing this product
                </option>

                {eligibleOrders.map((order) => (

                  <option
                    key={order.id}
                    value={order.id}
                  >
                    {order.orderNumber || order.id}
                    {" · "}
                    {order.status || "Order"}
                  </option>

                ))}

              </select>

            </label>


            {/* RATING */}

            <label className="field">
              Rating

              <select
                value={rating}
                onChange={(event) =>
                  setRating(Number(event.target.value))
                }
              >

                {[5, 4, 3, 2, 1].map((value) => (

                  <option
                    key={value}
                    value={value}
                  >
                    {value} star{value > 1 ? "s" : ""}
                  </option>

                ))}

              </select>

            </label>


            {/* TITLE */}

            <label className="field">
              Review title

              <input
                type="text"
                maxLength="120"
                required
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Summarize your experience"
              />

            </label>


            {/* COMMENT */}

            <label className="field">
              Comment

              <textarea
                rows="4"
                maxLength="2000"
                required
                value={comment}
                onChange={(event) =>
                  setComment(event.target.value)
                }
                placeholder="Share your experience with this product..."
              />

            </label>


            <button
              className="button button-primary"
              type="submit"
              disabled={
                busy ||
                !orderId ||
                !title.trim() ||
                !comment.trim()
              }
            >
              {busy
                ? "Submitting..."
                : "Submit review"}
            </button>

          </form>

        )}


        {!isAuthenticated && (

          <p className="muted">
            Sign in as a customer to review a product you purchased.
          </p>

        )}

      </section>

    </main>
  );
}
