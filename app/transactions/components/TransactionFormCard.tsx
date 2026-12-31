'use client'

import type { FormEvent, Dispatch, SetStateAction } from 'react'
import {
  transactionTypes,
  expenseClassifications,
  CUSTOM_CATEGORY_VALUE
} from '@/lib/constants/finance'
import type { Transaction, TransactionType } from '@/lib/types/finance'
import { getCategoryLabel } from '@/lib/utils/transaction-labels'
import { getVisibleCategories } from '@/lib/utils/transaction-list'

export interface TransactionFormData {
  type: TransactionType
  classification: string
  category: string
  amount: string
  description: string
  date: string
  savingsOperation: 'deposit' | 'withdraw'
}

interface TransactionFormCardProps {
  formData: TransactionFormData
  setFormData: Dispatch<SetStateAction<TransactionFormData>>
  customCategory: string
  setCustomCategory: (value: string) => void
  editingTransaction: Transaction | null
  formError: string
  saving: boolean
  customGenres: string[]
  customGenresByType: Record<TransactionType, string[]>
  showGenreManager: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
  onTypeChange: (type: TransactionType) => void
  onToggleGenreManager: () => void
  onRequestDeleteGenre: (genre: string) => void
}

export function TransactionFormCard({
  formData,
  setFormData,
  customCategory,
  setCustomCategory,
  editingTransaction,
  formError,
  saving,
  customGenres,
  customGenresByType,
  showGenreManager,
  onSubmit,
  onCancel,
  onTypeChange,
  onToggleGenreManager,
  onRequestDeleteGenre
}: TransactionFormCardProps) {
  return (
    <div className="panel-card mb-6 p-4 sm:p-6">
      <h3 className="mb-4 text-lg font-semibold text-slate-900">
        {editingTransaction ? 'Editar Transação' : 'Nova Transação'}
      </h3>
      <form onSubmit={onSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-slate-700">Tipo</label>
            <select
              value={formData.type}
              onChange={(event) => onTypeChange(event.target.value as TransactionType)}
              className="select-field"
              required
            >
              {transactionTypes.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          {formData.type === 'expense' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700">Classificação</label>
              <select
                value={formData.classification}
                onChange={(event) => setFormData({ ...formData, classification: event.target.value })}
                className="select-field"
              >
                {expenseClassifications.map((classification) => (
                  <option key={classification.value} value={classification.value}>{classification.label}</option>
                ))}
              </select>
            </div>
          )}

          {formData.type === 'savings' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700">Operação</label>
              <select
                value={formData.savingsOperation}
                onChange={(event) => setFormData({
                  ...formData,
                  savingsOperation: event.target.value as TransactionFormData['savingsOperation']
                })}
                className="select-field"
              >
                <option value="deposit">Adicionar saldo</option>
                <option value="withdraw">Retirada</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700">Gênero</label>
            {formData.type === 'savings' ? (
              <input type="text" value="Poupança" readOnly className="field cursor-not-allowed opacity-80" />
            ) : (
              <select
                value={formData.category}
                onChange={(event) => setFormData({ ...formData, category: event.target.value })}
                className="select-field"
                required
              >
                {getVisibleCategories(formData.type, customGenresByType).map((category) => (
                  <option key={category.value} value={category.value}>{category.label}</option>
                ))}
                <option value={CUSTOM_CATEGORY_VALUE}>+ Adicionar novo gênero</option>
              </select>
            )}
          </div>

          {formData.category === CUSTOM_CATEGORY_VALUE && (
            <div>
              <label className="block text-sm font-semibold text-slate-700">Novo gênero</label>
              <input
                type="text"
                value={customCategory}
                onChange={(event) => setCustomCategory(event.target.value)}
                className="field"
                placeholder="Ex: Academia"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700">Valor</label>
            <input
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(event) => setFormData({ ...formData, amount: event.target.value })}
              className="field"
              required
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700">Descrição (opcional)</label>
            <input
              type="text"
              value={formData.description}
              onChange={(event) => setFormData({ ...formData, description: event.target.value })}
              className="field"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Data</label>
            <input
              type="date"
              value={formData.date}
              onChange={(event) => setFormData({ ...formData, date: event.target.value })}
              className="field"
              required
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="btn-secondary w-full px-4 py-2 sm:w-auto">
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="btn-primary w-full px-4 py-2 sm:w-auto">
            {saving ? 'Salvando...' : (editingTransaction ? 'Atualizar' : 'Salvar')}
          </button>
        </div>

        {customGenres.length > 0 && (
          <div className="border-t border-slate-200 pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="text-sm font-semibold text-slate-800">Gêneros personalizados</h4>
                <p className="mt-1 text-xs text-slate-500">Gerencie ou remova gêneros criados por você.</p>
              </div>
              <button
                type="button"
                onClick={onToggleGenreManager}
                className="btn-secondary rounded-full px-3 py-1.5 text-xs"
              >
                {showGenreManager ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>

            {showGenreManager && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50/60 p-3">
                <p className="text-xs text-red-700">
                  Ao excluir um gênero, as transações dele são movidas automaticamente para &quot;Outros&quot;.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {customGenres.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => onRequestDeleteGenre(genre)}
                      disabled={saving}
                      className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Excluir {getCategoryLabel(genre)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  )
}
