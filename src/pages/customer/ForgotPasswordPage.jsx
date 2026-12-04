import { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../../services/api";

function ForgotPasswordPage() {
  const [step, setStep] = useState(1);

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  // STEP 1: REQUEST VERIFICATION CODE

  const handleSendCode = async (e) => {
    e.preventDefault(); setError(""); setSuccess("");
    try { await authApi.requestPasswordReset(email.trim()); setSuccess("If an account exists for this email, a reset code will be sent."); setStep(2); }
    catch (err) { setError(err.message || "Unable to request a reset code."); }
  };

  // STEP 2: VERIFY CODE

  const handleVerifyCode = (e) => {
    e.preventDefault(); setError("");
    if (!/^\d{6}$/.test(code)) { setError("Please enter a valid six-digit verification code."); return; }
    setStep(3); setSuccess("");
  };

  // STEP 3: RESET PASSWORD

  const handleResetPassword = async (e) => {
    e.preventDefault(); setError("");
    if (password.length < 12) { setError("Password must contain at least 12 characters."); return; }
    if (password !== confirmPassword) { setError("Your passwords do not match."); return; }N
    try { await authApi.resetPassword({ email: email.trim(), code, newPassword: password }); setSuccess("Your password has been reset successfully. You can now sign in."); }
    catch (err) { setError(err.message || "Password reset failed. Check your code and try again."); }
  };

  const handleResendCode = async () => {
    setCode(""); setError("");
    try { await authApi.requestPasswordReset(email.trim()); setSuccess("If an account exists for this email, a new code will be sent."); }
    catch (err) { setError(err.message || "Unable to resend code."); }
  };

  return (
    <div className="forgot-page">

      <div className="forgot-card">

        {/* LEFT BRAND PANEL */}

        <section className="forgot-brand">

          <Link to="/" className="forgot-logo">
            Shop<span>Ease</span>
          </Link>

          <div className="forgot-brand-content">

            <div className="forgot-brand-icon">
              🔐
            </div>

            <span className="forgot-brand-label">
              ACCOUNT SECURITY
            </span>

            <h1>
              Your account security matters to us.
            </h1>

            <p>
              Follow a simple verification process to securely
              regain access to your ShopEase account.
            </p>

            <div className="forgot-security-list">
              <div>✓ Email verification</div>
              <div>✓ Secure password reset</div>
              <div>✓ Protected account access</div>
            </div>

          </div>

          <div className="forgot-brand-footer">
            Shop smart. Shop with ShopEase.
          </div>

        </section>


        {/* RIGHT FORM PANEL */}

        <section className="forgot-form-panel">

          <Link to="/" className="forgot-mobile-logo">
            Shop<span>Ease</span>
          </Link>

          {/* PROGRESS INDICATOR */}

          <div className="forgot-progress">

            {[1, 2, 3].map((number) => (

              <div className="progress-step" key={number}>

                <div
                  className={`progress-circle ${
                    step >= number ? "active" : ""
                  }`}
                >
                  {step > number ? "✓" : number}
                </div>

                {number !== 3 && (
                  <div
                    className={`progress-line ${
                      step > number ? "completed" : ""
                    }`}
                  />
                )}

              </div>

            ))}

          </div>

          <div className="forgot-step-labels">
            <span>Email</span>
            <span>Verify</span>
            <span>Reset</span>
          </div>


          {/* ERROR MESSAGE */}

          {error && (
            <div className="forgot-error">
              ⚠ {error}
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {success && (
            <div className="forgot-success">
              ✓ {success}
            </div>
          )}


          {/* STEP 1: EMAIL */}

          {step === 1 && (

            <div className="forgot-step-content">

              <div className="forgot-icon">📧</div>

              <span className="forgot-small-label">
                PASSWORD RECOVERY
              </span>

              <h2>Forgot Password?</h2>

              <p>
                Don't worry! Enter the email address associated
                with your account and we'll help you reset your password.
              </p>

              <form onSubmit={handleSendCode}>

                <label htmlFor="reset-email">
                  Email Address
                </label>

                <input
                  id="reset-email"
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <button type="submit" className="forgot-submit">
                  Send Verification Code →
                </button>

              </form>

            </div>

          )}


          {/* STEP 2: VERIFY EMAIL */}

          {step === 2 && (

            <div className="forgot-step-content">

              <div className="forgot-icon">✉️</div>

              <span className="forgot-small-label">
                EMAIL VERIFICATION
              </span>

              <h2>Check Your Email</h2>

              <p>
                If an account exists for <strong>{email}</strong>,
                you'll receive a six-digit verification code.
              </p>

              <form onSubmit={handleVerifyCode}>

                <label htmlFor="verification-code">
                  Verification Code
                </label>

                <input
                  id="verification-code"
                  className="verification-input"
                  type="text"
                  inputMode="numeric"
                  maxLength="6"
                  placeholder="000000"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  required
                />

                <button type="submit" className="forgot-submit">
                  Verify Code →
                </button>

              </form>

              <div className="resend-code">

                Didn't receive the code?

                <button onClick={handleResendCode}>
                  Resend Code
                </button>

              </div>

              <button
                className="back-button"
                onClick={() => {
                  setStep(1);
                  setCode("");
                  setError("");
                  setSuccess("");
                }}
              >
                ← Change Email Address
              </button>

            </div>

          )}


          {/* STEP 3: NEW PASSWORD */}

          {step === 3 && (

            <div className="forgot-step-content">

              <div className="forgot-icon">🔑</div>

              <span className="forgot-small-label">
                CREATE NEW PASSWORD
              </span>

              <h2>Reset Your Password</h2>

              <p>
                Your email verification step is complete.
                Create a strong new password for your account.
              </p>

              <form onSubmit={handleResetPassword}>

                <label htmlFor="new-password">
                  New Password
                </label>

                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <label htmlFor="confirm-password">
                  Confirm New Password
                </label>

                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Confirm your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />

                <label className="show-password">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                  />
                  Show passwords
                </label>

                <div className="password-hint">
                  Your password must contain at least 8 characters.
                </div>

                <button type="submit" className="forgot-submit">
                  Reset Password →
                </button>

              </form>

              {success && (
                <Link to="/login" className="return-login">
                  Continue to Login →
                </Link>
              )}

            </div>

          )}

          <div className="forgot-bottom">
            Remember your password?

            <Link to="/login"> Sign In</Link>
          </div>

        </section>

      </div>


      <style>{`

        .forgot-page {
          min-height: 100vh;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 45px 20px;
          font-family: Arial, sans-serif;
        }

        .forgot-card {
          width: 100%;
          max-width: 1050px;
          min-height: 650px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: white;
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(15,23,42,0.12);
        }

        /* BRAND PANEL */

        .forgot-brand {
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
          position: relative;
          overflow: hidden;
        }

        .forgot-logo,
        .forgot-mobile-logo {
          font-size: 25px;
          font-weight: bold;
          color: white;
          text-decoration: none;
        }

        .forgot-logo span,
        .forgot-mobile-logo span {
          color: #fb923c;
        }

        .forgot-brand-content {
          position: relative;
          z-index: 1;
        }

        .forgot-brand-icon {
          font-size: 65px;
          margin-bottom: 25px;
        }

        .forgot-brand-label {
          color: #fdba74;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .forgot-brand-content h1 {
          font-size: 34px;
          line-height: 1.4;
          margin: 18px 0;
          max-width: 390px;
        }

        .forgot-brand-content p {
          color: #cbd5e1;
          font-size: 13px;
          line-height: 1.9;
          max-width: 390px;
        }

        .forgot-security-list {
          margin-top: 35px;
          display: grid;
          gap: 17px;
          color: #e2e8f0;
          font-size: 12px;
        }

        .forgot-brand-footer {
          color: #94a3b8;
          font-size: 11px;
        }

        /* FORM PANEL */

        .forgot-form-panel {
          padding: 55px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .forgot-mobile-logo {
          display: none;
        }

        /* PROGRESS */

        .forgot-progress {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 10px;
        }

        .progress-step {
          display: flex;
          align-items: center;
        }

        .progress-circle {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #e2e8f0;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: bold;
          transition: 0.3s;
        }

        .progress-circle.active {
          background: #2563eb;
          color: white;
          box-shadow: 0 0 0 5px #dbeafe;
        }

        .progress-line {
          width: 65px;
          height: 3px;
          background: #e2e8f0;
        }

        .progress-line.completed {
          background: #2563eb;
        }

        .forgot-step-labels {
          display: flex;
          justify-content: space-between;
          width: 235px;
          margin: 10px auto 35px;
          color: #94a3b8;
          font-size: 10px;
        }

        /* STEP CONTENT */

        .forgot-step-content {
          width: 100%;
        }

        .forgot-icon {
          width: 65px;
          height: 65px;
          border-radius: 15px;
          background: #eff6ff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 30px;
          margin-bottom: 22px;
        }

        .forgot-small-label {
          color: #f97316;
          font-size: 10px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .forgot-step-content h2 {
          color: #172554;
          font-size: 29px;
          margin: 12px 0;
        }

        .forgot-step-content > p {
          color: #64748b;
          font-size: 12px;
          line-height: 1.8;
          margin-bottom: 28px;
        }

        .forgot-step-content > p strong {
          color: #2563eb;
          word-break: break-word;
        }

        .forgot-step-content form label {
          display: block;
          color: #334155;
          font-size: 11px;
          font-weight: bold;
          margin: 18px 0 9px;
        }

        .forgot-step-content form input:not([type="checkbox"]) {
          width: 100%;
          box-sizing: border-box;
          padding: 15px;
          border: 1px solid #e2e8f0;
          border-radius: 7px;
          outline: none;
          font-size: 12px;
          transition: 0.3s;
        }

        .forgot-step-content form input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
        }

        .verification-input {
          text-align: center;
          font-size: 25px !important;
          letter-spacing: 10px;
          font-weight: bold;
          color: #172554;
        }

        .forgot-submit {
          width: 100%;
          margin-top: 25px;
          padding: 16px;
          border: none;
          border-radius: 7px;
          background: linear-gradient(90deg,#1d4ed8,#2563eb);
          color: white;
          font-size: 12px;
          font-weight: bold;
          cursor: pointer;
          transition: 0.3s;
        }

        .forgot-submit:hover {
          background: #f97316;
          transform: translateY(-2px);
        }

        /* MESSAGES */

        .forgot-error,
        .forgot-success {
          padding: 12px;
          border-radius: 7px;
          font-size: 11px;
          margin-bottom: 18px;
          line-height: 1.6;
        }

        .forgot-error {
          background: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
        }

        .forgot-success {
          background: #f0fdf4;
          color: #15803d;
          border: 1px solid #bbf7d0;
        }

        /* RESEND */

        .resend-code {
          margin-top: 25px;
          text-align: center;
          color: #64748b;
          font-size: 11px;
        }

        .resend-code button {
          display: block;
          margin: 10px auto;
          background: transparent;
          border: none;
          color: #2563eb;
          font-size: 11px;
          font-weight: bold;
          cursor: pointer;
        }

        .back-button {
          background: transparent;
          border: none;
          color: #64748b;
          font-size: 11px;
          cursor: pointer;
          margin-top: 10px;
        }

        .show-password {
          display: flex !important;
          align-items: center;
          gap: 7px;
          font-weight: normal !important;
        }

        .password-hint {
          color: #94a3b8;
          font-size: 10px;
          margin-top: 12px;
        }

        .return-login {
          display: block;
          text-align: center;
          margin-top: 20px;
          color: #2563eb;
          text-decoration: none;
          font-size: 12px;
          font-weight: bold;
        }

        .forgot-bottom {
          border-top: 1px solid #f1f5f9;
          margin-top: 35px;
          padding-top: 20px;
          text-align: center;
          color: #64748b;
          font-size: 11px;
        }

        .forgot-bottom a {
          color: #2563eb;
          text-decoration: none;
          font-weight: bold;
        }

        /* RESPONSIVE */

        @media(max-width: 800px) {
          .forgot-card {
            grid-template-columns: 1fr;
            max-width: 520px;
          }

          .forgot-brand {
            display: none;
          }

          .forgot-form-panel {
            padding: 45px 35px;
          }

          .forgot-mobile-logo {
            display: block;
            color: #172554;
            margin-bottom: 35px;
          }

          .forgot-mobile-logo span {
            color: #f97316;
          }
        }

        @media(max-width: 480px) {
          .forgot-page {
            padding: 15px;
          }

          .forgot-form-panel {
            padding: 30px 22px;
          }

          .forgot-step-content h2 {
            font-size: 25px;
          }

          .progress-line {
            width: 45px;
          }
        }

      `}</style>

    </div>
  );
}

export default ForgotPasswordPage;