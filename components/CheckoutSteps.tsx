const STEPS = ['Bag', 'Delivery details', 'Secure payment', 'Confirmation'];

export function CheckoutSteps({ current }: { current: 0 | 1 | 2 | 3 }) {
  return (
    <ol className="steps" aria-label="Checkout progress">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined}>
          {s}
          {i < current && <span className="visually-hidden"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}
