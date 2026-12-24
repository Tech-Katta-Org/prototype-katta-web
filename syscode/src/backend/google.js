// Why here and only on demand: Google's script is a request to a third party, made when the sign-in dialog opens and not before
const SRC = 'https://accounts.google.com/gsi/client'
let loading = null

// Why a failure is forgotten: "Try again" must really try again
export function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      loading = null
      script.remove()
      reject(new Error('Google sign-in could not be loaded'))
    }
    script.src = SRC
    script.async = true
    script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : fail())
    script.onerror = fail
    document.head.appendChild(script)
  })
  return loading
}
