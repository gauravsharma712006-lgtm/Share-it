export default function VerifyEmailPage({ onVerify, message }) {
  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Verify your email</h1>
        <button type="button" onClick={onVerify}>Verify email</button>
        <p role="status">{message}</p>
      </section>
    </main>
  );
}