import { describe, expect, it } from 'vitest'
import { paymentSetup } from '@/lib/payment-gateway'

describe('paymentSetup', () => {
  it('fica desligado sem token, mesmo com o banco ligado', () => {
    const setup = paymentSetup({}, true, 'https://ondinabolos.com')
    expect(setup.mode).toBe('desligado')
    expect(setup.enabled).toBe(false)
  })

  it('reconhece token de produção e de teste sem expor o valor', () => {
    const prod = paymentSetup({ token: 'APP_USR-123' }, true, 'https://ondinabolos.com/')
    expect(prod).toMatchObject({ mode: 'producao', enabled: true, publicUrl: true })
    expect(prod.webhookUrl).toBe('https://ondinabolos.com/api/payments/webhook')
    expect(JSON.stringify(prod)).not.toContain('APP_USR')
    expect(paymentSetup({ token: 'TEST-1' }, true, 'https://x.com').mode).toBe('teste')
  })

  it('exige o banco de pedidos e avisa quando o endereço não é https', () => {
    const setup = paymentSetup({ token: 'APP_USR-1', webhookSecret: ' ' }, false, 'http://localhost:3000')
    expect(setup).toMatchObject({ enabled: false, storage: false, publicUrl: false, webhookSecret: false })
  })
})

describe('upstashConfig', () => {
  it('lê os nomes padrão e os nomes com prefixo que a Vercel cria', async () => {
    const { upstashConfig } = await import('@/lib/catalog-store')
    expect(upstashConfig({ KV_REST_API_URL: 'https://a.upstash.io', KV_REST_API_TOKEN: 't' })).toEqual({
      url: 'https://a.upstash.io',
      token: 't',
    })
    expect(upstashConfig({ STORAGE_KV_REST_API_URL: 'https://b.upstash.io', STORAGE_KV_REST_API_TOKEN: 'u' })).toEqual({
      url: 'https://b.upstash.io',
      token: 'u',
    })
    expect(
      upstashConfig({ ONDINA_UPSTASH_REDIS_REST_URL: 'https://c.upstash.io', ONDINA_UPSTASH_REDIS_REST_TOKEN: 'v' }),
    ).toEqual({ url: 'https://c.upstash.io', token: 'v' })
    // Só o token de leitura, ou só REDIS_URL, não servem.
    expect(upstashConfig({ KV_REST_API_URL: 'https://a.upstash.io', KV_REST_API_READ_ONLY_TOKEN: 'r' })).toBeUndefined()
    expect(upstashConfig({ REDIS_URL: 'rediss://x' })).toBeUndefined()
  })

  it('avisa quando só existe REDIS_URL', () => {
    const setup = paymentSetup({ token: 'APP_USR-1', redisUrl: 'rediss://x' }, false, 'https://x.com')
    expect(setup.enabled).toBe(false)
    expect(setup.storageNote).toContain('KV_REST_API_URL')
  })
})
