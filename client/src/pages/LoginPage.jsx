export default function LoginPage({onSubmit , message , onForgotPassword }) { 

      return (

        <main className="login-page">
      <section className="login-card">
        <h1>Log in to ShareIt</h1>

        <form onSubmit={onSubmit}>
  <label>
    Email
    <input name="email" type="email" autoComplete="email" required />
  </label>

  <label>
    Password
    <input name="password" type="password" autoComplete="current-password" required />
  </label>

  <button type="submit">Log in</button>
    </form>   

<button type="button" onClick={onForgotPassword}>
  Forgot password?
</button>

        <p role="status">{message}</p>
      </section>
    </main>



      )
}