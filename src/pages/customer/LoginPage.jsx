import { useState } from "react";
import { authApi } from "../../services/api";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await authApi.login(formData);

      localStorage.setItem(
        "shopease_user",
        JSON.stringify(result.user || {})
      );

      const profile = await refreshUser();

      const roles = (profile?.roles || []).map((role) =>
        String(role).replace(/^ROLE_/, "")
      );

      // Admin redirect
      if (roles.includes("ADMIN") || roles.includes("SUPER_ADMIN")) {
        navigate("/admin/dashboard", { replace: true });
        return;
      }

      // Seller redirect
      if (roles.includes("SELLER")) {
        navigate("/seller/dashboard", { replace: true });
        return;
      }

      // Customer redirect:
      // Return the customer to the page they originally requested.
      const previousPage = location.state?.from;

      if (previousPage?.pathname) {
        navigate(
          {
            pathname: previousPage.pathname,
            search: previousPage.search || "",
            hash: previousPage.hash || "",
          },
          { replace: true }
        );
      } else {
        // Normal customer login
        navigate("/", { replace: true });
      }

    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-container">

        <div className="login-brand-panel">
          <Link to="/" className="login-logo">
            Shop<span>Ease</span>
          </Link>

          <div className="login-brand-content">
            <span className="login-eyebrow">WELCOME BACK</span>

            <h1>
              Your favourite products are just a click away.
            </h1>

            <p>
              Sign in to continue shopping, manage your orders,
              and enjoy a smoother shopping experience.
            </p>

            <div className="login-benefits">
              <div>✓ Easy shopping experience</div>
              <div>✓ Manage your orders</div>
              <div>✓ Keep track of your cart</div>
            </div>
          </div>

          <div className="login-decoration">
            🛍️
          </div>

          <p className="login-brand-footer">
            Shop smart. Shop with ShopEase.
          </p>
        </div>

        <div className="login-form-panel">

          <div className="login-mobile-logo">
            <Link to="/">
              Shop<span>Ease</span>
            </Link>
          </div>

          <div className="login-form-heading">
            <span>YOUR ACCOUNT</span>
            <h2>Welcome Back!</h2>
            <p>Enter your details to access your account.</p>
          </div>

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <div className="login-input-group">
              <label htmlFor="email">Email Address</label>

              <input
                id="email"
                type="email"
                name="email"
                placeholder="example@email.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="login-input-group">
              <label htmlFor="password">Password</label>

              <input
                id="password"
                type="password"
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="login-form-options">
              <label className="remember-option">
                <input type="checkbox" />
                Remember me
              </label>

              <Link to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign In →"}
            </button>

          </form>

          <div className="login-register">
            Don't have an account?
            <Link to="/register"> Create Account</Link>
          </div>

          <div className="login-security">
            🔒 Your account information is protected.
          </div>

        </div>
      </section>

      <style>{`

        .login-page {
          min-height: 100vh;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 45px 20px;
          font-family: Arial, sans-serif;
        }

        .login-container {
          width: 100%;
          max-width: 1050px;
          min-height: 620px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: white;
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(15,23,42,0.12);
        }

        .login-brand-panel {
          position: relative;
          overflow: hidden;
          padding: 45px;
          background: linear-gradient(
            145deg,
            #101a35,
            #172554,
            #1d4ed8
          );
          color: white;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .login-logo,
        .login-mobile-logo a {
          color: white;
          text-decoration: none;
          font-size: 25px;
          font-weight: bold;
        }

        .login-logo span,
        .login-mobile-logo span {
          color: #fb923c;
        }

        .login-brand-content {
          position: relative;
          z-index: 2;
        }

        .login-eyebrow {
          color: #fdba74;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .login-brand-content h1 {
          max-width: 400px;
          font-size: 35px;
          line-height: 1.3;
          margin: 20px 0;
        }

        .login-brand-content p {
          max-width: 390px;
          color: #cbd5e1;
          font-size: 13px;
          line-height: 1.9;
        }

        .login-benefits {
          margin-top: 35px;
          display: grid;
          gap: 17px;
          font-size: 12px;
          color: #e2e8f0;
        }

        .login-decoration {
          position: absolute;
          right: -30px;
          bottom: 100px;
          font-size: 170px;
          opacity: 0.09;
          transform: rotate(-15deg);
        }

        .login-brand-footer {
          color: #94a3b8;
          font-size: 11px;
        }

        .login-form-panel {
          padding: 65px 55px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .login-mobile-logo {
          display: none;
        }

        .login-form-heading > span {
          color: #f97316;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .login-form-heading h2 {
          color: #172554;
          font-size: 30px;
          margin: 12px 0;
        }

        .login-form-heading p {
          color: #64748b;
          font-size: 12px;
          margin-bottom: 35px;
        }

        .login-error {
          padding: 12px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          border-radius: 7px;
          font-size: 11px;
          margin-bottom: 20px;
        }

        .login-input-group {
          margin-bottom: 23px;
        }

        .login-input-group label {
          display: block;
          color: #334155;
          font-size: 11px;
          font-weight: bold;
          margin-bottom: 9px;
        }

        .login-input-group input {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border: 1px solid #e2e8f0;
          border-radius: 7px;
          outline: none;
          font-size: 12px;
          transition: 0.3s;
        }

        .login-input-group input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
        }

        .login-form-options {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 5px 0 27px;
          gap: 10px;
        }

        .remember-option {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #64748b;
          font-size: 10px;
        }

        .login-form-options a {
          color: #2563eb;
          font-size: 10px;
          text-decoration: none;
          font-weight: bold;
        }

        .login-submit {
          width: 100%;
          border: none;
          padding: 16px;
          border-radius: 7px;
          background: linear-gradient(90deg,#1d4ed8,#2563eb);
          color: white;
          font-weight: bold;
          font-size: 12px;
          cursor: pointer;
          transition: 0.3s;
        }

        .login-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
          transform: none;
        }

        .login-submit:hover:not(:disabled) {
          background: #f97316;
          transform: translateY(-2px);
          box-shadow: 0 8px 18px rgba(37,99,235,0.2);
        }

        .login-register {
          text-align: center;
          color: #64748b;
          font-size: 11px;
          margin-top: 28px;
        }

        .login-register a {
          color: #2563eb;
          text-decoration: none;
          font-weight: bold;
        }

        .login-security {
          text-align: center;
          color: #94a3b8;
          font-size: 10px;
          margin-top: 35px;
          padding-top: 20px;
          border-top: 1px solid #f1f5f9;
        }

        @media(max-width: 800px) {
          .login-container {
            grid-template-columns: 1fr;
            max-width: 520px;
          }

          .login-brand-panel {
            display: none;
          }

          .login-form-panel {
            padding: 45px 35px;
          }

          .login-mobile-logo {
            display: block;
            margin-bottom: 40px;
          }

          .login-mobile-logo a {
            color: #172554;
          }
        }

        @media(max-width: 480px) {
          .login-page {
            padding: 15px;
          }

          .login-form-panel {
            padding: 35px 22px;
          }

          .login-form-heading h2 {
            font-size: 25px;
          }
        }

      `}</style>
    </div>
  );
}

export default LoginPage;