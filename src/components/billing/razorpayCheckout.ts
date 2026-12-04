/** Loads Razorpay Checkout on demand and opens it for a subscription. Resolves null if the creator closes it. */
type Response = { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, handler: (data: { error?: { description?: string } }) => void) => void };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance } }

let loading: Promise<void> | null = null;
function loadScript() {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { loading = null; script.remove(); reject(new Error('Razorpay Checkout couldn’t load. Check your connection and try again.')); };
    document.head.appendChild(script);
  });
  return loading;
}

export async function openSubscriptionCheckout(input: { keyId: string; subscriptionId: string; description: string; name?: string; email?: string }) {
  await loadScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error('Razorpay Checkout couldn’t load. Try again.');
  return new Promise<Response | null>((resolve, reject) => {
    let failure: string | null = null;
    const checkout = new Razorpay({
      key: input.keyId,
      subscription_id: input.subscriptionId,
      name: 'Voxlae',
      description: input.description,
      image: `${window.location.origin}/icon.png`,
      prefill: { name: input.name || '', email: input.email || '' },
      theme: { color: '#19243a' },
      handler: (response: Response) => resolve(response),
      modal: { ondismiss: () => (failure ? reject(new Error(failure)) : resolve(null)) },
    });
    checkout.on('payment.failed', data => { failure = data.error?.description || 'The payment didn’t go through. You can try again.'; });
    checkout.open();
  });
}
