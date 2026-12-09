type Ok = { input: {}; output: { status: 'ok' }; outputFormat: 'json'; status: 200 }

export type HealthSchema = { '/health': { $get: Ok }; '/ready': { $get: Ok } }
