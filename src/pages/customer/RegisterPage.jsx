import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../../services/api";
import { normalizeCameroonPhone } from "../../utils/currency";

function RegisterPage() {
  const navigate = useNavigate();
  const [success, setSuccess] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(""); setSuccess("");
    if (formData.password !== formData.confirmPassword) { setError("Your passwords do not match."); return; }
    if (formData.password.length < 12) { setError("Password must contain at least 12 characters, including uppercase, lowercase, a number and a special character."); return; }
    setIsSubmitting(true);
    try {
      await authApi.register({ firstName: formData.firstName.trim(), lastName: formData.lastName.trim(), email: formData.email.trim(), phoneNumber: normalizeCameroonPhone(formData.phone.trim()), password: formData.password });
      setVerificationPending(true);
      setSuccess("Account created. Enter the six-digit code sent to your email to activate your account.");
    } catch (err) { setError(err.message || "Registration failed."); }
    finally { setIsSubmitting(false); }
  }

  async function handleVerifyEmail(event) {
    event.preventDefault(); setError("");
    try { await authApi.verifyEmail({ email: formData.email.trim(), code: verificationCode }); setSuccess("Email verified successfully. You can now sign in."); setVerificationPending(false); setTimeout(() => navigate("/login"), 1400); }
    catch (err) { setError(err.message || "Email verification failed. Check the code."); }
  }

  return (
    <>
      <div className="register-page">

        {/* Decorative background */}
        <div className="background-circle circle-one"></div>
        <div className="background-circle circle-two"></div>

        <div className="register-wrapper">

          {/* Left information section */}
          <div className="register-intro">

            <div className="brand">
              <span className="brand-icon">S</span>
              <span>Shop<span className="brand-highlight">Ease</span></span>
            </div>

            <div className="intro-content">
              <span className="intro-label">WELCOME TO SHOPEASE</span>

              <h1>
                Shopping made
                <span> simple and enjoyable.</span>
              </h1>

              <p>
                Discover amazing products, enjoy a smooth shopping
                experience and get everything you need in one place.
              </p>

              <div className="benefit-list">
                <div className="benefit">
                  <span>✓</span>
                  <p>Discover amazing products</p>
                </div>

                <div className="benefit">
                  <span>✓</span>
                  <p>Enjoy a seamless shopping experience</p>
                </div>

                <div className="benefit">
                  <span>✓</span>
                  <p>Manage all your orders in one place</p>
                </div>
              </div>
            </div>

            <div className="intro-footer">
              Your shopping experience starts here.
            </div>

          </div>

          {/* Registration form */}
          <div className="register-form-section">

            <div className="form-heading">
              <span className="form-label">CREATE YOUR ACCOUNT</span>

              <h2>Get Started</h2>

              <p>
                Create an account to start exploring ShopEase.
              </p>
            </div>

            {success && <div className="success-message">{success}</div>}
            {verificationPending && <form onSubmit={handleVerifyEmail} className="email-verification-form"><label htmlFor="verificationCode">Email verification code</label><input id="verificationCode" value={verificationCode} onChange={e=>setVerificationCode(e.target.value)} inputMode="numeric" maxLength={6} pattern="[0-9]{6}" placeholder="123456" required /><button type="submit">Verify email</button><button type="button" onClick={()=>authApi.sendVerificationCode(formData.email.trim()).then(()=>setSuccess("A new verification code has been sent if your account requires verification.")).catch(e=>setError(e.message))}>Resend code</button></form>}
            {error && (
              <div className="error-message">
                <span>!</span>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              <div className="input-row">

                <div className="form-group">
                  <label htmlFor="firstName">First Name</label>

                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={handleChange}
                    autoComplete="given-name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="lastName">Last Name</label>

                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={handleChange}
                    autoComplete="family-name"
                    required
                  />
                </div>

              </div>

              <div className="form-group">
                <label htmlFor="email">Email Address</label>

                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="example@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>

                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>

                <input
                  type="password"
                  id="password"
                  name="password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={72}
                  pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,72}"
                  title="Use 12–72 characters with uppercase, lowercase, a number and a special character."
                />

                <small>Use at least 12 characters, including uppercase, lowercase, a number and a special character.</small>
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>

                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="Enter your password again"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button type="submit" className="register-button">
                Create Account
                <span>→</span>
              </button>

            </form>

            <div className="login-section">
              Already have an account?
              <Link to="/login"> Sign In</Link>
            </div>

            <div className="form-bottom">
              By creating an account, you agree to our
              <span> Terms of Service</span>.
            </div>

          </div>

        </div>
      </div>

      <style>{`

        * {
          box-sizing: border-box;
        }

        .register-page {
          min-height: calc(100vh - 70px);
          padding: 55px 25px;
          background: #f1f5fb;
          display: flex;
          justify-content: center;
          align-items: center;
          position: relative;
          overflow: hidden;
          font-family: Arial, sans-serif;
        }

        .background-circle {
          position: absolute;
          border-radius: 50%;
          filter: blur(2px);
          pointer-events: none;
        }

        .circle-one {
          width: 350px;
          height: 350px;
          background: rgba(37, 99, 235, 0.09);
          top: -120px;
          right: -100px;
        }

        .circle-two {
          width: 300px;
          height: 300px;
          background: rgba(249, 115, 22, 0.08);
          bottom: -100px;
          left: -100px;
        }

        .register-wrapper {
          width: 100%;
          max-width: 1050px;
          min-height: 650px;
          display: grid;
          grid-template-columns: 0.9fr 1.1fr;
          background: white;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(15, 23, 42, 0.12);
          position: relative;
          z-index: 1;
        }

        /* LEFT SECTION */

        .register-intro {
          background: linear-gradient(
            145deg,
            #0f172a,
            #172554,
            #1d4ed8
          );

          color: white;
          padding: 45px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          overflow: hidden;
        }

        .register-intro::after {
          content: "";
          position: absolute;
          width: 300px;
          height: 300px;
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 50%;
          bottom: -130px;
          right: -100px;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 25px;
          font-weight: 800;
          letter-spacing: -1px;
        }

        .brand-icon {
          width: 42px;
          height: 42px;
          background: #f97316;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 23px;
          color: white;
        }

        .brand-highlight {
          color: #fb923c;
        }

        .intro-content {
          margin-top: 50px;
        }

        .intro-label {
          color: #fdba74;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .intro-content h1 {
          font-size: 39px;
          line-height: 1.2;
          margin: 18px 0;
          letter-spacing: -1.5px;
        }

        .intro-content h1 span {
          color: #fb923c;
        }

        .intro-content > p {
          color: #cbd5e1;
          font-size: 14px;
          line-height: 1.9;
          max-width: 350px;
        }

        .benefit-list {
          margin-top: 35px;
        }

        .benefit {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 17px;
        }

        .benefit span {
          width: 23px;
          height: 23px;
          border-radius: 50%;
          background: rgba(249, 115, 22, 0.2);
          color: #fb923c;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
        }

        .benefit p {
          font-size: 13px;
          color: #e2e8f0;
          margin: 0;
        }

        .intro-footer {
          color: #94a3b8;
          font-size: 12px;
          margin-top: 35px;
        }

        /* RIGHT SECTION */

        .register-form-section {
          padding: 45px 55px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .form-heading {
          margin-bottom: 25px;
        }

        .form-label {
          color: #f97316;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .form-heading h2 {
          color: #0f172a;
          font-size: 32px;
          margin: 10px 0;
          letter-spacing: -1px;
        }

        .form-heading p {
          color: #64748b;
          font-size: 13px;
        }

        .input-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }

        .form-group {
          margin-bottom: 17px;
        }

        .form-group label {
          display: block;
          font-size: 12px;
          font-weight: 700;
          color: #334155;
          margin-bottom: 8px;
        }

        .form-group input {
          width: 100%;
          height: 46px;
          padding: 0 13px;
          border: 1px solid #dbe3ef;
          border-radius: 8px;
          background: #f8fafc;
          color: #0f172a;
          font-size: 13px;
          outline: none;
          transition: all 0.25s ease;
        }

        .form-group input::placeholder {
          color: #94a3b8;
        }

        .form-group input:focus {
          border-color: #2563eb;
          background: white;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .form-group small {
          display: block;
          color: #94a3b8;
          font-size: 10px;
          margin-top: 6px;
        }

        /* BUTTON */

        .register-button {
          width: 100%;
          height: 49px;
          border: none;
          border-radius: 8px;
          background: linear-gradient(90deg, #1d4ed8, #2563eb);
          color: white;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-top: 8px;
          transition: all 0.3s ease;
          box-shadow: 0 5px 15px rgba(37, 99, 235, 0.2);
        }

        .register-button span {
          font-size: 20px;
          transition: transform 0.3s ease;
        }

        .register-button:hover {
          background: #f97316;
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(249, 115, 22, 0.25);
        }

        .register-button:hover span {
          transform: translateX(5px);
        }

        /* LOGIN AND FOOTER */

        .login-section {
          text-align: center;
          color: #64748b;
          font-size: 13px;
          margin-top: 23px;
        }

        .login-section a {
          color: #2563eb;
          font-weight: 700;
          text-decoration: none;
        }

        .login-section a:hover {
          color: #f97316;
        }

        .form-bottom {
          text-align: center;
          color: #94a3b8;
          font-size: 10px;
          margin-top: 25px;
        }

        .form-bottom span {
          color: #2563eb;
          font-weight: 700;
        }

        /* ERROR MESSAGE */

        .error-message {
          background: #fff1f2;
          color: #be123c;
          border: 1px solid #fecdd3;
          border-radius: 8px;
          padding: 12px;
          font-size: 12px;
          margin-bottom: 18px;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .error-message span {
          background: #be123c;
          color: white;
          width: 19px;
          height: 19px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
        }

        /* RESPONSIVE DESIGN */

        @media (max-width: 850px) {
          .register-wrapper {
            max-width: 600px;
            grid-template-columns: 1fr;
          }

          .register-intro {
            padding: 35px;
          }

          .intro-content {
            margin-top: 35px;
          }

          .intro-content h1 {
            font-size: 32px;
          }

          .intro-footer {
            margin-top: 25px;
          }

          .register-form-section {
            padding: 40px 35px;
          }
        }

        @media (max-width: 480px) {
          .register-page {
            padding: 20px 12px;
          }

          .register-intro {
            padding: 28px;
          }

          .register-form-section {
            padding: 30px 22px;
          }

          .input-row {
            grid-template-columns: 1fr;
            gap: 0;
          }

          .intro-content h1 {
            font-size: 29px;
          }

          .form-heading h2 {
            font-size: 27px;
          }
        }

      `}</style>
    </>
  );
}

export default RegisterPage;