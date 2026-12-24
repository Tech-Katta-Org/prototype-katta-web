// Why: tabs share one cookie. When another tab signs in as somebody else, this one must stop, or it would save this person's drawing into that account.
export function watchOtherTabs(id, end, channel = new BroadcastChannel('syscode:account')) {
  channel.onmessage = ({ data }) => id && data !== id && end()
  channel.postMessage(id)
  return channel
}
