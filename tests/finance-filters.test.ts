import { describe, expect, it } from 'vitest'
import { transactionPayloadSchema } from '@/lib/schemas/finance'
import { filterAndSortTransactions, getTransactionListOptions } from '@/lib/utils/transaction-list'
import { listAvailableYears } from '@/lib/utils/reporting'
import type { Transaction } from '@/lib/types/finance'

const transactions: Transaction[] = [
  {
    id: 'income-2027',
    type: 'income',
    category: 'salario',
    amount: 1500,
    description: 'Salário',
    date: '2027-04-15'
  },
  {
    id: 'expense-2025',
    type: 'expense',
    classification: 'passivo',
    category: 'transporte',
    amount: 100,
    description: 'Ônibus',
    date: '2025-01-20'
  },
  {
    id: 'savings-2024',
    type: 'savings',
    category: 'poupanca',
    amount: 200,
    description: 'Reserva',
    date: '2024-12-05'
  }
]

function filterTransactions(
  period: 'all' | 'annual' | 'monthly',
  year: string,
  month = 'all',
  type: 'all' | Transaction['type'] = 'all',
  category = 'all'
): Transaction[] {
  return filterAndSortTransactions(
    transactions,
    { type, period, year, month, category },
    'date',
    'asc'
  )
}

describe('finance filters', () => {
  it('lists transaction years in descending order and months for the selected year', () => {
    expect(getTransactionListOptions(transactions, 'all', 'all').yearOptions).toEqual([
      '2027',
      '2025',
      '2024'
    ])
    expect(getTransactionListOptions(transactions, 'all', '2025').monthOptions).toEqual(['01'])
    expect(listAvailableYears(transactions)).toEqual([2027, 2025, 2024])
  })

  it('filters by each year, month, type, and category', () => {
    expect(filterTransactions('annual', '2027').map(({ id }) => id)).toEqual(['income-2027'])
    expect(filterTransactions('annual', '2025').map(({ id }) => id)).toEqual(['expense-2025'])
    expect(filterTransactions('annual', '2024').map(({ id }) => id)).toEqual(['savings-2024'])
    expect(filterTransactions('monthly', '2025', '01', 'expense', 'transporte').map(({ id }) => id))
      .toEqual(['expense-2025'])
    expect(filterTransactions('monthly', '2025', '04')).toEqual([])
  })

  it('returns all years in the full-period filter', () => {
    expect(filterTransactions('all', 'all').map(({ id }) => id)).toEqual([
      'savings-2024',
      'expense-2025',
      'income-2027'
    ])
  })

  it('rejects impossible calendar dates and accepts leap days', () => {
    const validPayload = {
      type: 'expense',
      classification: 'passivo',
      category: 'alimentacao',
      amount: 10,
      description: '',
      date: '2024-02-29'
    }

    expect(transactionPayloadSchema.safeParse(validPayload).success).toBe(true)
    expect(
      transactionPayloadSchema.safeParse({ ...validPayload, date: '2025-02-29' }).success
    ).toBe(false)
    expect(
      transactionPayloadSchema.safeParse({ ...validPayload, date: '2027-02-31' }).success
    ).toBe(false)
  })
})
