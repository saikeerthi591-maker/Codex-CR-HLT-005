'use client'

import { useState } from 'react'
import { createWorker } from 'tesseract.js'
import { FileText, Loader2, Upload, X } from 'lucide-react'
import type { DocumentRecord, PatientSession } from '@/lib/medikiosk'

const languages = [{ value: 'eng', label: 'English' }, { value: 'hin', label: 'Hindi' }, { value: 'kan', label: 'Kannada' }]
const allowed = ['image/jpeg', 'image/png']
type Props = { session: PatientSession; onChange: (session: PatientSession) => void }

export function LocalOcrDocument({ session, onChange }: Props) {
  const [language, setLanguage] = useState('eng')
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function processFile(file: File) {
    setError(''); setBusy(true); setProgress('Preparing document')
    if (!allowed.includes(file.type)) { setError(file.type === 'application/pdf' ? 'PDF OCR is not currently supported. Please upload a JPG, JPEG, or PNG image.' : 'Unsupported file type. Please upload a JPG, JPEG, or PNG image.'); setBusy(false); return }
    if (file.size > 10 * 1024 * 1024) { setError('This file is larger than 10 MB.'); setBusy(false); return }
    const id = crypto.randomUUID()
    const base: DocumentRecord = { id, filename: file.name, type: file.type, size: file.size, uploadedAt: new Date().toISOString(), status: 'processing', ocrLanguage: language, ocrText: '', ocrVerified: false }
    onChange({ ...session, documents: [...session.documents, base] })
    try {
      setProgress('Loading OCR engine')
      const worker = await createWorker(language, 1, { logger: message => { if (message.status === 'recognizing text') setProgress('Recognizing text') } })
      setProgress('Recognizing text')
      const result = await worker.recognize(file)
      await worker.terminate()
      setProgress('Processing result')
      const updated = { ...base, status: 'ready' as const, ocrText: result.data.text.trim() }
      onChange({ ...session, documents: [...session.documents, updated] })
      setProgress('Completed')
    } catch { setError('OCR failed. Please retry this document.'); onChange({ ...session, documents: session.documents.filter(document => document.id !== id) }) } finally { setBusy(false) }
  }

  return <div>
    <div className="mt-7 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-6 text-center">
      <Upload className="mx-auto text-primary" size={30}/><p className="mt-3 font-semibold">Upload an image document</p><p className="mt-1 text-sm text-muted-foreground">JPG, JPEG, or PNG · maximum 10 MB</p>
      <label className="mt-4 inline-flex min-h-12 cursor-pointer items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground">Choose image<input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="sr-only" disabled={busy} onChange={event => { const file = event.target.files?.[0]; if (file) void processFile(file); event.currentTarget.value = '' }}/></label>
      <div className="mx-auto mt-5 max-w-xs text-left"><label className="text-sm font-medium">OCR language<select value={language} disabled={busy} onChange={event => setLanguage(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-input bg-background px-3"><option value="eng">English</option><option value="hin">Hindi</option><option value="kan">Kannada</option></select></label></div>
      <p className="mt-4 text-xs font-semibold text-teal">Tesseract.js OCR — Local</p>
    </div>
    {busy && <div className="mt-4 flex items-center gap-3 rounded-xl bg-secondary p-4 text-sm font-medium" role="status"><Loader2 className="animate-spin" size={18}/>{progress}</div>}
    {error && <div className="mt-4 flex items-start justify-between gap-4 rounded-xl border border-red/30 bg-red/5 p-4 text-sm text-red-foreground" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={17}/></button></div>}
    <div className="mt-6 grid gap-4">{session.documents.length ? session.documents.map(document => <DocumentResult key={document.id} document={document} session={session} onChange={onChange}/>) : <p className="rounded-xl bg-secondary p-4 text-center text-sm text-muted-foreground">No documents uploaded.</p>}</div>
  </div>
}

function DocumentResult({ document, session, onChange }: { document: DocumentRecord; session: PatientSession; onChange: (session: PatientSession) => void }) {
  const update = (patch: Partial<DocumentRecord>) => onChange({ ...session, documents: session.documents.map(item => item.id === document.id ? { ...item, ...patch } : item) })
  return <div className="rounded-2xl border border-border p-4"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><FileText className="text-teal" size={22}/><div><p className="font-medium">{document.filename}</p><p className="text-xs text-muted-foreground">Tesseract.js OCR · {document.ocrLanguage} · Physician verification required.</p></div></div><button onClick={() => onChange({ ...session, documents: session.documents.filter(item => item.id !== document.id) })} aria-label={`Remove ${document.filename}`}><X size={18}/></button></div>{document.status === 'processing' ? <p className="mt-4 text-sm text-muted-foreground">Processing document…</p> : <><p className="mt-4 text-xs font-semibold text-teal">OCR extracted — Physician verification required.</p><textarea value={document.ocrText || 'No readable text was detected in this document.'} onChange={event => update({ ocrText: event.target.value, ocrVerified: false })} className="mt-2 min-h-32 w-full rounded-xl border border-input bg-background p-3 text-sm leading-6" aria-label={`Extracted text from ${document.filename}`}/><p className="mt-2 text-xs text-muted-foreground">Review the extracted text before saving. OCR assistance is not a diagnosis.</p></>}</div>
}
