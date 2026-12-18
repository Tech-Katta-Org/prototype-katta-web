// useSideData: the two reads the right column of /problems and /home shares (FRONTEND.md 3.4, 3.7): the solved-by-difficulty summary and the activity calendar.
// Why two calls and not one per card: each card needs a slice of one of them, so a page makes exactly two requests however many cards it draws, and a failure of one leaves the other card working.
import { useMemo } from 'react'
import * as api from '../api.js'
import { useAsync } from '../hooks.js'
import { browserTimeZone } from '../profile/heatmap.js'

// `userId` null (signed out) makes no request at all: both answers are { data: null } at once, so the column shows its sign-in card instead of an error.
export const useSideData = (userId) => {
  // the browser's zone is read once: the API groups the days by it, so the squares are the reader's own days
  const tz = useMemo(() => browserTimeZone(), [])
  const stats = useAsync(() => (userId ? api.getProfileStats() : Promise.resolve(null)), [userId])
  const activity = useAsync(() => (userId ? api.getActivity({ tz }) : Promise.resolve(null)), [userId, tz])
  return { stats, activity }
}
