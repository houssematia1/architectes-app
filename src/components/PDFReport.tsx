import {
  Document, Page, Text, View, Image, StyleSheet, Font,
} from '@react-pdf/renderer'
import type { Project, Phase, Transaction, CompanyPublic } from '@/types'

// ── Helpers ──────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  ouvrier:     'Ouvrier',
  materiel:    'Matériel',
  gros_oeuvre: 'Gros œuvre',
  menuiserie:  'Menuiserie',
  plomberie:   'Plomberie',
  electricite: 'Électricité',
  carrelage:   'Carrelage',
  peinture:    'Peinture',
  transport:   'Transport',
  honoraires:  'Honoraires',
  equipement:  'Équipements',
  autre:       'Autre',
}

function fmt(n: number) {
  return new Intl.NumberFormat('fr-TN', { minimumFractionDigits: 0 }).format(n) + ' TND'
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function progressColor(p: number) {
  if (p === 100) return '#16a34a'
  if (p >= 50)   return '#1d4ed8'
  if (p >= 20)   return '#d97706'
  return '#dc2626'
}

// ── Styles ───────────────────────────────────────────────────────────

const C = {
  primary:  '#1E40AF',
  success:  '#16a34a',
  danger:   '#dc2626',
  slate900: '#0f172a',
  slate700: '#334155',
  slate500: '#64748b',
  slate300: '#cbd5e1',
  slate100: '#f1f5f9',
  white:    '#ffffff',
}

const s = StyleSheet.create({
  page:         { fontFamily: 'Helvetica', backgroundColor: C.white, paddingBottom: 40 },
  accent:       { height: 4, backgroundColor: C.primary },
  header:       { flexDirection: 'row', alignItems: 'center', padding: '16 20 12 20', borderBottomWidth: 1, borderBottomColor: C.slate100 },
  logo:         { width: 40, height: 40, borderRadius: 8, objectFit: 'contain' },
  logoPlaceholder: { width: 40, height: 40, borderRadius: 8, backgroundColor: C.slate100, justifyContent: 'center', alignItems: 'center' },
  companyBlock: { flex: 1, marginLeft: 10 },
  companyLabel: { fontSize: 7, color: C.slate500, textTransform: 'uppercase', letterSpacing: 1 },
  companyName:  { fontSize: 13, fontFamily: 'Helvetica-Bold', color: C.slate900, marginTop: 1 },
  headerDate:   { fontSize: 8, color: C.slate500 },

  projectBand:  { backgroundColor: C.primary, padding: '14 20' },
  projectLabel: { fontSize: 7, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3 },
  projectName:  { fontSize: 18, fontFamily: 'Helvetica-Bold', color: C.white },
  clientName:   { fontSize: 10, color: '#bfdbfe', marginTop: 2 },

  body:         { padding: '16 20 0 20' },

  sectionTitle: { fontSize: 8, fontFamily: 'Helvetica-Bold', color: C.slate500, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, marginTop: 14 },

  // Summary cards
  summaryRow:   { flexDirection: 'row', gap: 8 },
  summaryCard:  { flex: 1, borderRadius: 8, padding: '10 12' },
  summaryLabel: { fontSize: 7, color: C.slate500, marginBottom: 3 },
  summaryAmt:   { fontSize: 14, fontFamily: 'Helvetica-Bold' },

  // Phases table
  tableHeader:  { flexDirection: 'row', backgroundColor: C.slate100, borderRadius: 6, padding: '5 8', marginBottom: 4 },
  tableRow:     { flexDirection: 'row', padding: '7 8', borderBottomWidth: 1, borderBottomColor: C.slate100 },
  col1:         { flex: 3 },
  col2:         { flex: 2, alignItems: 'flex-end' },
  col3:         { flex: 2, alignItems: 'flex-end' },
  col4:         { flex: 1.5, alignItems: 'flex-end' },
  thText:       { fontSize: 7, color: C.slate500, fontFamily: 'Helvetica-Bold' },
  tdText:       { fontSize: 8, color: C.slate700 },
  tdBold:       { fontSize: 8, fontFamily: 'Helvetica-Bold' },

  // Progress bar
  progressTrack: { height: 4, backgroundColor: C.slate100, borderRadius: 2, marginTop: 3 },
  progressFill:  { height: 4, borderRadius: 2 },

  // Transactions
  txRow:        { flexDirection: 'row', alignItems: 'flex-start', padding: '5 8', borderBottomWidth: 1, borderBottomColor: C.slate100 },
  txDate:       { width: 52, fontSize: 7, color: C.slate500 },
  txCat:        { width: 60, fontSize: 7, color: C.slate500 },
  txDesc:       { flex: 1, fontSize: 8, color: C.slate700 },
  txAmt:        { width: 72, fontSize: 8, fontFamily: 'Helvetica-Bold', textAlign: 'right' },

  footer:       { position: 'absolute', bottom: 14, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.slate100, paddingTop: 6 },
  footerText:   { fontSize: 7, color: C.slate300 },
})

// ── PDF Document ─────────────────────────────────────────────────────

export interface PDFReportProps {
  project:      Project
  company:      CompanyPublic | null
  phases:       Phase[]
  transactions: Transaction[]
}

export function PDFReport({ project, company, phases, transactions }: PDFReportProps) {
  const today       = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
  const totalIncome = phases.reduce((s, p) => s + (p.total_income  ?? 0), 0)
  const totalExpense= phases.reduce((s, p) => s + (p.total_expense ?? 0), 0)
  const balance     = totalIncome - totalExpense

  const txByPhase   = transactions.reduce<Record<string, Transaction[]>>((acc, t) => {
    if (!acc[t.phase_id]) acc[t.phase_id] = []
    acc[t.phase_id].push(t)
    return acc
  }, {})

  const accentColor = company?.primary_color ?? C.primary

  return (
    <Document title={`Rapport ${project.name} — ${today}`} author={company?.name}>
      <Page size="A4" style={s.page}>

        {/* Top accent */}
        <View style={[s.accent, { backgroundColor: accentColor }]} />

        {/* Header */}
        <View style={s.header}>
          {company?.logo_url
            ? <Image src={company.logo_url} style={s.logo} />
            : <View style={s.logoPlaceholder} />}
          <View style={s.companyBlock}>
            <Text style={s.companyLabel}>Rapport de chantier</Text>
            <Text style={s.companyName}>{company?.name ?? 'Bureau d\'architecte'}</Text>
          </View>
          <Text style={s.headerDate}>{today}</Text>
        </View>

        {/* Project band */}
        <View style={[s.projectBand, { backgroundColor: accentColor }]}>
          <Text style={s.projectLabel}>Suivi de chantier</Text>
          <Text style={s.projectName}>{project.name}</Text>
          <Text style={s.clientName}>Client : {project.client_name}</Text>
        </View>

        <View style={s.body}>

          {/* Financial summary */}
          <Text style={s.sectionTitle}>Résumé financier</Text>
          <View style={s.summaryRow}>
            <View style={[s.summaryCard, { backgroundColor: '#f0fdf4' }]}>
              <Text style={s.summaryLabel}>Acomptes reçus</Text>
              <Text style={[s.summaryAmt, { color: C.success }]}>{fmt(totalIncome)}</Text>
            </View>
            <View style={[s.summaryCard, { backgroundColor: '#fef2f2' }]}>
              <Text style={s.summaryLabel}>Dépenses</Text>
              <Text style={[s.summaryAmt, { color: C.danger }]}>{fmt(totalExpense)}</Text>
            </View>
            <View style={[s.summaryCard, { backgroundColor: balance >= 0 ? '#eff6ff' : '#fef2f2' }]}>
              <Text style={s.summaryLabel}>Solde</Text>
              <Text style={[s.summaryAmt, { color: balance >= 0 ? accentColor : C.danger }]}>
                {balance >= 0 ? '+' : ''}{fmt(balance)}
              </Text>
            </View>
          </View>

          {/* Phases */}
          <Text style={s.sectionTitle}>Avancement des phases</Text>
          <View style={s.tableHeader}>
            <Text style={[s.thText, s.col1]}>Phase</Text>
            <Text style={[s.thText, s.col2]}>Acomptes</Text>
            <Text style={[s.thText, s.col3]}>Dépenses</Text>
            <Text style={[s.thText, s.col4]}>Avancement</Text>
          </View>

          {phases.map(phase => (
            <View key={phase.id} style={s.tableRow} wrap={false}>
              <View style={s.col1}>
                <Text style={s.tdBold}>{phase.name}</Text>
                <View style={s.progressTrack}>
                  <View style={[s.progressFill, {
                    width: `${phase.progress ?? 0}%`,
                    backgroundColor: progressColor(phase.progress ?? 0),
                  }]} />
                </View>
              </View>
              <View style={s.col2}>
                <Text style={[s.tdText, { color: C.success }]}>{fmt(phase.total_income ?? 0)}</Text>
              </View>
              <View style={s.col3}>
                <Text style={[s.tdText, { color: C.danger }]}>{fmt(phase.total_expense ?? 0)}</Text>
              </View>
              <View style={s.col4}>
                <Text style={[s.tdBold, { color: progressColor(phase.progress ?? 0) }]}>
                  {phase.progress ?? 0}%
                </Text>
              </View>
            </View>
          ))}

          {/* Transactions detail */}
          {phases.map(phase => {
            const txs = txByPhase[phase.id] ?? []
            if (txs.length === 0) return null
            return (
              <View key={`txs-${phase.id}`} wrap={false}>
                <Text style={s.sectionTitle}>{phase.name} — Détail</Text>
                <View style={s.tableHeader}>
                  <Text style={[s.thText, { width: 52 }]}>Date</Text>
                  <Text style={[s.thText, { width: 60 }]}>Catégorie</Text>
                  <Text style={[s.thText, { flex: 1 }]}>Description</Text>
                  <Text style={[s.thText, { width: 72, textAlign: 'right' }]}>Montant</Text>
                </View>
                {txs.map(tx => (
                  <View key={tx.id} style={s.txRow}>
                    <Text style={s.txDate}>{fmtDate(tx.date)}</Text>
                    <Text style={s.txCat}>{tx.category ? CATEGORY_LABELS[tx.category] : '—'}</Text>
                    <Text style={s.txDesc}>{tx.description ?? '—'}</Text>
                    <Text style={[s.txAmt, { color: tx.type === 'income' ? C.success : C.danger }]}>
                      {tx.type === 'income' ? '+' : '-'}{fmt(Number(tx.amount))}
                    </Text>
                  </View>
                ))}
              </View>
            )
          })}

        </View>

        {/* Footer */}
        <View style={s.footer} fixed>
          <Text style={s.footerText}>{company?.name ?? ''} · {project.client_name} · {project.name}</Text>
          <Text style={s.footerText} render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`} />
        </View>

      </Page>
    </Document>
  )
}
