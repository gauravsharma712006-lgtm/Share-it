export default function ForgotPasswordPage({ onSubmit, onBack, message, sending }) {
  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Forgot password?</h1>
        <form onSubmit={onSubmit}>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <button type="submit" disabled={sending}>Send reset link</button>
        </form>
        <p role="status">{message}</p>
        <button type="button" onClick={onBack} disabled={sending}>Back to login</button>
      </section>
    </main>
  );
}
