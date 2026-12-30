import {
  baseCategories,
  baseCategoryValues,
  categoriesByType
} from '@/lib/constants/finance'
import type { Transaction, TransactionType } from '@/lib/types/finance'
import { getDateMonth, getDateSortValue, getDateYear } from '@/lib/utils/dates'
import { getCategoryLabel } from '@/lib/utils/transaction-labels'

type TransactionTypeFilter = 'all' | TransactionType
type TransactionPeriod = 'all' | 'annual' | 'monthly'
type TransactionSortColumn = 'date' | 'amount' | 'type' | 'category'
type SortDirection = 'asc' | 'desc'

interface TransactionFilters {
  type: TransactionTypeFilter
  period: TransactionPeriod
  year: string
  month: string
  category: string
}

interface TransactionListOptions {
  customGenres: string[]
  customGenresByType: Record<TransactionType, string[]>
  yearOptions: string[]
  monthOptions: string[]
  genreOptions: string[]
}

function getCustomGenres(transactions: Transaction[], type?: TransactionType): string[] {
  return Array.from(
    new Set(
      transactions
        .filter((transaction) => !type || transaction.type === type)
        .map((transaction) => transaction.category)
        .filter((category) => category && !baseCategoryValues.has(category))
    )
  ).sort((a, b) => getCategoryLabel(a).localeCompare(getCategoryLabel(b), 'pt-BR'))
}

export function getTransactionListOptions(
  transactions: Transaction[],
  filterType: TransactionTypeFilter,
  filterYear: string
): TransactionListOptions {
  const customGenres = getCustomGenres(transactions)
  const customGenresByType: Record<TransactionType, string[]> = {
    income: getCustomGenres(transactions, 'income'),
    expense: getCustomGenres(transactions, 'expense'),
    savings: []
  }
  const yearOptions = Array.from(
    new Set(transactions.map((transaction) => getDateYear(transaction.date)))
  ).sort((a, b) => (a > b ? -1 : 1))
  const monthOptions = Array.from(
    new Set(
      transactions
        .filter((transaction) => filterYear === 'all' || getDateYear(transaction.date) === filterYear)
        .map((transaction) => getDateMonth(transaction.date))
    )
  ).sort((a, b) => Number(a) - Number(b))
  const genreOptions = Array.from(
    new Set(
      transactions
        .filter((transaction) => filterType === 'all' || transaction.type === filterType)
        .map((transaction) => transaction.category)
    )
  ).sort((a, b) => getCategoryLabel(a).localeCompare(getCategoryLabel(b), 'pt-BR'))

  return {
    customGenres,
    customGenresByType,
    yearOptions,
    monthOptions,
    genreOptions
  }
}

function getTypeOrder(type: TransactionType): number {
  if (type === 'income') return 0
  if (type === 'expense') return 1
  return 2
}

export function filterAndSortTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
  sortBy: TransactionSortColumn,
  sortDirection: SortDirection
): Transaction[] {
  const filteredTransactions = transactions.filter((transaction) => {
    if (filters.type !== 'all' && transaction.type !== filters.type) return false
    if (filters.category !== 'all' && transaction.category !== filters.category) return false

    const transactionYear = getDateYear(transaction.date)
    const transactionMonth = getDateMonth(transaction.date)

    if (filters.period === 'annual' && filters.year !== 'all' && transactionYear !== filters.year) return false

    if (filters.period === 'monthly') {
      if (filters.year !== 'all' && transactionYear !== filters.year) return false
      if (filters.month !== 'all' && transactionMonth !== filters.month) return false
    }

    return true
  })

  return filteredTransactions.sort((a, b) => {
    let result = 0

    if (sortBy === 'date') {
      result = getDateSortValue(a.date) - getDateSortValue(b.date)
    } else if (sortBy === 'amount') {
      result = Number(a.amount) - Number(b.amount)
    } else if (sortBy === 'type') {
      result = getTypeOrder(a.type) - getTypeOrder(b.type)
    } else {
      result = getCategoryLabel(a.category).localeCompare(getCategoryLabel(b.category), 'pt-BR')
    }

    return sortDirection === 'asc' ? result : -result
  })
}

export function getVisibleCategories(
  type: TransactionType,
  customGenresByType: Record<TransactionType, string[]>
): Array<{ value: string; label: string }> {
  if (type === 'savings') return [{ value: 'poupanca', label: 'Poupança' }]

  const allowed = categoriesByType[type] ?? []
  const standard = baseCategories.filter((category) => allowed.includes(category.value))
  const custom = customGenresByType[type].map((genre) => ({
    value: genre,
    label: getCategoryLabel(genre)
  }))

  return [...standard, ...custom]
}
