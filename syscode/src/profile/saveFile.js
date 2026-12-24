// Why apart: the profile's buttons and the delete dialog both hand the reader a file
import { localDate } from '../dates.js'

// Why a link made on the spot: the browser saves a file only from a link with a download name
export function saveFile(text, what) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = `syscode-${what}-${localDate()}.json`
  link.click()
  // Why later: some browsers read the link only after the click has ended
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
