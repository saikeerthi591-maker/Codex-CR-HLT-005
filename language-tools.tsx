'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Languages, Loader2, Mic, MicOff, Volume2 } from 'lucide-react'
import { languageFor, languageOptions } from '@/lib/languages'

export function LanguageSelector({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="flex items-center gap-2 text-xs text-muted-foreground"><Languages size={16} className="text-primary"/><span className="sr-only">Preferred language</span><select aria-label="Preferred language" value={value} onChange={(event) => onChange(event.target.value)} className="max-w-44 rounded-lg border border-border bg-background px-2 py-2 text-xs font-medium text-foreground"><option value="">Language</option>{languageOptions.map((language) => <option key={language.id} value={language.id}>{language.label}</option>)}</select></label>
}

export function VoiceInput({ language, value, onChange }: { language: string; value: string; onChange: (value: string) => void }) {
  const [listening, setListening] = useState(false)
  const [message, setMessage] = useState('')
  const recogRef = useRef<any>(null)
  const locale = useMemo(() => languageFor(language).speech, [language])

  const stop = () => { try { recogRef.current?.stop() } catch {} recogRef.current = null; setListening(false) }

  const start = async () => {
    const win = window as any
    const Recognition = win.SpeechRecognition ?? win.webkitSpeechRecognition
    if (!Recognition) { setMessage('Voice input is not supported in this browser. You can type your answer instead.'); return }
    try { await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { setMessage('Microphone access was denied. Please allow microphone permission and try again.'); return }
    const rec = new Recognition()
    recogRef.current = rec
    rec.lang = locale
    rec.interimResults = true
    rec.continuous = true
    rec.maxAlternatives = 1
    const base = value
    rec.onstart = () => { setListening(true); setMessage(`Listening in ${languageFor(language).native}… Tap again to stop.`) }
    rec.onresult = (event: any) => {
      let interim = ''; let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript
        if (event.results[i].isFinal) final += t; else interim += t
      }
      onChange((base + final || interim).trim())
    }
    rec.onerror = (event: any) => {
      if (event.error === 'no-speech') return
      if (event.error === 'aborted') return
      setMessage('Speech could not be recognized. Please check your microphone or type instead.')
      stop()
    }
    rec.onend = () => { if (recogRef.current) { try { rec.start() } catch {} } else { setListening(false); setMessage('') } }
    try { rec.start() } catch { setMessage('Could not start voice input. Please try again.') }
  }

  const toggle = () => { if (listening) { stop(); setMessage('') } else { start() } }

  return <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={toggle} className={`kiosk-button min-h-12 ${listening ? 'bg-red text-red-foreground' : 'border border-border bg-background text-foreground'}`}><span className="sr-only">{listening ? 'Stop voice input' : 'Start voice input'}</span>{listening ? <MicOff size={18}/> : <Mic size={18}/>} {listening ? 'Listening…' : 'Speak answer'}</button>{message && <span className="text-sm text-muted-foreground" role="status">{message}</span>}</div>
}

export function TranslationPanel({ text, sourceLanguage, onTranslated }: { text: string; sourceLanguage: string; onTranslated?: (value: string) => void }) {
  const [translated, setTranslated] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')

  const LANG_CODES: Record<string, string> = { English:'en', Hindi:'hi', Kannada:'kn', Telugu:'te', Tamil:'ta', Malayalam:'ml', Marathi:'mr', Bengali:'bn', Gujarati:'gu', Punjabi:'pa', Odia:'or', Assamese:'as', Urdu:'ur' }

  const clientFallback = async (t: string, from: string): Promise<string> => {
    const pair = `${LANG_CODES[from] ?? 'auto'}|en`
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=${pair}`)
    const data = await res.json()
    if (data?.responseStatus === 200 && data?.responseData?.translatedText) return data.responseData.translatedText
    throw new Error('fallback failed')
  }

  const translate = async () => {
    const trimmed = text.trim()
    if (!trimmed || sourceLanguage === 'English') { setTranslated(sourceLanguage === 'English' ? text : ''); setStatus('idle'); return }
    if (trimmed.length < 3) { setTranslated(trimmed); setStatus('idle'); return }
    setStatus('loading'); setTranslated('')
    try {
      const response = await fetch('/api/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: trimmed, sourceLanguage, targetLanguage: 'English' }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setTranslated(data.translatedText); onTranslated?.(data.translatedText); setStatus('idle')
    } catch {
      try {
        const fallback = await clientFallback(trimmed, sourceLanguage)
        setTranslated(fallback); onTranslated?.(fallback); setStatus('idle')
      } catch { setStatus('error') }
    }
  }

  useEffect(() => { const timer = setTimeout(translate, 500); return () => clearTimeout(timer) }, [text, sourceLanguage])
  if (!text.trim()) return <div className="mt-4 rounded-xl bg-secondary p-4 text-sm text-muted-foreground">English translation will appear after you enter actual patient text.</div>
  return <div className="mt-4 grid gap-3 rounded-2xl border border-border bg-background p-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Original patient input · {sourceLanguage || 'selected language'}</p><p className="mt-2 whitespace-pre-wrap leading-6">{text}</p></div><div className="border-t border-border pt-3"><p className="text-xs font-semibold uppercase tracking-wider text-primary">English translation</p>{status === 'loading' && <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="animate-spin" size={16}/> Translating actual input…</p>}{status === 'error' && <p className="mt-2 text-sm text-red-foreground" role="alert">Translation failed. The original text is preserved; please retry or continue with physician review.</p>}{translated && <p className="mt-2 leading-6">{translated}</p>}</div></div>
}

export function SpeakButton({ text, language, label = 'Listen' }: { text: string; language: string; label?: string }) {
  const [status, setStatus] = useState<'idle' | 'speaking'>('idle')
  const [message, setMessage] = useState('')
  const uttRef = useRef<SpeechSynthesisUtterance | null>(null)

  const speak = () => {
    if (status === 'speaking') { window.speechSynthesis.cancel(); setStatus('idle'); return }
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) { setMessage('Text-to-speech is not supported in this browser.'); return }
    setMessage('')
    const bcp47 = languageFor(language).speech
    const utt = new SpeechSynthesisUtterance(text)
    uttRef.current = utt
    const doSpeak = () => {
      const voices = window.speechSynthesis.getVoices()
      const voice = voices.find(v => v.lang === bcp47) ?? voices.find(v => v.lang.startsWith(bcp47.split('-')[0])) ?? voices.find(v => v.lang === 'en-IN') ?? null
      utt.voice = voice
      utt.lang = voice ? voice.lang : bcp47
      utt.onstart = () => setStatus('speaking')
      utt.onend = () => setStatus('idle')
      utt.onerror = () => { setStatus('idle'); setMessage('Audio could not be played. Please try again.') }
      window.speechSynthesis.speak(utt)
    }
    if (window.speechSynthesis.getVoices().length > 0) { doSpeak() }
    else { window.speechSynthesis.onvoiceschanged = () => { window.speechSynthesis.onvoiceschanged = null; doSpeak() } }
  }

  const labelText = status === 'speaking' ? 'Playing...' : label
  return <span className="inline-flex items-center gap-2"><button type="button" onClick={speak} disabled={!text} className={`rounded-lg border border-border p-2 text-primary disabled:opacity-40 ${status !== 'idle' ? 'bg-secondary' : ''}`} aria-label={status === 'idle' ? `${label} in ${languageFor(language).native}` : labelText} aria-pressed={status === 'speaking'}><Volume2 size={18}/><span className="text-xs">{labelText}</span></button>{message && <span className="max-w-xs text-xs text-muted-foreground" role="alert">{message}</span>}</span>
}
