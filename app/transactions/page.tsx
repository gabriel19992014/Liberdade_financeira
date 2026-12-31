'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from '@/context/theme-provider'
import { AppNav } from '@/components/AppNav'
import { TransactionFormCard, type TransactionFormData } from '@/app/transactions/components/TransactionFormCard'
import { TransactionsFiltersCard } from '@/app/transactions/components/TransactionsFiltersCard'
import { TransactionsTableCard } from '@/app/transactions/components/TransactionsTableCard'
import type { Transaction, TransactionType } from '@/lib/types/finance'
import {
  baseCategories as categories,
  defaultClassificationByType as DEFAULT_CLASSIFICATION,
  CUSTOM_CATEGORY_VALUE
} from '@/lib/constants/finance'
import { authFetch } from '@/services/api-client'
import { formatDateInput, getDateMonth, getDateYear } from '@/lib/utils/dates'
import { getCategoryLabel } from '@/lib/utils/transaction-labels'
import { filterAndSortTransactions, getTransactionListOptions, getVisibleCategories } from '@/lib/utils/transaction-list'

type DeleteDialogState = {
  open: boolean
  mode: 'transaction' | 'genre' | null
  transaction: Transaction | null
  genre: string | null
}


export default function TransactionsPage() {
  const router = useRouter()
  const { theme } = useTheme()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'savings'>('all')
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'annual' | 'monthly'>('all')
  const [filterYear, setFilterYear] = useState('all')
  const [filterMonth, setFilterMonth] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'type' | 'category'>('date')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [deleteDialog, setDeleteDialog] = useState<DeleteDialogState>({
    open: false,
    mode: null,
    transaction: null,
    genre: null
  })
  const [formData, setFormData] = useState<TransactionFormData>({
    type: 'expense' as 'income' | 'expense' | 'savings',
    classification: 'passivo',
    category: 'alimentacao',
    amount: '',
    description: '',
    date: formatDateInput(new Date()),
    savingsOperation: 'deposit' as 'deposit' | 'withdraw'
  })
  const [customCategory, setCustomCategory] = useState('')
  const [showGenreManager, setShowGenreManager] = useState(false)
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setLoadingSaving] = useState(false)

  const fetchTransactions = useCallback(async () => {
    try {
      const res = await authFetch('/api/transactions', {
        cache: 'no-store'
      })

      if (res.ok) {
        const data = await res.json()
        setTransactions(data)
      } else if (res.status === 401) {
        router.push('/auth/login')
      }
    } catch (error) {
      console.error('Erro ao carregar transações:', error)
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) {
      router.push('/auth/login')
      return
    }

    void fetchTransactions()
  }, [fetchTransactions, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    const normalizedCustomCategory = customCategory
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')

    const categoryToSave = formData.category === CUSTOM_CATEGORY_VALUE
      ? normalizedCustomCategory
      : formData.category

    if (!categoryToSave) {
      setFormError('Informe um gênero válido para continuar.')
      return
    }

    setLoadingSaving(true)

    try {
      const url = editingTransaction ? `/api/transactions/${editingTransaction.id}` : '/api/transactions'
      const method = editingTransaction ? 'PUT' : 'POST'

      const parsedAmount = parseFloat(formData.amount)
      const finalAmount =
        formData.type === 'savings' && formData.savingsOperation === 'withdraw'
          ? -Math.abs(parsedAmount)
          : Math.abs(parsedAmount)

      const res = await authFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          amount: finalAmount,
          category: categoryToSave
        })
      })

      if (res.ok) {
        setShowForm(false)
        setEditingTransaction(null)
        resetForm()
        fetchTransactions()
      } else {
        const data = await res.json()
        setFormError(data.error || 'Não foi possível salvar a transação.')
      }
    } catch (error) {
      console.error('Erro ao salvar transação:', error)
      setFormError('Erro de conexão ao salvar transação.')
    } finally {
      setLoadingSaving(false)
    }
  }

  const handleEdit = (transaction: Transaction) => {
    const hasKnownCategory = categories.some((category) => category.value === transaction.category)
    const classification = transaction.classification || DEFAULT_CLASSIFICATION[transaction.type] || ''
    setEditingTransaction(transaction)
    setFormData({
      type: transaction.type,
      classification,
      category: hasKnownCategory ? transaction.category : CUSTOM_CATEGORY_VALUE,
      amount: String(Math.abs(Number(transaction.amount))),
      description: transaction.description,
      date: transaction.date,
      savingsOperation: transaction.type === 'savings' && Number(transaction.amount) < 0 ? 'withdraw' : 'deposit'
    })
    setCustomCategory(hasKnownCategory ? '' : transaction.category)
    setFormError('')
    setShowForm(true)
  }

  const handleDelete = (transaction: Transaction) => {
    setDeleteDialog({
      open: true,
      mode: 'transaction',
      transaction,
      genre: null
    })
  }

  const confirmDeleteTransaction = async (id: string) => {
    setDeleteDialog({ open: false, mode: null, transaction: null, genre: null })

    try {
      const res = await authFetch(`/api/transactions/${id}`, { method: 'DELETE' })

      if (res.ok) {
        fetchTransactions()
      }
    } catch (error) {
      console.error('Erro ao excluir transação:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      type: 'expense',
      classification: 'passivo',
      category: 'alimentacao',
      amount: '',
      description: '',
      date: formatDateInput(new Date()),
      savingsOperation: 'deposit'
    })
    setCustomCategory('')
    setFormError('')
  }

  const handleTypeChange = (newType: TransactionType) => {
    const newClassification = DEFAULT_CLASSIFICATION[newType]
    const visibleCats = getVisibleCategories(newType, customGenresByType)
    const newCategory = visibleCats[0]?.value ?? 'outros'
    setFormData({ ...formData, type: newType, classification: newClassification, category: newCategory })
  }

  const getSortIndicator = (column: 'date' | 'amount' | 'type' | 'category') => {
    if (sortBy !== column) return '↕'
    return sortDirection === 'asc' ? '↑' : '↓'
  }


  const handleSort = (column: 'date' | 'amount' | 'type' | 'category') => {
    if (sortBy === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      return
    }

    setSortBy(column)
    setSortDirection(column === 'date' ? 'desc' : 'asc')
  }

  const {
    customGenres,
    customGenresByType,
    yearOptions,
    monthOptions,
    genreOptions
  } = getTransactionListOptions(transactions, filterType, filterYear)
  const sortedTransactions = filterAndSortTransactions(
    transactions,
    {
      type: filterType,
      period: filterPeriod,
      year: filterYear,
      month: filterMonth,
      category: filterCategory
    },
    sortBy,
    sortDirection
  )

  const handleFilterTypeChange = (nextType: 'all' | 'income' | 'expense' | 'savings') => {
    setFilterType(nextType)

    if (
      filterCategory !== 'all' &&
      !transactions.some((transaction) =>
        (nextType === 'all' || transaction.type === nextType) &&
        transaction.category === filterCategory
      )
    ) {
      setFilterCategory('all')
    }
  }

  const handleFilterYearChange = (nextYear: string) => {
    setFilterYear(nextYear)

    if (
      filterMonth !== 'all' &&
      !transactions.some((transaction) =>
        (nextYear === 'all' || getDateYear(transaction.date) === nextYear) &&
        getDateMonth(transaction.date) === filterMonth
      )
    ) {
      setFilterMonth('all')
    }
  }

  const clearFilters = () => {
    setFilterType('all')
    setFilterPeriod('all')
    setFilterYear('all')
    setFilterMonth('all')
    setFilterCategory('all')
  }

  const handleDeleteGenre = (genreValue: string) => {
    setDeleteDialog({
      open: true,
      mode: 'genre',
      transaction: null,
      genre: genreValue
    })
  }

  const confirmDeleteGenre = async (genreValue: string) => {
    setDeleteDialog({ open: false, mode: null, transaction: null, genre: null })

    setFormError('')
    setLoadingSaving(true)

    try {
      const res = await authFetch(`/api/transactions?category=${encodeURIComponent(genreValue)}`, {
        method: 'DELETE'
      })

      if (res.ok) {
        if (formData.category === genreValue) {
          setFormData((prev) => ({ ...prev, category: 'outros' }))
        }

        if (customCategory === genreValue) {
          setCustomCategory('')
        }

        await fetchTransactions()
      } else {
        const data = await res.json()
        setFormError(data.error || 'Não foi possível excluir o gênero.')
      }
    } catch (error) {
      console.error('Erro ao excluir gênero:', error)
      setFormError('Erro de conexão ao excluir gênero.')
    } finally {
      setLoadingSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-900'}`}>
      <AppNav />

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h2 className={`text-2xl font-bold ${theme === 'dark' ? 'text-slate-100' : 'text-gray-900'}`}>Transações</h2>
            <button
              onClick={() => {
                setShowForm(true)
                setEditingTransaction(null)
                resetForm()
              }}
              className="btn-primary"
            >
              Nova Transação
            </button>
          </div>

          {showForm && (
            <TransactionFormCard
              formData={formData}
              setFormData={setFormData}
              customCategory={customCategory}
              setCustomCategory={setCustomCategory}
              editingTransaction={editingTransaction}
              formError={formError}
              saving={saving}
              customGenres={customGenres}
              customGenresByType={customGenresByType}
              showGenreManager={showGenreManager}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false)
                setEditingTransaction(null)
              }}
              onTypeChange={handleTypeChange}
              onToggleGenreManager={() => setShowGenreManager((previous) => !previous)}
              onRequestDeleteGenre={handleDeleteGenre}
            />
          )}

          <TransactionsFiltersCard
            filterType={filterType}
            setFilterType={handleFilterTypeChange}
            filterPeriod={filterPeriod}
            setFilterPeriod={setFilterPeriod}
            filterYear={filterYear}
            setFilterYear={handleFilterYearChange}
            filterMonth={filterMonth}
            setFilterMonth={setFilterMonth}
            filterCategory={filterCategory}
            setFilterCategory={setFilterCategory}
            yearOptions={yearOptions}
            monthOptions={monthOptions}
            genreOptions={genreOptions}
            clearFilters={clearFilters}
          />

          <TransactionsTableCard
            theme={theme}
            sortedTransactions={sortedTransactions}
            getSortIndicator={getSortIndicator}
            handleSort={handleSort}
            handleEdit={handleEdit}
            handleDelete={handleDelete}
            setShowForm={setShowForm}
          />

          {deleteDialog.open && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4">
              <div className={`${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} w-full max-w-md rounded-xl border p-5 shadow-2xl`}>
                <h3 className="text-lg font-semibold">
                  {deleteDialog.mode === 'transaction' ? 'Excluir transação' : 'Excluir gênero'}
                </h3>
                <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>
                  {deleteDialog.mode === 'transaction'
                    ? `Deseja realmente excluir "${deleteDialog.transaction?.description}"?`
                    : `Deseja excluir o gênero "${getCategoryLabel(deleteDialog.genre || '')}"? As transações dele irão para "Outros".`}
                </p>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteDialog({ open: false, mode: null, transaction: null, genre: null })}
                    className={`${theme === 'dark' ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'} rounded-md px-3 py-2 text-sm font-medium`}
                  >
                    Cancelar
                  </button>

                  {deleteDialog.mode === 'transaction' && deleteDialog.transaction && (
                    <button
                      type="button"
                      onClick={() => {
                        handleEdit(deleteDialog.transaction as Transaction)
                        setDeleteDialog({ open: false, mode: null, transaction: null, genre: null })
                      }}
                      className="rounded-md bg-cyan-700 px-3 py-2 text-sm font-medium text-white hover:bg-cyan-800"
                    >
                      Editar transação
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (deleteDialog.mode === 'transaction' && deleteDialog.transaction) {
                        void confirmDeleteTransaction(deleteDialog.transaction.id)
                        return
                      }
                      if (deleteDialog.mode === 'genre' && deleteDialog.genre) {
                        void confirmDeleteGenre(deleteDialog.genre)
                      }
                    }}
                    className="rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}