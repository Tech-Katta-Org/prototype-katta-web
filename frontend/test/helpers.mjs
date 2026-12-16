// helpers shared by the tests: where the API checkout is, and a small component catalog that needs no API at all
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildCatalog } from '../src/canvas/catalog.js'

const here = path.dirname(fileURLToPath(import.meta.url))
// the same default as the harness: a sibling checkout of prototype-katta-api
export const API_DIR = path.resolve(process.env.API_DIR || path.join(here, '../../../prototype-katta-api'))
export const hasApi = existsSync(path.join(API_DIR, 'backend/models/Canvas.js'))
export const skipNoApi = hasApi ? false : `API_DIR is not set to a prototype-katta-api checkout (looked in ${API_DIR}); skipping`

// A tiny catalog with one of each kind of setting, so the unit tests of doc.js do not depend on the real content.
export const fixtureData = {
  categories: [{ id: 'edge', title: 'Clients and edge' }, { id: 'data', title: 'Data and storage' }],
  providers: [{ id: 'aws', title: 'AWS' }, { id: 'gcp', title: 'Google Cloud' }],
  components: [
    { id: 'client', title: 'Client', category: 'edge', provider: null, block: null, aliases: ['browser', 'app'], summary: 's',
      props: [{ key: 'rps', title: 'Requests', kind: 'int', min: 1, max: 1000000, default: 1000, unit: 'req/s' }, { key: 'readRatio', title: 'Reads', kind: 'number', min: 0, max: 1, default: 0.9, unit: 'ratio' }] },
    { id: 'cache', title: 'Cache', category: 'data', provider: null, block: null, aliases: ['redis'], summary: 's',
      props: [{ key: 'autoscale', title: 'Autoscale', kind: 'bool', default: false }, { key: 'instances', title: 'Instances', kind: 'int', min: 1, max: 15, default: 1 }] },
    { id: 'aws.elasticache', title: 'Amazon ElastiCache', category: 'data', provider: 'aws', block: 'cache', aliases: ['redis', 'memcached'], summary: 's', docs: 'https://aws.amazon.com/elasticache/' },
    { id: 'gcp.memorystore', title: 'Memorystore', category: 'data', provider: 'gcp', block: 'cache', aliases: ['redis'], summary: 's', docs: 'https://cloud.google.com/memorystore' },
    { id: 'old-thing', title: 'Old thing', category: 'data', provider: null, block: null, aliases: [], summary: 's', retired: true, props: [] },
  ],
}
export const fixtureCatalog = buildCatalog(fixtureData)
