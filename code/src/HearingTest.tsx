import { useEffect, useRef, useState, type RefObject } from 'react'
import { copy, type Language } from './translations'

const low = 100
const high = 20000
const rate = 300
const duration = (high - low) / rate
const level = .035
const thresholds = [17500, 15000, 13500, 12000, 10000, 1000]

type Run = { context: AudioContext; start: number; frame: number; tone?: OscillatorNode; gain?: GainNode }
type Result = { hz: number; reachedLimit: boolean }

function heardFrequency(run: Run) {
  const output = run.context.getOutputTimestamp?.().contextTime
  const now = output && output > 0 ? output : run.context.currentTime
  return Math.min(high, Math.max(low, Math.floor(low + (now - run.start) * rate)))
}

function release(run: Run, immediate = false) {
  cancelAnimationFrame(run.frame)
  const { context, tone, gain } = run
  if (!immediate && tone && gain && context.state === 'running' && context.currentTime >= run.start + .12 && context.currentTime < run.start + duration) {
    const now = context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(0, now, .006)
    tone.onended = () => { void context.close().catch(() => {}) }
    tone.stop(now + .04)
  } else {
    if (tone) tone.disconnect()
    void context.close().catch(() => {})
  }
}

export default function HearingTest({ dialog, trigger, language, onStart }: {
  dialog: RefObject<HTMLDialogElement | null>
  trigger: RefObject<HTMLButtonElement | null>
  language: Language
  onStart: () => void
}) {
  const t = copy[language].hearingTest
  const [stage, setStage] = useState<'idle' | 'waiting' | 'running' | 'result'>('idle')
  const [hz, setHz] = useState(low)
  const [result, setResult] = useState<Result | null>(null)
  const [notice, setNotice] = useState<'error' | 'interrupted' | null>(null)
  const [share, setShare] = useState<'copied' | 'manual' | null>(null)
  const run = useRef<Run | null>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const captionField = useRef<HTMLInputElement>(null)
  const format = new Intl.NumberFormat(language).format
  const age = result ? t.ages[thresholds.findIndex(threshold => result.hz >= threshold)] ?? t.inconclusive : ''
  const caption = result ? t.shareCaption(format(result.hz), age) : ''

  function stop(immediate = false) {
    const active = run.current
    if (!active) return
    run.current = null
    release(active, immediate)
  }

  function reset() {
    stop(true)
    setNotice(null)
    setShare(null)
    setResult(null)
    setHz(low)
    setStage('idle')
  }

  function finish(hzValue: number, reachedLimit: boolean) {
    stop()
    setResult({ hz: hzValue, reachedLimit })
    setStage('result')
  }

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden && run.current) {
        stop(true)
        setStage('idle')
        setNotice('interrupted')
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      stop(true)
    }
  }, [])

  useEffect(() => {
    if (!dialog.current?.open) return
    if (stage === 'result') resultHeading.current?.focus()
    else if (stage === 'running' || stage === 'idle') primary.current?.focus()
  }, [dialog, stage])

  useEffect(() => {
    if (share === 'manual') captionField.current?.select()
  }, [share])

  async function start() {
    if (run.current) return
    reset()
    onStart()
    setStage('waiting')
    let active: Run | undefined
    try {
      const context = new AudioContext()
      active = { context, start: Infinity, frame: 0 }
      const test = active
      run.current = test
      await context.resume()
      if (run.current !== test) return
      if (context.sampleRate <= high * 2) throw new Error('Output sample rate is too low for the test')
      const tone = context.createOscillator()
      const gain = context.createGain()
      const startTime = context.currentTime + .4
      const endTime = startTime + duration
      Object.assign(test, { tone, gain, start: startTime })
      tone.type = 'sine'
      tone.frequency.setValueAtTime(low, startTime)
      tone.frequency.linearRampToValueAtTime(high, endTime)
      gain.gain.value = 0
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(level, startTime + .12)
      gain.gain.setValueAtTime(level, endTime)
      gain.gain.linearRampToValueAtTime(0, endTime + .06)
      tone.connect(gain).connect(context.destination)
      tone.start(startTime)
      tone.stop(endTime + .07)
      // A separate diagnostic tone must never continue if its audio session is interrupted.
      context.onstatechange = () => {
        if (run.current === test && context.state !== 'running') {
          stop(true)
          setStage('idle')
          setNotice('interrupted')
        }
      }
      let started = false
      let previous = low
      function tick() {
        if (run.current !== test) return
        if (!started && context.currentTime >= startTime + .12) {
          started = true
          setStage('running')
        }
        const current = heardFrequency(test)
        if (current === high) { finish(current, true); return }
        if (current - previous >= 20) {
          previous = current
          setHz(current)
        }
        test.frame = requestAnimationFrame(tick)
      }
      test.frame = requestAnimationFrame(tick)
    } catch {
      if (active && run.current !== active) return
      stop(true)
      setStage('idle')
      setNotice('error')
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption)
      setShare('copied')
    } catch { setShare('manual') }
  }

  const close = () => { reset(); dialog.current?.close() }
  const strongButton = 'min-h-11 rounded-xl bg-[#99efd6] px-4 py-2 text-sm font-bold text-[#102822] hover:bg-[#beffe9]'
  const quietButton = 'inline-flex min-h-11 items-center rounded-xl border border-[#39535e] px-4 py-2 text-sm font-semibold text-[#d0e5e8] hover:bg-[#203744]'
  const active = stage === 'waiting' || stage === 'running'

  return <dialog ref={dialog} id="hearing-test" aria-labelledby="hearing-test-title"
    onCancel={event => { event.preventDefault(); close() }}
    onClose={() => trigger.current?.focus()}
    className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain rounded-[24px] border border-[#355660] bg-[#111f2c] p-5 text-[#edf4f8] shadow-2xl backdrop:bg-[#050a11]/80 sm:p-6">
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-bold tracking-[.18em] text-[#a5e5d8] uppercase">FrequencyMax</p>
        <h2 id="hearing-test-title" className="mt-1 font-display text-3xl font-semibold tracking-[-.045em]">{t.title}</h2>
      </div>
      <button type="button" onClick={close} aria-label={copy[language].close} className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#34515b] text-[#c9dce1] hover:bg-[#213844]">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </div>
    {result ? <>
      <div className="rounded-2xl border border-[#426c67] bg-[radial-gradient(ellipse_at_top,#234644,#152832_75%)] p-5">
        <p className="text-sm font-medium text-[#b9d7d8]">{t.result}</p>
        <h3 ref={resultHeading} tabIndex={-1} className="mt-1 rounded-sm font-display text-3xl font-semibold tracking-[-.045em] text-[#b6f2de] focus-visible:outline-2">{age}</h3>
        <p className="mt-4 border-t border-[#35585a] pt-3 text-sm text-[#d0e5e8]">{result.reachedLimit ? t.limit : t.measured}: <strong className="tabular-nums">{format(result.hz)} Hz</strong></p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[#b9cdd7]">{t.disclaimer}</p>
      <p className="mt-4 text-sm font-semibold text-[#d0e9e8]">{t.shareHint}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={strongButton} onClick={copyCaption}>{t.copy}</button>
        <a href="https://www.instagram.com/serdaremrx/" target="_blank" rel="noopener noreferrer" className={quietButton}>{t.instagram}</a>
      </div>
      {share === 'copied' && <p role="status" className="mt-2 text-sm text-[#a5e5d8]">{t.copied}</p>}
      {share === 'manual' && <input ref={captionField} className="mt-2 min-h-11 w-full rounded-lg border border-[#39535e] bg-[#142630] px-3 text-sm" aria-label={t.copy} readOnly value={caption} />}
      <button type="button" onClick={reset} className="mt-3 min-h-11 rounded-lg px-2 text-sm font-semibold text-[#a5e5d8] hover:text-white">{t.retry}</button>
    </> : <>
      {active ? <div className="rounded-2xl border border-[#385a62] bg-[#142b34] p-5">
        <p className="text-sm font-medium text-[#b9d7d8]">{t.current}</p>
        <p className="mt-1 font-display text-4xl font-semibold tracking-[-.045em] text-[#b6f2de] tabular-nums">{format(hz)} <span className="text-lg">Hz</span></p>
        <div aria-hidden="true" className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#36515b]"><div className="h-full rounded-full bg-[#99efd6]" style={{ width: `${(hz - low) / (high - low) * 100}%` }} /></div>
        <div aria-hidden="true" className="mt-2 flex justify-between gap-2 text-sm text-[#b9cdd7]"><span>{format(low)} Hz</span><span>{format(high)} Hz</span></div>
      </div> : <>
        <p className="font-display text-xl font-semibold text-[#b6f2de]">{t.subtitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-[#d0e5e8]">{t.intro}</p>
      </>}
      <p className="mt-4 rounded-xl border border-[#334e59] bg-[#142630] px-3 py-2 text-sm leading-relaxed text-[#b9cdd7]">{t.safety}</p>
      {notice && <p role="alert" className="mt-3 text-sm text-[#ffd0c8]">{notice === 'error' ? copy[language].audioError : t.interrupted}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {stage === 'waiting' ? <p role="status" className="pr-2 text-sm text-[#b9d7d8]">{t.warmup}</p> : stage === 'running'
          ? <button ref={primary} type="button" className={strongButton} onClick={() => { if (run.current) finish(heardFrequency(run.current), false) }}>{t.stopHearing}</button>
          : <button ref={primary} autoFocus type="button" className={strongButton} onClick={() => { void start() }}>{t.start}</button>}
        {active && <button type="button" className={quietButton} onClick={reset}>{t.cancel}</button>}
      </div>
    </>}
  </dialog>
}
