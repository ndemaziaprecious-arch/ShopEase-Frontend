
import { Link } from "react-router-dom";

import { useProducts } from "../../context/ProductContext";
import { useCategories } from "../../context/CategoryContext";
import { formatCurrency } from "../../utils/currency";

function HomePage() {
  const { products } = useProducts();
  const { categories } = useCategories();

  // Category icons and background colors.
  const categoryStyles = {
    Electronics: { icon: "🎧", color: "#e0edff" },
    Fashion: { icon: "👟", color: "#fce7f3" },
    Accessories: { icon: "🎒", color: "#fef3c7" },
    "Home & Living": { icon: "💡", color: "#dcfce7" },
    Sports: { icon: "⚽", color: "#dbeafe" },
    Beauty: { icon: "💄", color: "#fce7f3" },
    Gaming: { icon: "🎮", color: "#ede9fe" },
  };

  // Prepare categories dynamically.
  const displayCategories = categories.map((category) => ({
    ...category,
    icon: categoryStyles[category.name]?.icon || "🛍️",
    color: categoryStyles[category.name]?.color || "#eff6ff",
  }));

  // Prioritize featured products, then popular and new products.
  const featuredProducts = [...products]
    .sort((a, b) => {
      const priority = {
        featured: 1,
        popular: 2,
        new: 3,
      };

      const aPriority =
        priority[(a.badge || "").toLowerCase()] || 4;

      const bPriority =
        priority[(b.badge || "").toLowerCase()] || 4;

      return aPriority - bPriority;
    })
    .slice(0, 4);

  // Check whether a product image is a valid image URL/path.
  function isImageUrl(imageUrl) {
    return (
      typeof imageUrl === "string" &&
      /^(https?:\/\/|data:image\/|blob:|\/)/i.test(imageUrl)
    );
  }

  return (
    <>
      <div className="customer-dashboard">

        {/* HERO SECTION */}
        <section className="hero-section">

          <div className="hero-content">

            <span className="hero-label">
              ✨ YOUR EVERYDAY SHOPPING DESTINATION
            </span>

            <h1>
              Discover products
              <br />
              you'll <span>love.</span>
            </h1>

            <p>
              Explore amazing products, discover exciting deals
              and enjoy a convenient shopping experience with ShopEase.
            </p>

            <div className="hero-buttons">

              <Link to="/products" className="shop-button">
                Explore Products →
              </Link>

              <Link to="/products" className="secondary-button">
                Discover More
              </Link>

            </div>

            <div className="hero-benefits">
              <span>✓ Quality Products</span>
              <span>✓ Great Selection</span>
              <span>✓ Easy Shopping</span>
            </div>

          </div>

          <div className="hero-visual">

            <div className="hero-circle">
              <span>🛍️</span>
            </div>

            <div className="floating-card floating-top">
              <span>⭐</span>

              <div>
                <strong>Great Products</strong>
                <small>Discover something new</small>
              </div>
            </div>

            <div className="floating-card floating-bottom">
              <span>🔥</span>

              <div>
                <strong>Special Offers</strong>
                <small>Explore our collection</small>
              </div>
            </div>

          </div>

        </section>

        {/* TRUST SECTION */}
        <section className="benefits-section">

          <div className="benefit-box">
            <span>🚚</span>

            <div>
              <h4>Convenient Shopping</h4>
              <p>Shop from anywhere</p>
            </div>
          </div>

          <div className="benefit-box">
            <span>💎</span>

            <div>
              <h4>Quality Selection</h4>
              <p>Explore great products</p>
            </div>
          </div>

          <div className="benefit-box">
            <span>🔒</span>

            <div>
              <h4>Secure Account</h4>
              <p>Your account matters</p>
            </div>
          </div>

          <div className="benefit-box">
            <span>💬</span>

            <div>
              <h4>Customer Support</h4>
              <p>We're here to help</p>
            </div>
          </div>

        </section>

        {/* CATEGORIES */}
        <section className="categories-section">

          <div className="section-heading">

            <div>
              <span className="section-label">
                EXPLORE COLLECTIONS
              </span>

              <h2>Shop by Category</h2>

              <p>
                Find products that match your interests.
              </p>
            </div>

            <Link to="/products" className="section-link">
              View All →
            </Link>

          </div>

          <div className="category-grid">

            {displayCategories.length > 0 ? (

              displayCategories.map((category) => (

                <Link
                  to={`/products?category=${encodeURIComponent(category.name)}`}
                  className="category-card"
                  key={category.id}
                >

                  <div
                    className="category-icon"
                    style={{ background: category.color }}
                  >
                    {category.icon}
                  </div>

                  <h3>{category.name}</h3>

                  <span>Explore Collection →</span>

                </Link>

              ))

            ) : (

              <div className="home-empty-state">
                <span>🗂️</span>
                <p>No categories available yet.</p>
              </div>

            )}

          </div>

        </section>

        {/* PROMOTIONAL BANNER */}
        <section className="promotion-banner">

          <div>

            <span>DISCOVER SOMETHING NEW</span>

            <h2>
              Your next favourite
              <br />
              product is waiting.
            </h2>

            <p>
              Explore our growing collection of products.
            </p>

            <Link to="/products">
              Start Shopping →
            </Link>

          </div>

          <div className="promotion-image">
            🎁
          </div>

        </section>

        {/* FEATURED PRODUCTS */}
        <section className="featured-section">

          <div className="section-heading">

            <div>
              <span className="section-label">
                HANDPICKED FOR YOU
              </span>

              <h2>Featured Products</h2>

              <p>
                Explore some of our popular selections.
              </p>
            </div>

            <Link to="/products" className="section-link">
              View All Products →
            </Link>

          </div>

          <div className="featured-grid">

            {featuredProducts.length > 0 ? (

              featuredProducts.map((product) => {

                const imageIsUrl = isImageUrl(product.imageUrl);

                return (

                  <div className="featured-card" key={product.id}>

                    {/* Product Image */}
                    <div className="product-image-area">

                      {product.badge && (
                        <span className="product-badge">
                          {product.badge}
                        </span>
                      )}

                      {imageIsUrl ? (

                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="product-image"
                        />

                      ) : (

                        <span className="product-emoji">
                          {product.imageUrl || "📦"}
                        </span>

                      )}

                    </div>

                    {/* Product Information */}
                    <div className="product-information">

                      <span className="product-category">
                        {product.category}
                      </span>

                      <h3>{product.name}</h3>

                      <div className="product-price">

                        <strong>
                          {formatCurrency(product.price)}
                        </strong>

                        {product.oldPrice > product.price && (
                          <del>
                            {formatCurrency(product.oldPrice)}
                          </del>
                        )}

                      </div>

                      <Link
                        to="/products"
                        className="product-button"
                      >
                        View Product →
                      </Link>

                    </div>

                  </div>

                );

              })

            ) : (

              <div className="home-empty-state">
                <span>📦</span>

                <h3>No Products Available</h3>

                <p>
                  Our products will appear here when they are added.
                </p>

              </div>

            )}

          </div>

        </section>

        {/* BOTTOM CALL TO ACTION */}
        <section className="bottom-cta">

          <h2>Ready to discover more?</h2>

          <p>
            Explore the ShopEase collection and find something
            you'll love.
          </p>

          <Link to="/products">
            Browse All Products →
          </Link>

        </section>

        {/* FOOTER */}
        <footer className="customer-footer">

          <div className="footer-brand">
            Shop<span>Ease</span>
          </div>

          <p>
            Making everyday shopping simple and enjoyable.
          </p>

          <div className="footer-links">

            <Link to="/">Home</Link>
            <Link to="/products">All Products</Link>
            <Link to="/cart">Shopping Cart</Link>
            <Link to="/login">Login</Link>

          </div>

          <div className="footer-copyright">
            © 2026 ShopEase. All rights reserved.
          </div>

        </footer>

      </div>

      {/* CSS */}
      <style>{`

        .customer-dashboard {
          background: #f8fafc;
          color: #172554;
          font-family: Arial, sans-serif;
          overflow: hidden;
        }

        .customer-dashboard a {
          text-decoration: none;
        }

        /* HERO */

        .hero-section {
          min-height: 490px;
          background: linear-gradient(
            115deg,
            #101a35,
            #172554,
            #1d4ed8
          );
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 65px 9%;
          color: white;
          gap: 30px;
        }

        .hero-content {
          max-width: 570px;
        }

        .hero-label {
          color: #fdba74;
          font-size: 11px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .hero-content h1 {
          font-size: 53px;
          line-height: 1.13;
          letter-spacing: -2px;
          margin: 22px 0;
        }

        .hero-content h1 span {
          color: #fb923c;
        }

        .hero-content > p {
          max-width: 470px;
          color: #cbd5e1;
          font-size: 14px;
          line-height: 1.9;
        }

        .hero-buttons {
          display: flex;
          gap: 13px;
          margin-top: 30px;
          flex-wrap: wrap;
        }

        .shop-button {
          padding: 15px 23px;
          background: #f97316;
          color: white;
          border-radius: 7px;
          font-size: 13px;
          font-weight: bold;
          transition: 0.3s;
        }

        .shop-button:hover {
          background: #ea580c;
          transform: translateY(-3px);
        }

        .secondary-button {
          padding: 15px 23px;
          border: 1px solid rgba(255,255,255,0.35);
          color: white;
          border-radius: 7px;
          font-size: 13px;
          transition: 0.3s;
        }

        .secondary-button:hover {
          background: rgba(255,255,255,0.12);
        }

        .hero-benefits {
          display: flex;
          gap: 20px;
          flex-wrap: wrap;
          margin-top: 35px;
          color: #dbeafe;
          font-size: 10px;
        }

        /* HERO IMAGE */

        .hero-visual {
          position: relative;
          width: 350px;
          height: 350px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .hero-circle {
          width: 280px;
          height: 280px;
          border-radius: 50%;
          background: linear-gradient(
            145deg,
            #fb923c,
            #f97316
          );
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 20px 70px rgba(0,0,0,0.25);
        }

        .hero-circle span {
          font-size: 120px;
        }

        .floating-card {
          position: absolute;
          display: flex;
          align-items: center;
          gap: 12px;
          background: white;
          color: #172554;
          padding: 14px 17px;
          border-radius: 10px;
          box-shadow: 0 10px 35px rgba(0,0,0,0.18);
        }

        .floating-card > span {
          font-size: 25px;
        }

        .floating-card strong {
          display: block;
          font-size: 11px;
          margin-bottom: 5px;
        }

        .floating-card small {
          color: #64748b;
          font-size: 9px;
        }

        .floating-top {
          top: 25px;
          right: -20px;
        }

        .floating-bottom {
          bottom: 35px;
          left: -20px;
        }

        /* BENEFITS */

        .benefits-section {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background: white;
          padding: 27px 8%;
          border-bottom: 1px solid #edf0f5;
          gap: 20px;
        }

        .benefit-box {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .benefit-box > span {
          width: 45px;
          height: 45px;
          background: #eff6ff;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
        }

        .benefit-box h4 {
          font-size: 12px;
          margin: 0 0 5px;
        }

        .benefit-box p {
          font-size: 10px;
          color: #94a3b8;
          margin: 0;
        }

        /* GENERAL SECTIONS */

        .categories-section,
        .featured-section {
          padding: 65px 8%;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 30px;
        }

        .section-label {
          color: #f97316;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .section-heading h2 {
          color: #172554;
          font-size: 28px;
          margin: 10px 0;
        }

        .section-heading p {
          color: #64748b;
          font-size: 12px;
        }

        .section-link {
          color: #2563eb;
          font-size: 12px;
          font-weight: bold;
          white-space: nowrap;
        }

        .section-link:hover {
          color: #f97316;
        }

        /* CATEGORIES */

        .category-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .category-card {
          background: white;
          padding: 25px 20px;
          border: 1px solid #edf0f5;
          border-radius: 12px;
          transition: 0.3s;
          color: #172554;
        }

        .category-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 12px 30px rgba(15,23,42,0.08);
          border-color: #bfdbfe;
        }

        .category-icon {
          width: 65px;
          height: 65px;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          margin-bottom: 18px;
        }

        .category-card h3 {
          font-size: 14px;
          margin: 0 0 12px;
        }

        .category-card > span {
          color: #2563eb;
          font-size: 10px;
        }

        /* EMPTY STATES */

        .home-empty-state {
          grid-column: 1 / -1;
          width: 100%;
          text-align: center;
          padding: 35px 20px;
          background: white;
          border: 1px solid #edf0f5;
          border-radius: 12px;
        }

        .home-empty-state > span {
          font-size: 40px;
        }

        .home-empty-state h3 {
          color: #172554;
          margin: 12px 0;
        }

        .home-empty-state p {
          color: #64748b;
          font-size: 12px;
        }

        /* PROMOTION */

        .promotion-banner {
          margin: 0 8%;
          padding: 35px 50px;
          background: linear-gradient(110deg, #172554, #1e40af);
          color: white;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          overflow: hidden;
        }

        .promotion-banner > div:first-child > span {
          color: #fdba74;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .promotion-banner h2 {
          font-size: 30px;
          line-height: 1.3;
          margin: 13px 0;
        }

        .promotion-banner p {
          color: #cbd5e1;
          font-size: 12px;
        }

        .promotion-banner a {
          display: inline-block;
          background: #f97316;
          color: white;
          padding: 13px 20px;
          border-radius: 7px;
          margin-top: 15px;
          font-size: 11px;
          font-weight: bold;
        }

        .promotion-image {
          font-size: 110px;
          background: rgba(255,255,255,0.1);
          width: 170px;
          height: 170px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
        }

        /* FEATURED PRODUCTS */

        .featured-section {
          padding-top: 75px;
        }

        .featured-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .featured-card {
          background: white;
          border: 1px solid #edf0f5;
          border-radius: 12px;
          overflow: hidden;
          transition: 0.3s;
        }

        .featured-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 30px rgba(15,23,42,0.08);
        }

        .product-image-area {
          height: 190px;
          background: linear-gradient(145deg, #eff6ff, #dbeafe);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }

        .product-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: 0.3s;
        }

        .product-emoji {
          font-size: 75px;
          transition: 0.3s;
        }

        .featured-card:hover .product-emoji {
          transform: scale(1.12);
        }

        .featured-card:hover .product-image {
          transform: scale(1.08);
        }

        .product-badge {
          position: absolute;
          top: 13px;
          left: 13px;
          z-index: 2;
          background: #f97316;
          color: white;
          font-size: 9px;
          font-weight: bold;
          padding: 6px 9px;
          border-radius: 5px;
        }

        .product-information {
          padding: 18px;
        }

        .product-category {
          color: #94a3b8;
          font-size: 10px;
        }

        .product-information h3 {
          color: #172554;
          font-size: 14px;
          margin: 9px 0 13px;
        }

        .product-price {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 15px;
        }

        .product-price strong {
          color: #2563eb;
          font-size: 16px;
        }

        .product-price del {
          color: #94a3b8;
          font-size: 11px;
        }

        .product-button {
          display: block;
          text-align: center;
          background: #eff6ff;
          color: #2563eb;
          padding: 11px;
          border-radius: 7px;
          font-size: 11px;
          font-weight: bold;
          transition: 0.3s;
        }

        .product-button:hover {
          background: #2563eb;
          color: white;
        }

        /* BOTTOM CTA */

        .bottom-cta {
          text-align: center;
          padding: 60px 20px;
          background: #eff6ff;
        }

        .bottom-cta h2 {
          font-size: 28px;
          color: #172554;
        }

        .bottom-cta p {
          color: #64748b;
          font-size: 12px;
          margin-bottom: 25px;
        }

        .bottom-cta a {
          display: inline-block;
          padding: 14px 22px;
          background: #2563eb;
          color: white;
          border-radius: 7px;
          font-size: 12px;
          font-weight: bold;
        }

        .bottom-cta a:hover {
          background: #f97316;
        }

        /* FOOTER */

        .customer-footer {
          background: #101a35;
          padding: 40px 20px 20px;
          text-align: center;
          color: #cbd5e1;
        }

        .footer-brand {
          color: white;
          font-size: 25px;
          font-weight: bold;
        }

        .footer-brand span {
          color: #fb923c;
        }

        .customer-footer > p {
          font-size: 11px;
          margin: 12px 0 25px;
        }

        .footer-links {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 25px;
          margin-bottom: 25px;
        }

        .footer-links a {
          color: #cbd5e1;
          font-size: 11px;
        }

        .footer-links a:hover {
          color: #fb923c;
        }

        .footer-copyright {
          border-top: 1px solid rgba(255,255,255,0.1);
          padding-top: 20px;
          color: #64748b;
          font-size: 10px;
        }

        /* RESPONSIVE DESIGN */

        @media (max-width: 1000px) {

          .hero-section {
            padding: 55px 6%;
          }

          .hero-content h1 {
            font-size: 42px;
          }

          .hero-visual {
            transform: scale(0.85);
          }

          .category-grid,
          .featured-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .benefits-section {
            grid-template-columns: repeat(2, 1fr);
          }

        }

        @media (max-width: 700px) {

          .hero-section {
            flex-direction: column;
            align-items: flex-start;
          }

          .hero-content h1 {
            font-size: 39px;
          }

          .hero-visual {
            align-self: center;
            margin-top: 20px;
          }

          .promotion-banner {
            padding: 30px;
          }

          .promotion-image {
            display: none;
          }

          .categories-section,
          .featured-section {
            padding: 45px 6%;
          }

        }

        @media (max-width: 480px) {

          .hero-content h1 {
            font-size: 34px;
          }

          .hero-benefits {
            gap: 12px;
          }

          .benefits-section {
            grid-template-columns: 1fr;
          }

          .category-grid,
          .featured-grid {
            grid-template-columns: 1fr;
          }

          .section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .promotion-banner h2 {
            font-size: 25px;
          }

        }

      `}</style>
    </>
  );
}

export default HomePage;
