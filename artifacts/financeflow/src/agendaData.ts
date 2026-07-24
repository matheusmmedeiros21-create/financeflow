// Base substituída integralmente pela planilha atualizada "relação de datas contas fixas fuza - Copia.xlsx".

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

type WeeklyAccount = {
  id: string
  title: string
  weekday: number
}

const FIXED_ACCOUNTS: FixedAccount[] = [
  {
    "id": "cf-001",
    "title": "SISTEMA SIGE",
    "dueDay": 1,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-002",
    "title": "ADVOGADA ROBERTA",
    "dueDay": 3,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-003",
    "title": "SABESP AGUA DALMO",
    "dueDay": 3,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-004",
    "title": "PLANO DE SAUDE PORTO",
    "dueDay": 5,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-005",
    "title": "METROMED ELEVADORES",
    "dueDay": 5,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-006",
    "title": "METROMED ELEVADORES",
    "dueDay": 19,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-007",
    "title": "METROMED MANUTENÇÃO",
    "dueDay": 30,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-008",
    "title": "DI LIFE SALA DE PROJETOS",
    "dueDay": 5,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-009",
    "title": "DI LIFE ELEVADORES",
    "dueDay": 5,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-010",
    "title": "PLANO DE SAUDE NOTRE DAME",
    "dueDay": 10,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-011",
    "title": "PLANO DE SAUDE NOTRE DAME",
    "dueDay": 10,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-012",
    "title": "ESCOLA CLARA",
    "dueDay": 10,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-013",
    "title": "ROTAEXATA",
    "dueDay": 10,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-014",
    "title": "CURSO S.K",
    "dueDay": 10,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-015",
    "title": "UNIVERSO ONLINE ATÉ JULHO",
    "dueDay": 10,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-016",
    "title": "PSICOLOGA NANCY",
    "dueDay": 12,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-017",
    "title": "SABESP AGUA BRÁS",
    "dueDay": 14,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-018",
    "title": "ASSINATURA INFOJOBS ATÉ 19/08",
    "dueDay": 15,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-019",
    "title": "GOTO",
    "dueDay": 15,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-020",
    "title": "TELEFONE VIVO-SERRALHERIA FIBRA 300",
    "dueDay": 15,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-021",
    "title": "SABESP AGUA EDMUNDO",
    "dueDay": 16,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-022",
    "title": "CARTÃO CAIXA",
    "dueDay": 16,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-023",
    "title": "TELEFONE VIVO-QUETER/FUZA-99937-0069",
    "dueDay": 17,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-024",
    "title": "TELEFONE VIVO-SERRALHERIA 4 CHIPS",
    "dueDay": 17,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-025",
    "title": "ENERGIA BRÁS",
    "dueDay": 6,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-026",
    "title": "CONSIGAS",
    "dueDay": 19,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-027",
    "title": "CONT ANDERSON ALEX ALENCAR HOLDING",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-028",
    "title": "CONTABILIDADE ANDERSON ALEX ALENCAR ELEVADORES",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-029",
    "title": "CONTABILIDADE ANDERSON ALEX ALENCAR MANUTENÇÃO",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-030",
    "title": "CONTABILIDADE ANDERSON ALEX ALENCAR SERRALHERIA",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-031",
    "title": "LOVELY ALUGUEL BRÁS",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-032",
    "title": "QUADRA DE FUTEBOL",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-033",
    "title": "ENEL ENERGIA EDMUNDO",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-034",
    "title": "ELEKTRO NEOENERGIA",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-035",
    "title": "FOMENT CONNECTION",
    "dueDay": 20,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-036",
    "title": "TELEFONE VIVO-MANUTENÇÃO-FIBRA 300",
    "dueDay": 21,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-037",
    "title": "AUVO",
    "dueDay": 25,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-038",
    "title": "CONDOMINIO BURITI",
    "dueDay": 25,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-039",
    "title": "ALUGUEL IMPRESSORA MA MAX",
    "dueDay": 25,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-040",
    "title": "REP RELOGIOS",
    "dueDay": 25,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-041",
    "title": "TELEFONE VIVO-ELEVADORES-31 CHIPS",
    "dueDay": 25,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-042",
    "title": "ESCOLA DANIEL",
    "dueDay": 30,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-043",
    "title": "ESCOLA SAMUEL",
    "dueDay": 30,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-044",
    "title": "CAPRICE",
    "dueDay": 30,
    "contractType": "MENSAL"
  },
  {
    "id": "cf-046",
    "title": "OLIMPIO ERICK",
    "dueDay": 1,
    "contractType": "MENSAL"
  }
]

const WEEKLY_ACCOUNTS: WeeklyAccount[] = [
  {
    "id": "cf-045",
    "title": "OLIMPIO ERICK",
    "weekday": 5
  },
  {
    "id": "cf-047",
    "title": "CABELO ANDERSON DEOMIRO",
    "weekday": 5
  }
]

export const PENDING_ACCOUNTS: PendingAccount[] = [
  {
    "id": "cf-048",
    "title": "JOSÉ PROCESSO",
    "note": "12 E 24"
  },
  {
    "id": "cf-049",
    "title": "IPTU SP",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-050",
    "title": "IPTU BERTIOGA",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-051",
    "title": "ARIANE IPTU",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-052",
    "title": "ELEVADORES IPTU",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-053",
    "title": "ARIANE DAS SIMPLES NACIONAL",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-054",
    "title": "ARIANE DARF UNIFICADA",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-055",
    "title": "ARIANE FGTS/RECISÓRIO",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-056",
    "title": "ELEVADORES  DAS SIMPLES NACIONAL",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-057",
    "title": "ELEVADORES DARF UNIFICADA",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-058",
    "title": "ELEVADORES  FGTS/RECISÓRIO",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-059",
    "title": "ELEVADORES ICMS",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-060",
    "title": "ELEVADORES  ACORDO DARF PREV",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-061",
    "title": "ELEVADORES  ACORDO PARCELADO",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-062",
    "title": "ELEVADORES  ACORDO 2021",
    "note": "Sem data fixa na planilha"
  },
  {
    "id": "cf-063",
    "title": "ELEVADORES  ACORDO PGFN",
    "note": "Sem data fixa na planilha"
  }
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
  const agenda = {}
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const endYear = currentYear + 4

  for (let year = currentYear; year <= endYear; year++) {
    const startM = (year === currentYear) ? currentMonth : 0
    for (let month = startM; month < 12; month++) {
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

  for (let year = currentYear; year <= endYear; year++) {
    const startDate = (year === currentYear)
      ? new Date(year, currentMonth, 1)
      : new Date(year, 0, 1)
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

      for (const account of WEEKLY_ACCOUNTS) {
        const itemCod = `${account.id}-${dateKey}`

        addItem(agenda, dateKey, {
          cod: itemCod,
          forn: account.title,
          parc: 'SEMANAL',
          forma: 'SEMANAL',
          valor: 0,
          pago: 0,
          saldo: 0,
          recurrence: 'weekly',
        })
      }

      current.setDate(current.getDate() + 7)
    }
  }

  return agenda
}

export const AGENDA_DATA: Record<string, AgendaEntry> = buildAgendaData()
