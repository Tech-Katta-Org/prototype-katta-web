// Why a slot: the bar, the menu and the pages ask it about accounts, and without an API it stays empty, so no account code is downloaded
export let account = null
export const setAccount = (value) => {
  account = value
}
