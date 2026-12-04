import { useEffect, useState } from 'react';

import {
  sellerAccountApi,
  subscriptionPaymentApi
} from '../../services/api';

import { useAuth } from '../../context/AuthContext';

import {
  formatCurrency,
  normalizeCameroonPhone
} from '../../utils/currency';

import {
  ErrorMessage,
  Loading,
  PageTitle,
  SuccessMessage,
  StatusBadge
} from '../../components/common/Feedback';

const APPLICATION_KEY = 'shopease_seller_application';

const TERMINAL_PAYMENT_STATUSES = [
  'SUCCESSFUL',
  'FAILED',
  'CANCELLED'
];

const emptyForm = {
  businessName: '',
  businessEmail: '',
  businessPhone: '',
  businessRegistrationNumber: '',
  businessAddress: '',
  businessDescription: ''
};

export default function SellerApplyPage() {

  const { user, roles, refreshUser } = useAuth();

  const isSeller = roles.includes('SELLER');

  const [form, setForm] = useState({
    ...emptyForm,
    businessEmail: user?.email || '',
    businessPhone: user?.phoneNumber || ''
  });

  const [application, setApplication] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(APPLICATION_KEY) || 'null'
      );
    } catch {
      return null;
    }
  });

  const [applicationLoading, setApplicationLoading] = useState(true);

  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState('');

  const [phone, setPhone] = useState(
    user?.phoneNumber || ''
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [paymentInfo, setPaymentInfo] = useState(null);

  const canSubscribe =
    application?.status === 'APPROVED' || isSeller;

  // ============================================
  // LOAD SELLER DATA
  // ============================================

  useEffect(() => {

    let mounted = true;

    async function loadSellerData() {

      setApplicationLoading(true);

      // 1. Load seller application.

      try {

        const latestApplication =
          await sellerAccountApi.myApplication();

        if (mounted) {

          setApplication(latestApplication);

          localStorage.setItem(
            APPLICATION_KEY,
            JSON.stringify(latestApplication)
          );
        }

      } catch (e) {

        if (mounted) {

          if (
            e.message?.toLowerCase().includes(
              'not submitted a seller application'
            )
          ) {

            setApplication(null);

            localStorage.removeItem(APPLICATION_KEY);

          } else {

            console.error(
              'Unable to refresh seller application:',
              e
            );

            setError(
              'Unable to refresh your seller application status. Please check your connection and try again.'
            );
          }
        }
      }

      if (mounted) {
        setApplicationLoading(false);
      }

      // 2. Load subscription plans.

      try {

        const availablePlans =
          await sellerAccountApi.plans();

        if (mounted) {

          setPlans(
            Array.isArray(availablePlans)
              ? availablePlans
              : []
          );
        }

      } catch (e) {

        if (mounted) {
          setError(e.message);
        }
      }

      // 3. Load active subscription.

      try {

        const currentSubscription =
          await sellerAccountApi.subscription();

        if (mounted) {
          setSubscription(currentSubscription);
        }

      } catch {
        // No active subscription is normal.
      }
    }

    loadSellerData();

    return () => {
      mounted = false;
    };

  }, []);

  // ============================================
  // FORM HANDLING
  // ============================================

  function updateForm(event) {

    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  // ============================================
  // SUBMIT SELLER APPLICATION
  // ============================================

  async function apply(event) {

    event.preventDefault();

    setBusy(true);
    setError('');
    setSuccess('');

    try {

      const result = await sellerAccountApi.apply({

        ...form,

        businessPhone: normalizeCameroonPhone(
          form.businessPhone
        )

      });

      setApplication(result);

      localStorage.setItem(
        APPLICATION_KEY,
        JSON.stringify(result)
      );

      setSuccess(
        'Your seller application has been submitted. An administrator will review it.'
      );

    } catch (e) {

      setError(
        e.message || 'Unable to submit your application.'
      );

    } finally {

      setBusy(false);

    }
  }

  // ============================================
  // POLL PAYMENT STATUS
  // ============================================

  async function monitorPayment(initialPayment) {

    if (!initialPayment?.transactionReference) {

      setError(
        'Payment was created, but its transaction reference is missing. Please contact support before attempting another payment.'
      );

      return;
    }

    const deadline = Date.now() + 60000;

    let currentPayment = initialPayment;

    while (Date.now() < deadline) {

      if (
        TERMINAL_PAYMENT_STATUSES.includes(
          currentPayment.status
        )
      ) {
        break;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, 3500)
      );

      currentPayment =
        await subscriptionPaymentApi.status(
          initialPayment.transactionReference
        );

      setPaymentInfo(currentPayment);
    }

    // Payment succeeded.

    if (currentPayment.status === 'SUCCESSFUL') {

      setSuccess(
        'Payment confirmed! Your seller subscription is active.'
      );

      setError('');

      try {

        const current =
          await sellerAccountApi.subscription();

        setSubscription(current);

      } catch (e) {

        console.error(
          'Unable to refresh subscription:',
          e
        );
      }

      await refreshUser();

      return;
    }

    // Payment failed.

    if (
      ['FAILED', 'CANCELLED'].includes(
        currentPayment.status
      )
    ) {

      setError(
        currentPayment.failureReason ||
        `Payment ${currentPayment.status.toLowerCase()}. You can try again.`
      );

      return;
    }

    // Payment is still processing.

    setSuccess(
      'Your MTN MoMo payment is still processing. Please check your phone and approve the payment prompt. You can return here to check again.'
    );
  }

  // ============================================
  // SUBSCRIPTION AND MTN MOMO PAYMENT
  // ============================================

  async function subscribe(event) {

    event.preventDefault();

    if (!selectedPlan) {

      setError(
        'Please select a subscription plan.'
      );

      return;
    }

    if (!canSubscribe) {

      setError(
        'Your seller application must be approved before purchasing a subscription.'
      );

      return;
    }

    setBusy(true);
    setError('');
    setSuccess('');

    try {

      const normalizedPhone =
        normalizeCameroonPhone(phone);

      if (!normalizedPhone) {

        throw new Error(
          'Please enter a valid Cameroon phone number.'
        );
      }

      // 1. Create or retrieve the pending subscription.
      //
      // The backend now returns the existing pending
      // subscription when the seller selects the same plan.

      const pending =
        await sellerAccountApi.selectPlan(
          selectedPlan
        );

      if (!pending?.id) {

        throw new Error(
          'Unable to retrieve your subscription. Please try again.'
        );
      }

      // 2. Create or resume payment.
      //
      // The API generates an Idempotency-Key.
      // The backend returns an existing processing
      // transaction instead of initiating another charge.

      const payment =
        await subscriptionPaymentApi.create({

          subscriptionId: pending.id,

          paymentMethod: 'MTN_MOMO',

          phoneNumber: normalizedPhone

        });

      setPaymentInfo(payment);

      setSuccess(
        'MTN MoMo payment request is being processed. Check your phone and approve the payment prompt.'
      );

      // 3. Monitor the transaction.

      await monitorPayment(payment);

    } catch (e) {

      setError(
        e.message ||
        'Unable to process subscription payment.'
      );

    } finally {

      setBusy(false);

    }
  }

  // ============================================
  // PAGE
  // ============================================

  return (

    <main className="page-shell seller-apply-page">

      <PageTitle
        eyebrow="SELL WITH SHOPEASE"
        title="Start your seller journey"
        description="Apply to open a seller account, then choose a subscription after your application is approved."
      />

      <ErrorMessage>{error}</ErrorMessage>

      <SuccessMessage>{success}</SuccessMessage>

      <div className="two-column-layout">

        {/* SELLER APPLICATION */}

        <section className="panel">

          <h2>Seller application</h2>

          {applicationLoading ? (

            <Loading label="Checking your application status…" />

          ) : isSeller ? (

            <div className="notice notice-success">

              Your seller account is approved.

              Manage your store from the seller workspace.

            </div>

          ) : application ? (

            <>

              <div className="inline-between">

                <strong>
                  {application.businessName}
                </strong>

                <StatusBadge
                  value={
                    application.status || 'PENDING'
                  }
                />

              </div>

              <p className="muted">

                Application submitted{' '}

                {application.createdAt
                  ? new Date(
                      application.createdAt
                    ).toLocaleString()
                  : 'successfully'}.

              </p>

              {application.rejectionReason && (

                <ErrorMessage>
                  {application.rejectionReason}
                </ErrorMessage>

              )}

              {application.status === 'PENDING' && (

                <p className="muted">
                  Your application is awaiting administrator review.
                </p>

              )}

              {application.status === 'APPROVED' && (

                <div className="notice notice-success">

                  Congratulations! Your seller application has been approved.

                  You can now select a subscription plan.

                </div>

              )}

              {application.status === 'REJECTED' && (

                <p className="muted">
                  Your seller application was rejected. Contact ShopEase support for assistance.
                </p>

              )}

            </>

          ) : (

            <form
              className="form-grid"
              onSubmit={apply}
            >

              <label className="field">
                Business name

                <input
                  type="text"
                  name="businessName"
                  value={form.businessName}
                  onChange={updateForm}
                  required
                />
              </label>

              <label className="field">
                Business email

                <input
                  type="email"
                  name="businessEmail"
                  value={form.businessEmail}
                  onChange={updateForm}
                  required
                />
              </label>

              <label className="field">
                Business phone

                <input
                  type="tel"
                  name="businessPhone"
                  value={form.businessPhone}
                  onChange={updateForm}
                  required
                />
              </label>

              <label className="field">
                Business registration number (optional)

                <input
                  type="text"
                  name="businessRegistrationNumber"
                  value={form.businessRegistrationNumber}
                  onChange={updateForm}
                />
              </label>

              <label className="field">
                Business address

                <input
                  type="text"
                  name="businessAddress"
                  value={form.businessAddress}
                  onChange={updateForm}
                  required
                />
              </label>

              <label className="field field-full">
                Business description

                <textarea
                  name="businessDescription"
                  rows="4"
                  maxLength={2000}
                  value={form.businessDescription}
                  onChange={updateForm}
                  required
                />
              </label>

              <button
                className="button button-primary field-full"
                disabled={busy}
              >

                {busy
                  ? 'Submitting…'
                  : 'Submit seller application'}

              </button>

            </form>

          )}

        </section>

        {/* SELLER SUBSCRIPTION */}

        <section className="panel">

          <h2>Seller subscription</h2>

          {subscription ? (

            <div className="subscription-current">

              <div className="inline-between">

                <strong>
                  {subscription.planName}
                </strong>

                <StatusBadge
                  value={subscription.status}
                />

              </div>

              <p>
                Expires:{' '}
                {subscription.expiresAt
                  ? new Date(
                      subscription.expiresAt
                    ).toLocaleDateString()
                  : '—'}
              </p>

              <p>
                Product limit:{' '}
                {subscription.productLimit ?? 'Unlimited'}
              </p>

            </div>

          ) : (

            <>

              {application?.status === 'REJECTED' &&
                !isSeller && (

                  <ErrorMessage>
                    Your seller application was rejected. Contact support for assistance.
                  </ErrorMessage>

                )}

              <p className="muted">

                Choose a plan once your seller application has been approved.

                If you already have a pending subscription, selecting the same plan will resume it.

              </p>

              {plans.length === 0 ? (

                <Loading label="Loading subscription plans…" />

              ) : (

                <form onSubmit={subscribe}>

                  <div className="plan-list">

                    {plans.map((plan) => (

                      <label
                        className={`plan-card ${
                          selectedPlan === plan.id
                            ? 'selected'
                            : ''
                        }`}
                        key={plan.id}
                      >

                        <input
                          type="radio"
                          name="plan"
                          value={plan.id}
                          checked={
                            selectedPlan === plan.id
                          }
                          onChange={() =>
                            setSelectedPlan(plan.id)
                          }
                        />

                        <div>

                          <strong>
                            {plan.name}
                          </strong>

                          <p>
                            {plan.description}
                          </p>

                          <b>
                            {formatCurrency(
                              plan.priceXaf
                            )}
                          </b>

                          <small>

                            {plan.productLimit ?? 'Unlimited'} products

                            {' · '}

                            {plan.durationDays} days

                          </small>

                        </div>

                      </label>

                    ))}

                  </div>

                  <label className="field">

                    MTN MoMo phone number

                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(event) =>
                        setPhone(event.target.value)
                      }
                      placeholder="+2376XXXXXXXX"
                    />

                  </label>

                  <button
                    className="button button-primary full-width-button"
                    disabled={
                      busy ||
                      !selectedPlan ||
                      !canSubscribe
                    }
                  >

                    {busy
                      ? 'Checking payment…'
                      : 'Continue subscription with MTN MoMo'}

                  </button>

                  {!canSubscribe && (

                    <small className="muted">

                      Plan purchase becomes available after an administrator approves your seller application.

                    </small>

                  )}

                </form>

              )}

              {/* PAYMENT INFORMATION */}

              {paymentInfo && (

                <div className="payment-status-card">

                  <div className="inline-between">

                    <strong>
                      Payment status
                    </strong>

                    <StatusBadge
                      value={paymentInfo.status}
                    />

                  </div>

                  <p>
                    Reference: {paymentInfo.transactionReference}
                  </p>

                  <p>
                    Amount: {formatCurrency(
                      paymentInfo.amountXaf
                    )}
                  </p>

                  {paymentInfo.failureReason && (

                    <p className="muted">
                      {paymentInfo.failureReason}
                    </p>

                  )}

                </div>

              )}

            </>

          )}

        </section>

      </div>

      {/* INFORMATION PANEL */}

      <div className="panel info-panel">

        <strong>Before you apply</strong>

        <p>

          Use accurate business information.

          Your products will remain unpublished until administrator review.

          Seller product creation and inventory management require an approved account and an active subscription.

        </p>

      </div>

    </main>

  );
}