export default function SignupPage({ onSubmit, message }) {
  return (
    <main className="login-page">
      <section className="login-card">
        <h1>Create your ShareIt account</h1>

        <form onSubmit={onSubmit}>
          <label>
            Username
            <input name="username" autoComplete="username" required />
          </label>

          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>

          <label>
            Password
            <input name="password" type="password" autoComplete="new-password" required />
          </label>

          <button type="submit">Create account</button>
        </form>

        <p role="status">{message}</p>
      </section>
    </main>
  );
}