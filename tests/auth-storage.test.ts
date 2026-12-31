import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'

const mocks = vi.hoisted(() => ({
  getSupabaseServerClient: vi.fn()
}))

vi.mock('@/lib/supabase-server', () => ({
  getSupabaseServerClient: mocks.getSupabaseServerClient
}))

import { saveTransactionsByUserId } from '@/lib/auth'
import { getSupabaseServerClient } from '@/lib/supabase-server'
import type { Transaction } from '@/lib/types/finance'

const userId = 'c0a80123-4567-489a-8abc-123456789abc'
const transaction: Transaction = {
  id: 'transaction-1',
  type: 'expense',
  classification: 'passivo',
  category: 'alimentacao',
  amount: 25,
  description: 'Almoço',
  date: '2025-03-01'
}

const rpc = vi.fn()

function useSupabase(error: { message: string } | null = null) {
  rpc.mockResolvedValue({ error })
  vi.mocked(getSupabaseServerClient).mockReturnValue({ rpc } as unknown as SupabaseClient)
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('transaction persistence', () => {
  it('uses the atomic database function for replacement, including an empty list', async () => {
    useSupabase()

    await saveTransactionsByUserId(userId, [transaction])
    expect(rpc).toHaveBeenCalledWith('replace_user_transactions', {
      p_user_id: userId,
      p_transactions: [{
        id: transaction.id,
        user_id: userId,
        type: transaction.type,
        classification: transaction.classification,
        category: transaction.category,
        amount: 25,
        description: transaction.description,
        date: transaction.date
      }]
    })

    rpc.mockClear()
    await saveTransactionsByUserId(userId, [])
    expect(rpc).toHaveBeenCalledWith('replace_user_transactions', {
      p_user_id: userId,
      p_transactions: []
    })
  })

  it('surfaces database errors and rejects invalid user IDs', async () => {
    useSupabase({ message: 'database unavailable' })
    await expect(saveTransactionsByUserId(userId, [transaction]))
      .rejects.toThrow('Falha ao salvar transações: database unavailable')

    await expect(saveTransactionsByUserId('invalid-id', [transaction]))
      .rejects.toThrow('ID de usuário inválido ao salvar transações')
  })
})
