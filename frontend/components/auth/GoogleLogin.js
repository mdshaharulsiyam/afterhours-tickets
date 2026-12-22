const messages = {
  blocked: 'This account has been blocked.',
  cancelled: 'Google sign-in was cancelled. You can try again.',
  expired: 'This sign-in attempt expired. Please try again.',
  existing: 'This email already has a password account. Log in with your password.',
  invalid: 'Google could not verify your account. Please try again.',
  unavailable: 'Google sign-in is unavailable. Try email or sign in later.'
}

export default function GoogleLogin({ next, result }) {
  const query = typeof next === 'string' ? '?next=' + encodeURIComponent(next) : ''
  return (
    <>
      <a className="google-login" href={'/api/auth/google' + query}>
        <img src="/sign-in-google.svg" width="180" height="40" alt="Sign in with Google" />
      </a>
      {Object.hasOwn(messages, result) && (
        <p role="alert" className="error">
          {messages[result]}
        </p>
      )}
    </>
  )
}
