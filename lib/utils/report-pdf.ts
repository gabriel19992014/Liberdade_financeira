import type { ReportPayload } from '@/lib/types/finance'
import { formatCurrencyBRL, monthLabelPtBR } from '@/lib/utils/formatters'
import { formatDateBR } from '@/lib/utils/dates'
import { getCategoryLabel, getClassificationLabel, getTransactionTypeLabel } from '@/lib/utils/transaction-labels'

interface GenerateReportPdfOptions {
  report: ReportPayload
  period: string
  year: string
  month: string
  genre: string
  reportType: 'withChart' | 'withoutChart'
  showSavings: boolean
}

export async function generateReportPdf({
  report,
  period,
  year,
  month,
  genre,
  reportType,
  showSavings
}: GenerateReportPdfOptions): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable')
  ])
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  const hexToRgb = (hex: string): [number, number, number] => {
    const value = hex.replace('#', '')
    const parsed = Number.parseInt(value, 16)
    return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255]
  }

  const drawBarChart = (
    title: string,
    items: Array<{ label: string; value: number; color: string }>,
    startY: number
  ): number => {
    const chartLeft = 14
    const labelWidth = 44
    const barWidth = 95
    const rowHeight = 8

    doc.setFontSize(12)
    doc.text(title, chartLeft, startY)

    const maxValue = Math.max(1, ...items.map((item) => Math.abs(item.value)))
    let currentY = startY + 7

    items.forEach((item) => {
      const width = (Math.abs(item.value) / maxValue) * barWidth
      const [r, g, b] = hexToRgb(item.color)

      doc.setFontSize(9)
      doc.setTextColor(31, 41, 55)
      doc.text(item.label, chartLeft, currentY + 5)

      doc.setFillColor(241, 245, 249)
      doc.roundedRect(chartLeft + labelWidth, currentY + 1, barWidth, 4.5, 1, 1, 'F')

      if (width > 0) {
        doc.setFillColor(r, g, b)
        doc.roundedRect(chartLeft + labelWidth, currentY + 1, width, 4.5, 1, 1, 'F')
      }

      doc.setTextColor(17, 24, 39)
      doc.text(formatCurrencyBRL(item.value), chartLeft + labelWidth + barWidth + 4, currentY + 5)

      currentY += rowHeight
    })

    return currentY + 2
  }

  const drawPdfBrand = () => {
    doc.setFillColor(15, 23, 42)
    doc.roundedRect(14, 9, 14, 14, 2.5, 2.5, 'F')

    doc.setFillColor(6, 182, 212)
    doc.roundedRect(18, 17, 1.8, 4.5, 0.8, 0.8, 'F')
    doc.roundedRect(21.2, 15, 1.8, 6.5, 0.8, 0.8, 'F')
    doc.roundedRect(24.4, 13, 1.8, 8.5, 0.8, 0.8, 'F')

    doc.setDrawColor(34, 197, 94)
    doc.setLineWidth(0.8)
    doc.line(16.7, 16, 22.3, 12.7)
    doc.line(22.3, 12.7, 25.8, 12.9)

    doc.setFontSize(11)
    doc.setTextColor(14, 116, 144)
    doc.text('Liberdade Financeira', 31, 15)
    doc.setFontSize(9)
    doc.setTextColor(100, 116, 139)
    doc.text('Relatório gerencial', 31, 20)
  }

  const periodLabel =
    period === 'monthly'
      ? `Mensal - ${monthLabelPtBR(month)}/${year}`
      : period === 'annual'
        ? `Anual - ${year}`
        : 'Todo período'
  const genreLabel = genre ? getCategoryLabel(genre) : 'Todos os gêneros'

  drawPdfBrand()
  doc.setFontSize(18)
  doc.setTextColor(15, 23, 42)
  doc.text('Relatório Financeiro', 14, 31)
  doc.setFontSize(11)
  doc.text(`Período: ${periodLabel}`, 14, 39)
  doc.text(`Gênero: ${genreLabel}`, 14, 45)
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 51)

  autoTable(doc, {
    startY: 57,
    head: [['Resumo', 'Valor']],
    body: [
      ['Receitas', formatCurrencyBRL(report.income)],
      ['Despesas', formatCurrencyBRL(-report.expenses)],
      ['Poupança', formatCurrencyBRL(Math.abs(report.savings))],
      ['Saldo', formatCurrencyBRL(report.balance)],
      ['Total de transações', String(report.transactionCount)]
    ],
    styles: { fontSize: 10 }
  })

  const summaryEndY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 57
  const allClassificationItems = [
    { key: 'ativo', label: 'Ativo', value: report.classificationTotals.ativo, color: '#22c55e' },
    { key: 'passivo', label: 'Passivo', value: report.classificationTotals.passivo, color: '#ef4444' },
    { key: 'cartaoCredito', label: 'Cartão de Crédito', value: report.classificationTotals.cartaoCredito, color: '#3b82f6' },
    { key: 'outros', label: 'Outros', value: report.classificationTotals.outros, color: '#8b5cf6' },
    { key: 'poupanca', label: 'Poupança', value: report.classificationTotals.poupanca, color: '#f59e0b' }
  ]
  const classificationItems = showSavings
    ? allClassificationItems
    : allClassificationItems.filter((item) => item.key !== 'poupanca')
  const genreEntries = Object.entries(report.genreTotals).sort((a, b) => b[1] - a[1])
  const genreItems = genreEntries.reduce<Array<{ label: string; value: number; color: string }>>(
    (items, [genreKey, amount], index) => {
      const colors = ['#3b82f6', '#22c55e', '#ef4444', '#f59e0b', '#8b5cf6', '#0ea5e9', '#14b8a6', '#f97316']
      if (index < 5) {
        items.push({
          label: getCategoryLabel(genreKey),
          value: amount,
          color: colors[index % colors.length]
        })
        return items
      }

      const otherItem = items.find((item) => item.label === 'Outros gêneros')
      if (otherItem) {
        otherItem.value += amount
      } else {
        items.push({ label: 'Outros gêneros', value: amount, color: '#a855f7' })
      }
      return items
    },
    []
  )

  let chartEndY = summaryEndY + 8
  if (reportType === 'withChart') {
    chartEndY = drawBarChart('Gráfico de Classificação', classificationItems, summaryEndY + 8)
    chartEndY = drawBarChart('Gráfico de Gênero', genreItems, chartEndY + 2)
  }

  const transactionsStartY = reportType === 'withChart' ? chartEndY + 2 : summaryEndY + 8
  autoTable(doc, {
    startY: transactionsStartY,
    head: [['Data', 'Tipo', 'Classificação', 'Gênero', 'Descrição', 'Valor']],
    body: report.transactions.map((transaction) => [
      formatDateBR(transaction.date),
      getTransactionTypeLabel(transaction.type),
      transaction.type === 'savings' ? 'Passivo' : getClassificationLabel(transaction.classification),
      getCategoryLabel(transaction.category),
      transaction.description || '-',
      formatCurrencyBRL(Number(transaction.amount))
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [14, 116, 144] },
    columnStyles: {
      4: { cellWidth: 48 },
      5: { halign: 'right' }
    }
  })

  const filePeriod = period === 'monthly' ? `${year}-${month}` : period === 'annual' ? year : 'geral'
  doc.save(`relatorio-financeiro-${filePeriod}.pdf`)
}
