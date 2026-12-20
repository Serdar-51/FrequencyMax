import { useCallback, useEffect, useRef, useState } from 'react'
import HearingTest from './HearingTest'
import { copy, languages, translatedFrequencies, translatedLayers, type Copy, type Language } from './translations'

const frequencies = [
  [174, 'Sükûnet', 'Günün temposunu geride bırakıp sessiz bir mola vermek istediğinde tercih edilir. Loş ışıkta birkaç dakika düşük sesle dinleyebilirsin.'],
  [285, 'Yenilenme', 'Yoğun bir günün ardından kendine yeni bir başlangıç alanı açmak için dinlenir. Hafif esneme veya kısa bir dinlenme molasına eşlik edebilir.'],
  [396, 'Serbest Bırakma', 'Gün içinde biriken düşünceleri bir kenara bırakmaya niyet ettiğinde tercih edilir. Dinlerken dikkatini yavaşça nefesine çevirebilirsin.'],
  [417, 'Değişim', 'Bir işten diğerine geçerken veya yeni bir rutine başlarken kısa bir geçiş molasına eşlik edebilir.'],
  [432, 'Denge', 'Güne acele etmeden başlamak ya da akşamı sakin bir ritimle kapatmak isteyenler tarafından tercih edilir. Yağmur sesiyle birlikte dinlemeyi deneyebilirsin.'],
  [528, 'Uyum', 'Kendine sakin bir alan açmak istediğinde meditasyona veya nefes egzersizine eşlik eden bir ton olarak tercih edilir.'],
  [639, 'Bağ Kurma', 'Sevdiklerini düşünmek, minnettarlık günlüğü tutmak ya da sakin bir sohbet öncesi kendine zaman ayırmak için dinlenebilir.'],
  [741, 'Berraklık', 'Zihinsel dağınıklığı bir kenara bırakmaya niyet ettiğinde, tek bir işe odaklanacağın sessiz bir seansa eşlik etmesi için tercih edilir.'],
  [852, 'İçsel Farkındalık', 'Düşüncelerini yargılamadan gözlemlemek istediğinde sessiz meditasyona veya günün sonunda tuttuğun notlara eşlik edebilir.'],
  [963, 'Derin Dinginlik', 'Sessizlik içinde biraz daha uzun kalmak veya bir meditasyon seansını yavaşça tamamlamak istediğinde düşük sesle dinlenebilir.'],
] as const

const brainwaves = [
  [2, 'Delta', 'Bu yavaş ritmi, uyku öncesi rutininin sessiz bir bölümünde düşük sesle dinlemeyi deneyebilirsin.'],
  [6, 'Theta', 'Yavaş bir ritim tercih ettiğinde kısa bir meditasyona veya hayal kurmaya ayırdığın bir molaya eşlik edebilir.'],
  [10, 'Alpha', 'Okuma ya da hafif esneme sırasında düzenli bir arka plan ritmi istediğinde dinleyebilirsin.'],
  [18, 'Beta', 'Daha hızlı bir ritim aradığında kısa bir çalışma seansına veya notlarını düzenlediğin bir molaya eşlik edebilir.'],
  [40, 'Gamma', 'Tek bir işe odaklanırken veya notlarını tekrar ederken bu hızlı ritmi arka planda deneyebilirsin. Odak ya da hafızayı artırdığı kanıtlanmış değildir.'],
  [7.83, 'Schumann Rezonansı', 'Dünya’nın doğal rezonansından ilham alan bu yumuşak ritim, topraklanma molana eşlik edebilir. Ayaklarının yere temasını fark edip nefesini izleyebilirsin.'],
] as const
const frequencyTabs = [
  { id: 'solfeggio' },
  { id: 'brainwaves', text: 'brainwaves' },
  { id: 'custom', text: 'customHz' },
] as const
type FrequencyTab = typeof frequencyTabs[number]['id']
type FrequencyChoice = { hz: number; category: FrequencyTab }
const presets = [...frequencies, ...brainwaves]
const languageKey = 'rezonans-language'
const formatters = {
  tr: new Intl.NumberFormat('tr-TR', { useGrouping: false, maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: 2 }),
  de: new Intl.NumberFormat('de-DE', { useGrouping: false, maximumFractionDigits: 2 }),
}

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageKey)
    return languages.find(({ id }) => id === saved)?.id ?? 'tr'
  } catch { return 'tr' }
}

function frequencyText(language: Language, hz: number) {
  const preset = presets.find(item => item[0] === hz)
  if (!preset) return undefined
  return language === 'tr' ? [preset[1], preset[2]] : translatedFrequencies[language][preset[0]]
}

const layers = [
  { id: 'bird', name: 'Kuş Sesleri', description: 'Sabahın ilk melodileri', color: 'text-[#8ee5c5]', bg: 'bg-[#18332f]' },
  { id: 'piano', name: 'Yumuşak Piyano', description: 'Satie · Gymnopédie No. 1', color: 'text-[#c6b3fb]', bg: 'bg-[#2b2540]' },
  { id: 'forest', name: 'Orman Esintisi', description: 'Yaprakların hışırtısı', color: 'text-[#b5d993]', bg: 'bg-[#283525]' },
  { id: 'rain', name: 'Yağmur', description: 'Usulca düşen damlalar', color: 'text-[#a9c8fa]', bg: 'bg-[#253349]' },
  { id: 'brown', name: 'Kahverengi Gürültü', description: 'Derin ve bas odaklanma sesi', color: 'text-[#f0caac]', bg: 'bg-[#3a2a24]' },
  { id: 'pink', name: 'Pembe Gürültü', description: 'Yumuşak yağmur ve rüzgar dokusu', color: 'text-[#f1bbd5]', bg: 'bg-[#3b2838]' },
] as const

const icons: Record<string, string> = {
  wave: 'M2 12h4l3-7 5 14 3-7h5',
  headphones: 'M3 14v-2a9 9 0 0 1 18 0v2M3 13h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 2 2 0 0 1-2-2zm18 0h-2a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2 2 2 0 0 0 2-2z',
  play: 'M9 5l11 7-11 7z', pause: 'M9 5v14m6-14v14',
  sound: 'M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',
  mute: 'M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5',
  layers: 'm12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5',
  bird: 'M16 7a3 3 0 0 1 5-2l1 2-2 1v3a7 7 0 0 1-7 7H4l5-5H4l-2-3 6 1 5 1zm-3 11v3m-3-3-2 3',
  piano: 'M4 4h16v16H4zm5 0v16m6-16v16M7 4v9h4V4m2 0v9h4V4',
  forest: 'm12 2 5 6h-2l5 6h-4l4 5H4l4-5H4l5-6H7zm0 17v3',
  rain: 'M6 14a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6H6zm1 3-1 3m6-3-1 3m6-3-1 3',
  brown: 'M2 12c4 0 3-6 7-6s3 12 7 12 3-6 6-6',
  pink: 'M3 7h8a2 2 0 1 0-2-2m-6 7h15a2 2 0 1 0-2-2M3 17h10a2 2 0 1 1-2 2',
  info: 'M12 11v5m0-8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  ear: 'M7 8a5 5 0 0 1 10 0c0 2.2-1 3.2-2.3 4.5-1 1-1.7 2.2-1.7 4a3 3 0 0 1-6 0m3-8.5a2 2 0 0 1 4 0c0 1.2-.7 1.9-1.5 2.6M4 7v4',
  arrow: 'M12 5v14m-5-5 5 5 5-5',
}

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>
}

const waves = Array.from({ length: 26 }, (_, i) => {
  const line = Array.from({ length: 231 }, (_, j) => {
    const x = j * 4
    const width = Math.exp(-((x - 455) ** 2) / 83000)
    const crest = 0.76 * Math.exp(-((x - 366) ** 2) / 4600) - 0.85 * Math.exp(-((x - 515) ** 2) / 4400) + 0.43 * Math.exp(-((x - 674) ** 2) / 7000)
    const y = 109 + 70 * crest + width * (i - 12.5) * 3.6 * Math.sin(x / 58 + i * .071) + 6 * Math.sin(x / 37 + i * .12)
    return `${j ? 'L' : 'M'}${x},${y.toFixed(1)}`
  }).join(' ')
  return line
})

function WaveArt({ playing }: { playing: boolean }) {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[65px] h-[228px] overflow-hidden">
    <svg viewBox="0 0 920 215" preserveAspectRatio="none" className={`h-full w-full ${playing ? 'motion-safe:animate-[breathe_5s_ease-in-out_infinite]' : ''}`}>
      <defs>
        <linearGradient id="wave-ink"><stop stopColor="#33b3bd" stopOpacity="0" /><stop offset=".19" stopColor="#287f9c" stopOpacity=".45" /><stop offset=".43" stopColor="#52dcd6" /><stop offset=".59" stopColor="#89f8df" /><stop offset=".79" stopColor="#398eaa" stopOpacity=".65" /><stop offset="1" stopColor="#34979f" stopOpacity="0" /></linearGradient>
      </defs>
      {waves.map((path, i) => <path key={i} d={path} fill="none" stroke="url(#wave-ink)" strokeWidth={i % 5 === 0 ? 1.35 : .8} opacity={i % 5 === 0 ? .76 : .37} />)}
    </svg>
  </div>
}

type TrackStatus = 'idle' | 'loading' | 'ready' | 'error'

function createNoiseBuffer(context: AudioContext, color: 'brown' | 'pink') {
  // Use 44.1 kHz for the pink filter coefficients; Web Audio resamples if needed.
  const sampleRate = 44100
  const frames = sampleRate * 12
  const overlap = sampleRate / 2
  const raw = new Float32Array(frames + overlap)
  const leak = Math.exp(-2 * Math.PI * 32 / sampleRate)
  let brown = 0
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1
    if (color === 'brown') {
      brown = brown * leak + white * (1 - leak)
      raw[i] = brown
    } else {
      // Kellet's pinking filter approximates a 1/f power spectrum.
      b0 = .99886 * b0 + white * .0555179
      b1 = .99332 * b1 + white * .0750759
      b2 = .969 * b2 + white * .153852
      b3 = .8665 * b3 + white * .3104856
      b4 = .55 * b4 + white * .5329522
      b5 = -.7616 * b5 - white * .016898
      raw[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * .5362
      b6 = white * .115926
    }
  }

  const buffer = context.createBuffer(1, frames, sampleRate)
  const samples = buffer.getChannelData(0)
  samples.set(raw.subarray(0, frames))
  // Carry the tail across the loop boundary, then fade it into the beginning.
  for (let i = 0; i < overlap; i++) {
    const angle = (i / (overlap - 1)) * Math.PI / 2
    samples[i] = raw[frames + i] * Math.cos(angle) + raw[i] * Math.sin(angle)
  }

  let sum = 0
  for (const sample of samples) sum += sample
  const mean = sum / frames
  let squares = 0
  let peak = 0
  for (let i = 0; i < frames; i++) {
    samples[i] -= mean
    squares += samples[i] ** 2
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  const gain = Math.min(.05 / Math.sqrt(squares / frames), .25 / peak)
  for (let i = 0; i < frames; i++) samples[i] *= gain
  return buffer
}

function createMixer(report: (index: number, status: TrackStatus) => void, onSystemPause: () => void) {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)

  // Keep the original mixer and expose its real output as a media element for
  // browsers that give media elements a separate background playback policy.
  const media = 'mediaSession' in navigator ? new Audio() : undefined
  const stream = media && 'srcObject' in media && typeof context.createMediaStreamDestination === 'function'
    ? context.createMediaStreamDestination() : undefined
  let mediaRouted = false
  let wantsOutput = false
  let pendingPause: number | undefined
  if (media && stream) {
    media.srcObject = stream.stream
    media.onpause = () => {
      if (media.paused && wantsOutput && mediaRouted) onSystemPause()
    }
  }
  const tone = context.createOscillator()
  const toneGain = context.createGain()
  toneGain.gain.value = .065
  tone.connect(toneGain).connect(master)
  tone.start()

  const carrier = context.createOscillator()
  const pulseEnvelope = context.createGain()
  const pulseOutput = context.createGain()
  const pulseRate = context.createOscillator()
  const pulseDepth = context.createGain()
  carrier.frequency.value = 180
  pulseEnvelope.gain.value = .55
  pulseDepth.gain.value = .42
  pulseOutput.gain.value = 0
  pulseRate.frequency.value = 2
  pulseRate.connect(pulseDepth).connect(pulseEnvelope.gain)
  carrier.connect(pulseEnvelope).connect(pulseOutput).connect(master)
  carrier.start()
  pulseRate.start()

  const controller = new AbortController()
  type Track = {
    active: boolean
    buffer?: AudioBuffer
    pending: boolean
    offset: number
    voice?: { source: AudioBufferSourceNode; gain: GainNode; started: number }
  }
  const tracks: Track[] = layers.map(() => ({ active: false, pending: false, offset: 0 }))

  function start(track: Track) {
    if (!track.active || !track.buffer || track.voice) return
    const now = context.currentTime
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = track.buffer
    source.loop = true
    gain.gain.value = 0
    source.connect(gain).connect(master)
    source.onended = () => { source.disconnect(); gain.disconnect() }
    gain.gain.setTargetAtTime(.58, now, .1)
    source.start(now, track.offset)
    track.voice = { source, gain, started: now }
  }

  async function load(index: number, track: Track) {
    track.pending = true
    report(index, 'loading')
    try {
      const id = layers[index].id
      let buffer: AudioBuffer
      if (id === 'brown' || id === 'pink') {
        buffer = createNoiseBuffer(context, id)
      } else {
        const response = await fetch(`${import.meta.env.BASE_URL}audio/${id}.mp3`, { signal: controller.signal })
        if (!response.ok) throw new Error(`Audio request failed: ${response.status}`)
        buffer = await context.decodeAudioData(await response.arrayBuffer())
      }
      if (controller.signal.aborted) return
      track.buffer = buffer
      start(track)
      report(index, 'ready')
    } catch {
      if (!controller.signal.aborted) report(index, 'error')
    } finally {
      track.pending = false
    }
  }

  return {
    resumeOutput() {
      wantsOutput = true
      window.clearTimeout(pendingPause)
      const audioSession = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (audioSession) {
        try { audioSession.type = 'playback' } catch { /* Optional platform hint. */ }
      }
      const resumed = context.resume()
      if (media && stream) {
        void media.play().then(() => {
          if (wantsOutput && !mediaRouted) {
            master.disconnect(context.destination)
            master.connect(stream)
            mediaRouted = true
          }
        }).catch(() => {
          // Fall back to the original Web Audio output if the stream cannot play.
          if (wantsOutput && mediaRouted) {
            master.disconnect(stream)
            master.connect(context.destination)
            mediaRouted = false
          }
        })
      }
      return resumed
    },
    pauseOutput() {
      wantsOutput = false
      window.clearTimeout(pendingPause)
      // Let the mix fade out before pausing its media element.
      pendingPause = window.setTimeout(() => media?.pause(), 280)
    },
    update(hz: number, pulsing: boolean, playing: boolean, volume: number, enabled: boolean[]) {
      const now = context.currentTime
      if (pulsing) pulseRate.frequency.setTargetAtTime(hz, now, .055)
      else tone.frequency.setTargetAtTime(hz, now, .055)
      toneGain.gain.setTargetAtTime(pulsing ? 0 : .065, now, .055)
      pulseOutput.gain.setTargetAtTime(pulsing ? .065 : 0, now, .055)
      master.gain.setTargetAtTime(playing ? volume * .8 : 0, now, .065)
      tracks.forEach((track, index) => {
        const active = playing && enabled[index]
        if (active !== track.active) {
          track.active = active
          if (active) {
            if (track.buffer) start(track)
            else if (!track.pending) void load(index, track)
          } else if (track.voice && track.buffer) {
            const { source, gain, started } = track.voice
            track.offset = (track.offset + now - started) % track.buffer.duration
            gain.gain.setTargetAtTime(0, now, .045)
            source.stop(now + .25)
            track.voice = undefined
          }
        }
        if (!enabled[index]) track.offset = 0
      })
    },
    close() {
      controller.abort()
      wantsOutput = false
      window.clearTimeout(pendingPause)
      if (media) {
        media.onpause = null
        media.pause()
        media.srcObject = null
      }
      stream?.stream.getTracks().forEach(track => track.stop())
      void context.close()
    },
  }
}

const breathPhases = [
  { label: 'inhale', end: 4 },
  { label: 'hold', end: 8 },
  { label: 'exhale', end: 14 },
] as const

function BreathGuide({ displayHz, mood, t }: { displayHz: string; mood: string; t: Copy }) {
  const [second, setSecond] = useState(0)
  useEffect(() => {
    const started = performance.now()
    const timer = window.setInterval(() => {
      setSecond(Math.floor((performance.now() - started) / 1000) % 14)
    }, 80)
    return () => window.clearInterval(timer)
  }, [])

  const phase = breathPhases.find(item => second < item.end) ?? breathPhases[0]

  return <div className="mt-2 flex flex-col items-center text-center">
    <div className="relative isolate grid size-[164px] place-items-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#568d90]" />
      <div aria-hidden="true" className="absolute inset-[5px] -z-10 rounded-full border border-[#8ae9d2] bg-[#153939] bg-[radial-gradient(circle,#205350,#143235_72%)] shadow-[0_0_34px_#71e9ca42] motion-safe:animate-[breath-guide_14s_ease-in-out_infinite]" />
      <div>
        <p role="status" className="text-sm font-semibold text-[#c3f6e8]">{t[phase.label]}</p>
        <p className="font-display text-3xl leading-none font-semibold tabular-nums">{phase.end - second}<span className="ml-1 text-sm text-[#b7e8e6]">{t.seconds}</span></p>
      </div>
    </div>
    <p className="mt-2 text-sm font-medium text-[#b9d6dc]">{displayHz} Hz · {mood}</p>
  </div>
}

function FrequencyLibrary({ choice, onSelect, language }: { choice: FrequencyChoice; onSelect: (choice: FrequencyChoice) => void; language: Language }) {
  const t = copy[language]
  const [tab, setTab] = useState<FrequencyTab>('solfeggio')
  const [draft, setDraft] = useState('')
  const [inputError, setInputError] = useState(false)
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([])

  return <section id="frekanslar" className="scroll-mt-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div><h2 id="frequency-library-title" className="font-display text-2xl font-semibold tracking-[-.035em]">{t.library}</h2><p className="mt-1 text-sm text-[#afbdcb]">{t.libraryHint}</p></div>
      <div role="tablist" aria-labelledby="frequency-library-title" className="flex max-w-full flex-wrap gap-1 rounded-xl border border-[#2a3948] bg-[#101b27] p-1">
        {frequencyTabs.map((item, index) => <button
          key={item.id} id={`tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1}
          ref={node => { tabButtons.current[index] = node }}
          onClick={() => setTab(item.id)}
          onKeyDown={event => {
            const count = frequencyTabs.length
            const target = event.key === 'ArrowRight' ? (index + 1) % count
              : event.key === 'ArrowLeft' ? (index + count - 1) % count
                : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1
            if (target < 0) return
            event.preventDefault()
            setTab(frequencyTabs[target].id)
            tabButtons.current[target]?.focus()
          }}
          className={`min-h-11 rounded-lg px-2.5 text-sm font-semibold transition ${tab === item.id ? 'bg-[#21423d] text-[#a7f2dd]' : 'text-[#b6c6d4] hover:bg-[#1b2c3a] hover:text-white'}`}
        >{'text' in item ? t[item.text] : `Solfeggio (${frequencies.length})`}</button>)}
      </div>
    </div>

    {frequencyTabs.map(({ id }) => <div key={id} id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={tab !== id}>
      {id === 'custom' ? <form className="rounded-xl border border-[#283949] bg-[#121e2a] p-4 sm:p-5" onSubmit={event => {
        event.preventDefault()
        const value = draft.trim()
        const hz = Number(value.replace(',', '.'))
        if (!/^\d+(?:[.,]\d{1,2})?$/.test(value) || hz < 1 || hz > 20000) {
          setInputError(true)
          event.currentTarget.querySelector('input')?.focus()
          return
        }
        setInputError(false)
        onSelect({ hz, category: 'custom' })
      }}>
        <label htmlFor="custom-hz" className="text-sm font-semibold">{t.enterHz}</label>
        <div className="mt-2 flex flex-wrap gap-2">
          <div className="relative min-w-0 flex-1">
            <input id="custom-hz" type="text" inputMode="decimal" value={draft} placeholder={t.example} maxLength={12} autoComplete="off" aria-invalid={inputError} aria-describedby={inputError ? 'custom-hz-note custom-hz-error' : 'custom-hz-note'} onChange={event => { setDraft(event.target.value); setInputError(false) }} className="h-11 w-full rounded-lg border border-[#415766] bg-[#0d1721] pr-10 pl-3 text-sm text-[#edf4f8] placeholder:text-[#a4b6c7] aria-invalid:border-[#ef9f94]" />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-[#afbdcb]">Hz</span>
          </div>
          <button type="submit" className="min-h-11 rounded-lg bg-[#99efd6] px-4 text-sm font-semibold text-[#102822] hover:bg-[#beffe9]">{t.apply}</button>
        </div>
        <p id="custom-hz-note" className="mt-2 text-sm text-[#afbdcb]">{t.customNote}</p>
        {inputError && <p id="custom-hz-error" role="alert" className="mt-2 text-sm text-[#ffd0c8]">{t.invalidHz}</p>}
        {choice.category === id && <p role="status" className="mt-2 text-sm font-medium text-[#a7f2dd]">{t.applied(formatters[language].format(choice.hz))}</p>}
      </form> : <>
        <div className={`grid grid-cols-2 gap-2.5 ${id === 'brainwaves' ? 'sm:grid-cols-3' : 'sm:grid-cols-5'}`}>
          {(id === 'brainwaves' ? brainwaves : frequencies).map(([hz, label]) => {
            const selected = choice.category === id && choice.hz === hz
            return <button key={hz} type="button" aria-pressed={selected} onClick={() => onSelect({ hz, category: id })} className={`relative min-h-[82px] rounded-xl border px-3 py-3 text-left transition ${selected ? 'border-[#64b6a7] bg-[#193633] text-[#a7f2dd]' : 'border-[#283949] bg-[#121e2a] text-[#e0eaf1] hover:border-[#557383] hover:bg-[#172635]'}`}>
              {selected && <span className="absolute top-3 right-3 size-1.5 rounded-full bg-[#9cebd4]" />}
              <span className="block font-display text-[23px] leading-none font-semibold tracking-[-.04em]">{formatters[language].format(hz)} <span className="text-sm font-medium tracking-normal">Hz</span></span>
              <span className={`mt-2 block break-words text-sm leading-tight ${selected ? 'text-[#b6ebdc]' : 'text-[#afbdcb]'}`}>{language === 'tr' ? label : translatedFrequencies[language][hz][0]}</span>
              {(hz === 40 || hz === 7.83) && <span className="mt-1 block text-sm leading-tight text-[#afbdcb]">{hz === 40 ? t.gammaTheme : t.schumannTheme}</span>}
            </button>
          })}
        </div>
        {id === 'brainwaves' && <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[#afbdcb]"><span className="mt-0.5 shrink-0"><Icon name="info" size={16} /></span>{t.rhythmNote}</p>}
      </>}
    </div>)}
  </section>
}

export default function App() {
  const [language, setLanguage] = useState(initialLanguage)
  const [choice, setChoice] = useState<FrequencyChoice>({ hz: 528, category: 'solfeggio' })
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(45)
  const [muted, setMuted] = useState(false)
  const [enabled, setEnabled] = useState(() => layers.map(() => false))
  const [error, setError] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [trackStatus, setTrackStatus] = useState<TrackStatus[]>(layers.map(() => 'idle'))
  const mixer = useRef<ReturnType<typeof createMixer> | null>(null)
  const playRequest = useRef(0)
  const aboutDialog = useRef<HTMLDialogElement>(null)
  const aboutTrigger = useRef<HTMLButtonElement>(null)
  const hearingDialog = useRef<HTMLDialogElement>(null)
  const hearingTrigger = useRef<HTMLButtonElement>(null)
  const blackoutDialog = useRef<HTMLDialogElement>(null)
  const blackoutTrigger = useRef<HTMLButtonElement>(null)
  const themeBeforeBlackout = useRef<string | null>(null)
  const t = copy[language]
  const { hz: frequency } = choice
  const pulsing = frequency < 20 || choice.category === 'brainwaves'
  const preset = frequencyText(language, frequency)
  const mood = choice.category === 'custom' ? t.customFrequency : preset?.[0] ?? t.customFrequency
  const displayHz = formatters[language].format(frequency)
  const count = enabled.filter(Boolean).length

  useEffect(() => {
    document.documentElement.lang = language
    document.title = copy[language].pageTitle
    try { localStorage.setItem(languageKey, language) } catch { /* Storage can be disabled. */ }
  }, [language])

  useEffect(() => {
    mixer.current?.update(frequency, pulsing, playing, muted ? 0 : volume / 100, enabled)
  }, [frequency, pulsing, playing, muted, volume, enabled])
  useEffect(() => () => {
    playRequest.current++
    mixer.current?.close()
    mixer.current = null
  }, [])

  const pausePlayback = useCallback(() => {
    playRequest.current++
    mixer.current?.pauseOutput()
    setPlaying(false)
  }, [])

  const startPlayback = useCallback(async () => {
    if (hearingDialog.current?.open) return
    const request = ++playRequest.current
    try {
      mixer.current ??= createMixer((index, status) => {
        setTrackStatus(current => current.map((value, i) => i === index ? status : value))
      }, pausePlayback)
      await mixer.current.resumeOutput()
      if (request !== playRequest.current) return
      setError(false)
      setPlaying(true)
    } catch {
      if (request === playRequest.current) {
        pausePlayback()
        setError(true)
      }
    }
  }, [pausePlayback])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    const actions = [
      ['play', () => { void startPlayback() }],
      ['pause', pausePlayback],
      ['stop', pausePlayback],
    ] as const
    for (const [action, handler] of actions) {
      try { session.setActionHandler(action, handler) } catch { /* Not all platforms support every action. */ }
    }
    return () => {
      for (const [action] of actions) {
        try { session.setActionHandler(action, null) } catch { /* Unsupported action. */ }
      }
      session.metadata = null
      session.playbackState = 'none'
    }
  }, [pausePlayback, startPlayback])

  useEffect(() => {
    if (!('mediaSession' in navigator) || !mixer.current) return
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
    if (typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${displayHz} Hz · ${mood}`,
        album: 'FrequencyMax',
        artist: '@serdaremrx',
        artwork: [192, 512].map(size => ({
          src: new URL(`${import.meta.env.BASE_URL}frequencymax-${size}.png`, document.baseURI).href,
          sizes: `${size}x${size}`,
          type: 'image/png',
        })),
      })
    }
  }, [displayHz, mood, playing])

  function openBlackout() {
    blackoutDialog.current?.showModal()
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    themeBeforeBlackout.current = theme?.content ?? null
    if (theme) theme.content = '#000000'
  }

  function afterBlackout() {
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (theme && themeBeforeBlackout.current !== null) theme.content = themeBeforeBlackout.current
    blackoutTrigger.current?.focus({ preventScroll: true })
  }

  return (
    <div className="min-h-screen bg-[#0b121c] text-[#edf4f8]">
      <header className="border-b border-[#1c2a38] bg-[#0d1520]">
        <div className="mx-auto flex min-h-[74px] max-w-[1280px] flex-wrap items-center justify-between gap-x-3 px-5 py-1 max-[374px]:gap-x-1 max-[374px]:px-3 sm:gap-x-5 sm:px-9">
          <a href="#baslangic" className="flex min-h-11 items-center gap-3 rounded-lg max-[374px]:gap-1.5" aria-label={t.home}>
            <span className="grid size-10 place-items-center rounded-xl border border-[#2f645f] bg-[#15332f] text-[#83e9cd] max-[374px]:size-8"><Icon name="wave" size={23} /></span>
            <span className="font-display text-[23px] font-semibold tracking-[-.04em] max-[420px]:text-lg">FrequencyMax</span>
          </a>
          <nav aria-label={t.nav} className="order-3 flex w-full flex-wrap gap-x-5 md:order-none md:w-auto lg:gap-x-8">
            <a href="#frekanslar" className="flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-[#8ee9d1]"><Icon name="wave" size={17} /> {t.frequencies}</a>
            <a href="#ambiyans" className="flex min-h-11 items-center gap-2 rounded text-sm text-[#afbdcb] hover:text-white"><Icon name="layers" size={17} /> {t.ambience}</a>
            <button ref={hearingTrigger} type="button" aria-haspopup="dialog" aria-controls="hearing-test" onClick={() => hearingDialog.current?.showModal()} className="my-0.5 flex min-h-11 items-center gap-2 rounded-xl border border-[#2d4652] bg-[#111f2c] px-3 text-sm font-semibold text-[#a5e5d8] hover:border-[#5a9a90] hover:bg-[#21443e]">
              <Icon name="ear" size={17} /> {t.hearingTest.title}
            </button>
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3 md:ml-0">
            <span className="hidden items-center gap-2 text-sm text-[#afbdcb] lg:flex" title={t.headphones}><Icon name="headphones" size={18} /><span className="hidden xl:inline">{t.headphones}</span></span>
            <a href="https://www.instagram.com/serdaremrx/" target="_blank" rel="noopener noreferrer" aria-label="Instagram · @serdaremrx" className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#2d4652] bg-[#111f2c] text-[#a5e5d8] transition hover:border-[#5a9a90] hover:bg-[#21443e] hover:text-white">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <div role="group" aria-label={t.language} className="flex items-center rounded-xl border border-[#2d4652] bg-[#111f2c] p-0.5">
              {languages.map(({ id, name }) => <button key={id} type="button" lang={id} aria-label={name} aria-pressed={language === id} onClick={() => setLanguage(id)} className={`min-h-11 min-w-11 rounded-lg text-sm font-semibold transition ${language === id ? 'bg-[#21443e] text-[#a7f2dd]' : 'text-[#b6c6d4] hover:bg-[#1b2c3a] hover:text-white'}`}>{id.toUpperCase()}</button>)}
            </div>
          </div>
        </div>
      </header>

      <main id="baslangic" className="mx-auto max-w-[1280px] px-5 pb-9 sm:px-9">
        <section className="pb-9 pt-11 sm:pt-13">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-[.17em] text-[#8ee9d1]"><span className="h-px w-6 shrink-0 bg-[#78d5c3]" /><span>FrequencyMax <span aria-hidden="true">·</span> <span className="uppercase">{t.studio}</span></span></p>
          <h1 className="font-display text-[clamp(2.65rem,6vw,4.5rem)] leading-[1.04] font-medium tracking-[-.057em]">{t.heroBefore}<em className="font-normal text-[#8ee9d1]">{t.heroAccent}</em>{t.heroAfter}</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#b0becd] sm:text-base">{t.intro}</p>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2.06fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-7">
            <section aria-label={t.player} className="relative isolate overflow-hidden rounded-[24px] border border-[#2a4a57] bg-[#101f2c] bg-[radial-gradient(ellipse_at_48%_50%,#173f48_0%,#132c3a_35%,#101c29_75%)]">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,#8ed9db26_1px,transparent_1px)] bg-[size:18px_18px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />
              <WaveArt playing={playing} />
              <div className="relative flex flex-col items-center px-4 pb-5 pt-6 sm:px-6">
                <div className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm sm:gap-x-3">
                  <span className="mr-auto flex items-center gap-2 font-medium text-[#b9d6dc]"><Icon name="wave" size={16} /> {t.player}</span>
                  <span aria-live="polite" className="flex shrink-0 items-center gap-2 rounded-full border border-[#33535b] bg-[#122730] px-3 py-1 text-xs font-semibold text-[#a5e5d8]"><span className={`size-1.5 rounded-full ${playing ? 'bg-[#8ee9d1] shadow-[0_0_8px_#8ee9d1]' : 'bg-[#a4bac0]'}`} />{playing ? t.playing : t.ready}</span>
                  <button type="button" aria-expanded={guideOpen} aria-controls="nefes-rehberi" onClick={() => setGuideOpen(open => !open)} className={`order-last flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition sm:order-none sm:w-auto ${guideOpen ? 'border-[#72bdad] bg-[#214844] text-[#baf4e4]' : 'border-[#3a6266] bg-[#142b33] text-[#b9e8df] hover:bg-[#21403f]'}`}>
                    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="10" cy="10" r="7.5" /><circle cx="10" cy="10" r="3.5" /></svg>
                    {t.guide}
                  </button>
                  <button ref={blackoutTrigger} type="button" aria-haspopup="dialog" aria-controls="oled-blackout" aria-label={t.nightMode} title={t.nightMode} onClick={openBlackout} className="ml-auto grid size-11 shrink-0 place-items-center rounded-xl border border-[#3a6266] bg-[#142b33] text-[#b9e8df] hover:bg-[#21403f] sm:ml-0">
                    <Icon name="moon" size={19} />
                  </button>
                </div>
                <div id="nefes-rehberi" hidden={!guideOpen}>
                  {guideOpen && <BreathGuide displayHz={displayHz} mood={mood} t={t} />}
                </div>
                <div hidden={guideOpen} className="mt-6 text-center [text-shadow:0_2px_18px_#0c202b,0_0_28px_#0c202b]">
                  <div aria-live="polite" className={`font-display leading-none font-semibold tracking-[-.075em] tabular-nums ${displayHz.length > 5 ? 'text-[clamp(2.5rem,8vw,4.9rem)]' : 'text-[clamp(4.2rem,9vw,6.1rem)]'}`}>{displayHz}<span className="ml-2 text-[.34em] font-medium tracking-[-.04em] text-[#9de4df]">Hz</span></div>
                  <p className="mt-2 text-sm font-semibold uppercase tracking-[.24em] text-[#b7e8e6]">{mood}</p>
                </div>
                <button type="button" onClick={playing ? pausePlayback : startPlayback} aria-label={playing ? t.pauseAudio : t.startAudio} className="mt-5 grid size-[62px] place-items-center rounded-full bg-[#99efd6] text-[#102822] shadow-[0_0_38px_#76efcc45] transition hover:bg-[#beffe9]"><Icon name={playing ? 'pause' : 'play'} size={25} /></button>
                <p className="mt-2 text-sm font-medium text-[#d2e8e9]">{playing ? t.pause : t.play}</p>
                {error && <p role="alert" className="mt-3 rounded-lg bg-[#142834] p-2 text-sm text-[#ffd0c8]">{t.audioError}</p>}
                <div className="mt-4 flex w-full items-center gap-3 border-t border-[#2a4650] pt-2 text-[#b9d6dc]">
                  <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? t.unmute : t.mute} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-[#243e48]"><Icon name={muted || volume === 0 ? 'mute' : 'sound'} size={19} /></button>
                  <input aria-label={t.volume} type="range" min="0" max="100" value={muted ? 0 : volume} onChange={event => { setVolume(Number(event.target.value)); setMuted(false) }} className="h-11 min-w-0 flex-1 cursor-pointer accent-[#8ee9d1]" />
                  <span className="w-10 shrink-0 text-right text-sm tabular-nums">{muted ? 0 : volume}%</span>
                </div>
                <div className="mt-2 flex w-full items-start gap-3 rounded-xl border border-[#86c8c7]/25 bg-[#0e1c28]/65 px-4 py-3 backdrop-blur-md">
                  <span className="mt-0.5 shrink-0 text-[#a5e5d8]"><Icon name="info" size={17} /></span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#d2eeec]">{t.info}</h3>
                    <p aria-live="polite" className="mt-1 text-sm leading-relaxed text-[#b9cdd7]">
                      <span className="font-semibold text-[#a5e5d8]">{displayHz} Hz · </span>
                      {preset?.[1] ?? (frequency < 20 ? t.customRhythm : t.customTone)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <FrequencyLibrary choice={choice} onSelect={setChoice} language={language} />
          </div>

          <aside id="ambiyans" className="scroll-mt-5 rounded-[24px] border border-[#283949] bg-[#111c29] px-4 py-5 sm:px-5">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#2d514f] bg-[#193431] text-[#9ae8d4]"><Icon name="layers" size={21} /></span>
              <div className="min-w-0"><h2 className="font-display text-[23px] leading-tight font-semibold tracking-[-.04em] [overflow-wrap:anywhere]">{t.ambience}</h2><p className="mt-1 text-sm text-[#afbdcb]">{t.ambienceHint}</p></div>
            </div>
            <div className="space-y-2.5">
              {layers.map((layer, i) => {
                const [name, description] = language === 'tr' ? [layer.name, layer.description] : translatedLayers[language][layer.id]
                return <div key={layer.id} className={`flex min-h-[72px] items-center gap-3 rounded-xl border py-2 pr-2 pl-3 transition ${enabled[i] ? 'border-[#4c9185] bg-[#172e33]' : 'border-[#293949] bg-[#152231]'}`}>
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${layer.bg} ${layer.color}`}><Icon name={layer.id} size={20} /></span>
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]"><h3 className="text-sm font-semibold">{name}</h3><p className="mt-0.5 text-sm leading-snug text-[#afbdcb]" aria-live="polite">{enabled[i] && playing && trackStatus[i] === 'loading' ? t.loading : enabled[i] && playing && trackStatus[i] === 'error' ? t.layerError : description}</p></div>
                <button role="switch" aria-checked={enabled[i]} aria-label={name} type="button" onClick={() => setEnabled(current => current.map((value, index) => index === i ? !value : value))} className="grid size-11 shrink-0 place-items-center rounded-lg">
                  <span className={`flex h-[23px] w-[39px] items-center rounded-full border px-[3px] transition ${enabled[i] ? 'justify-end border-[#9cebd4] bg-[#9cebd4]' : 'justify-start border-[#506174] bg-[#304153]'}`}><span className={`size-[15px] rounded-full ${enabled[i] ? 'bg-[#15352c]' : 'bg-[#aebdcb]'}`} /></span>
                </button>
              </div>})}
            </div>
            <div className="mt-5 border-t border-[#293949] pt-4">
              <p aria-live="polite" className="flex items-center gap-2 text-sm font-medium text-[#a5e5d8]"><span className="size-1.5 shrink-0 rounded-full bg-[#89d4c3]" />{t.selected(count)}</p>
              <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#afbdcb]"><span className="mt-0.5 shrink-0"><Icon name="info" size={16} /></span>{t.mix}</p>
            </div>
          </aside>
        </div>
        <footer className="mt-9 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#233343] pt-3 text-sm text-[#afbdcb]">
          <span className="flex items-center gap-2"><span className="text-[#8ee9d1]"><Icon name="wave" size={16} /></span> {t.footer}</span>
          <span>{t.lowVolume}</span>
          <button ref={aboutTrigger} type="button" aria-haspopup="dialog" onClick={() => aboutDialog.current?.showModal()} className="min-h-11 rounded-lg px-2 font-semibold text-[#a5e5d8] hover:text-white">{t.about}</button>
        </footer>
      </main>
      <HearingTest dialog={hearingDialog} trigger={hearingTrigger} language={language} onStart={pausePlayback} />
      <dialog ref={blackoutDialog} id="oled-blackout" aria-label={t.nightMode} onClose={afterBlackout} className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none overflow-hidden border-0 bg-black p-0 text-[#828282] backdrop:bg-black">
        <button autoFocus type="button" onClick={() => blackoutDialog.current?.close()} className="relative h-full w-full touch-none bg-black text-sm focus-visible:-outline-offset-4">
          <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <span className="size-2 rounded-full bg-[#52635e] motion-safe:animate-[blackout-breathe_8s_ease-in-out_infinite]" />
          </span>
          <span className="absolute inset-x-0 top-[calc(50%+1.5rem)] text-center">{t.exitNight}</span>
        </button>
      </dialog>
      <dialog ref={aboutDialog} aria-labelledby="about-title" onClose={() => aboutTrigger.current?.focus()} className="fixed inset-0 m-auto w-[calc(100%-2.5rem)] max-w-lg rounded-2xl border border-[#355660] bg-[#111f2c] text-[#edf4f8] shadow-2xl backdrop:bg-[#050a11]/75">
        <div className="flex max-h-[calc(100dvh-2.5rem)] flex-col">
          <h2 id="about-title" className="shrink-0 px-5 pt-5 font-display text-2xl font-semibold tracking-[-.035em] sm:px-6 sm:pt-6">{t.about}</h2>
          <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-5 py-4 text-sm leading-relaxed text-[#b9cdd7] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8ee9d1] sm:px-6" tabIndex={0} role="region" aria-labelledby="about-title">
            <section>
              <h3 className="font-display text-xl font-semibold text-[#a5e5d8]">{t.aboutGreeting}</h3>
              <p className="mt-1">{t.aboutIntro}</p>
            </section>
            <section>
              <h3 className="font-display text-lg font-semibold text-[#edf4f8]">{t.aboutWhyTitle}</h3>
              <p className="mt-1">{t.aboutWhy}</p>
            </section>
            <section>
              <h3 className="font-display text-lg font-semibold text-[#edf4f8]">{t.aboutWorksTitle}</h3>
              <p className="mt-1">{t.aboutWorks}</p>
            </section>
          </div>
          <form method="dialog" className="flex shrink-0 justify-end border-t border-[#2a4650] px-5 py-3 sm:px-6">
            <button autoFocus type="submit" className="min-h-11 rounded-xl bg-[#99efd6] px-4 text-sm font-semibold text-[#102822] hover:bg-[#beffe9]">{t.close}</button>
          </form>
        </div>
      </dialog>
    </div>
  )
}
