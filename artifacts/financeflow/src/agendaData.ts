// Base substituída integralmente pela planilha "relação de datas contas fixas fuza (3).xlsx".
// Os valores foram omitidos de propósito: o calendário usa somente título, vencimento e recorrência.

export type AgendaRecurrence = 'monthly' | 'weekly'

export interface AgendaItem {
  cod: string
  forn: string
  parc: string
  forma: string
  valor: number
  pago: number
  saldo: number
  recurrence: AgendaRecurrence
}

export interface AgendaEntry {
  date: string
  qty: number
  valor: number
  pago: number
  saldo: number
  diasAtraso: number
  items: AgendaItem[]
}

export interface PendingAccount {
  id: string
  title: string
  note: string
}

type FixedAccount = {
  id: string
  title: string
  dueDay: number
  contractType: 'MENSAL' | 'QUINZENAL'
}

const INITIAL_YEAR = 2026
const INITIAL_MONTH = 6 // julho (0 = janeiro)

const FIXED_ACCOUNTS: FixedAccount[] = [
  { id: 'cf-001', title: 'SISTEMA SIGE', dueDay: 1, contractType: 'MENSAL' },
  { id: 'cf-002', title: 'PLANO DE SAÚDE PORTO', dueDay: 1, contractType: 'MENSAL' },
  { id: 'cf-003', title: 'ADVOGADA ROBERTA', dueDay: 3, contractType: 'MENSAL' },
  { id: 'cf-004', title: 'INTERNET', dueDay: 5, contractType: 'MENSAL' },
  { id: 'cf-005', title: 'METROMED', dueDay: 5, contractType: 'MENSAL' },
  { id: 'cf-006', title: 'DI LIFE', dueDay: 5, contractType: 'MENSAL' },
  { id: 'cf-007', title: 'IPTU - RECEITA FEDERAL', dueDay: 9, contractType: 'QUINZENAL' },
  { id: 'cf-008', title: 'PLANO DE SAÚDE NOTRE DAME', dueDay: 10, contractType: 'MENSAL' },
  { id: 'cf-009', title: 'PLANO DE SAÚDE NOTRE DAME', dueDay: 10, contractType: 'MENSAL' },
  { id: 'cf-010', title: 'ESCOLA CLARA', dueDay: 10, contractType: 'MENSAL' },
  { id: 'cf-011', title: 'ROTAEXATA', dueDay: 10, contractType: 'MENSAL' },
  { id: 'cf-012', title: 'PSICÓLOGA NANCY', dueDay: 12, contractType: 'MENSAL' },
  { id: 'cf-013', title: 'ÁGUA BRÁS', dueDay: 14, contractType: 'MENSAL' },
  { id: 'cf-014', title: 'ASSINATURA INFOJOBS', dueDay: 15, contractType: 'MENSAL' },
  { id: 'cf-015', title: 'GOTO', dueDay: 15, contractType: 'MENSAL' },
  { id: 'cf-016', title: 'ÁGUA EDMUNDO', dueDay: 16, contractType: 'MENSAL' },
  { id: 'cf-017', title: 'CARTÃO CAIXA', dueDay: 16, contractType: 'MENSAL' },
  { id: 'cf-018', title: 'ENERGIA BRÁS', dueDay: 18, contractType: 'MENSAL' },
  { id: 'cf-019', title: 'CONSIGAS', dueDay: 19, contractType: 'MENSAL' },
  { id: 'cf-020', title: 'IMPOSTOS E ACORDOS', dueDay: 20, contractType: 'QUINZENAL' },
  { id: 'cf-021', title: 'CONTABILIDADE', dueDay: 20, contractType: 'MENSAL' },
  { id: 'cf-022', title: 'METROMED', dueDay: 20, contractType: 'MENSAL' },
  { id: 'cf-023', title: 'IPTU - RECEITA FEDERAL', dueDay: 20, contractType: 'QUINZENAL' },
  { id: 'cf-024', title: 'LOVELY ALUGUEL BRÁS', dueDay: 20, contractType: 'MENSAL' },
  { id: 'cf-025', title: 'QUADRA DE FUTEBOL', dueDay: 20, contractType: 'MENSAL' },
  { id: 'cf-026', title: 'AUVO', dueDay: 25, contractType: 'MENSAL' },
  { id: 'cf-027', title: 'CONDOMÍNIO BURITI', dueDay: 25, contractType: 'MENSAL' },
  { id: 'cf-028', title: 'ALUGUEL IMPRESSORA MA MAX', dueDay: 25, contractType: 'MENSAL' },
  { id: 'cf-029', title: 'IMPOSTOS E ACORDOS', dueDay: 30, contractType: 'QUINZENAL' },
  { id: 'cf-030', title: 'ESCOLA SAMUEL E DANIEL', dueDay: 30, contractType: 'MENSAL' },
  { id: 'cf-031', title: 'CAPRICE', dueDay: 30, contractType: 'MENSAL' },
]

const WEEKLY_ACCOUNTS = [
  { id: 'cf-032', title: 'CABELO ANDERSON DEOMIRO', date: '2026-07-24' },
] as const

export const PENDING_ACCOUNTS: PendingAccount[] = [
  { id: 'cf-033', title: 'JOSÉ PROCESSO', note: 'Vencimento marcado como “VER” na planilha' },
  { id: 'cf-034', title: 'ÁGUA DALMO', note: 'Vencimento não informado na planilha' },
  { id: 'cf-035', title: 'ENERGIA EDMUNDO', note: 'Vencimento não informado na planilha' },
  { id: 'cf-036', title: 'TELEFONE', note: 'Vencimento não informado na planilha' },
  { id: 'cf-037', title: 'CURSO', note: 'Vencimento não informado na planilha' },
]

function toDateKey(year: number, month: number, day: number) {
  const lastDay = new Date(year, month + 1, 0).getDate()
  return [year, String(month + 1).padStart(2, '0'), String(Math.min(day, lastDay)).padStart(2, '0')].join('-')
}

function addItem(
  agenda: Record<string, AgendaEntry>,
  date: string,
  item: AgendaItem,
) {
  const entry = agenda[date] ?? {
    date,
    qty: 0,
    valor: 0,
    pago: 0,
    saldo: 0,
    diasAtraso: 0,
    items: [],
  }
  entry.items.push(item)
  entry.qty = entry.items.length
  agenda[date] = entry
}

function buildAgendaData() {
  const agenda: Record<string, AgendaEntry> = {}
  const startYear = 2025
  const endYear = 2030

  for (let year = startYear; year <= endYear; year++) {
    for (let month = 0; month < 12; month++) {
      const monthStr = String(month + 1).padStart(2, '0')

      for (const account of FIXED_ACCOUNTS) {
        const itemCod = `${account.id}-${year}-${monthStr}`
        const dateKey = toDateKey(year, month, account.dueDay)

        addItem(agenda, dateKey, {
          cod: itemCod,
          forn: account.title,
          parc: account.contractType,
          forma: account.contractType,
          valor: 0,
          pago: 0,
          saldo: 0,
          recurrence: 'monthly',
        })
      }
    }
  }

  for (let year = startYear; year <= endYear; year++) {
    const startDate = new Date(year, 0, 1)
    const endDate = new Date(year, 11, 31)
    const current = new Date(startDate)

    while (current.getDay() !== 5) {
      current.setDate(current.getDate() + 1)
    }

    while (current <= endDate) {
      const dateKey = [
        current.getFullYear(),
        String(current.getMonth() + 1).padStart(2, '0'),
        String(current.getDate()).padStart(2, '0'),
      ].join('-')

      const itemCod = `cf-032-${dateKey}`

      addItem(agenda, dateKey, {
        cod: itemCod,
        forn: 'CABELO ANDERSON DEOMIRO',
        parc: 'SEMANAL',
        forma: 'SEMANAL',
        valor: 0,
        pago: 0,
        saldo: 0,
        recurrence: 'weekly',
      })

      current.setDate(current.getDate() + 7)
    }
  }

  return agenda
}

export const AGENDA_DATA: Record<string, AgendaEntry> = buildAgendaData()
