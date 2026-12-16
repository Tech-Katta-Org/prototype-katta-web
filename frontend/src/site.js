// site: the /v1/site answer (name, tagline, nav, counts) shared by the header and the home page, fetched once per page load
import { createContext, useContext } from 'react'

export const SiteContext = createContext({ data: null, error: null, loading: true })
export const useSite = () => useContext(SiteContext)
