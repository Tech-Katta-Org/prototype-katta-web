// Why: a drawing without words (the start page's strip, the learn tracks) only needs each part's model; the category finds the shared one
import { kindOf } from './kinds.js'

export const plain = () => (node) => ({ ...kindOf(node.component, node.category), title: '', sizes: '', serves: '' })
