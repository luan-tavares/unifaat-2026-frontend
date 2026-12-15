import { Registry, Histogram, Counter, collectDefaultMetrics } from 'prom-client'

export const register = new Registry()
collectDefaultMetrics({ register })

export const httpDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [register]
})

export const cacheRequests = new Counter({
    name: 'cache_requests_total',
    help: 'Consultas ao cache por resultado (hit ou miss) e endpoint',
    labelNames: ['result', 'endpoint'],
    registers: [register]
})
