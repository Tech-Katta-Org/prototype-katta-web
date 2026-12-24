// Why one door (31-SYSCODE-PLAN.md section 6.1): pages use only these functions, so connecting to the API means writing remote.js and choosing it here
export * from './local.js'
export { BackendError } from './error.js'
