import React, { useEffect, useRef, useState } from 'react'
import { LyricLine, parseLrc } from './parseLrc'

function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setUrl(null)
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  return url
}

function formatTimestamp(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function App(): JSX.Element {
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [lrcFile, setLrcFile] = useState<File | null>(null)

  const audioUrl = useObjectUrl(audioFile)

  const [lyrics, setLyrics] = useState<LyricLine[]>([])
  const [currentIndex, setCurrentIndex] = useState<number>(-1)

  // Track if header (top of page) is in view
  const headerRef = useRef<HTMLElement | null>(null)
  const [isHeaderInView, setIsHeaderInView] = useState<boolean>(true)

  // Track playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false)

  const hasAudio = !!audioFile
  const hasLyrics = !!lrcFile
  const disableAudioInput = hasAudio && hasLyrics
  const disableLrcInput = !hasAudio || (hasAudio && hasLyrics)

  // Best-effort MIME for selected audio (helps some browsers with large files)
  const [audioMime, setAudioMime] = useState<string | null>(null)
  function guessAudioMime(file: File | null): string | null {
    if (!file) return null
    if (file.type) return file.type
    const name = file.name.toLowerCase()
    if (name.endsWith('.m4a') || name.endsWith('.mp4')) return 'audio/mp4'
    if (name.endsWith('.aac')) return 'audio/aac'
    if (name.endsWith('.mp3')) return 'audio/mpeg'
    if (name.endsWith('.wav')) return 'audio/wav'
    return null
  }

  // Read and parse LRC when selected
  useEffect(() => {
    let cancelled = false
    async function loadLrc() {
      if (!lrcFile) {
        setLyrics([])
        return
      }
      const text = await lrcFile.text()
      if (!cancelled) {
        const parsed = parseLrc(text)
        setLyrics(parsed)
        setCurrentIndex(parsed.length > 0 ? 0 : -1)
      }
    }
    loadLrc()
    return () => {
      cancelled = true
    }
  }, [lrcFile])

  // Update current lyric index on time updates
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || lyrics.length === 0) return

    const onTimeUpdate = () => {
      const currentMs = audio.currentTime * 1000
      // Find the largest index where timeMs <= currentMs
      let low = 0
      let high = lyrics.length - 1
      let idx = -1
      while (low <= high) {
        const mid = Math.floor((low + high) / 2)
        if (lyrics[mid].timeMs <= currentMs) {
          idx = mid
          low = mid + 1
        } else {
          high = mid - 1
        }
      }
      setCurrentIndex(idx)
    }

    const onSeeked = onTimeUpdate

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('seeked', onSeeked)
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('seeked', onSeeked)
    }
  }, [lyrics, audioUrl])

  // Observe header visibility
  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      setIsHeaderInView(entry.isIntersecting)
    }, { root: null, threshold: 0 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Listen to audio play/pause/ended to know if it's currently playing
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onEnded = () => setIsPlaying(false)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
    }
  }, [audioUrl])

  // Scroll active line into view
  const activeLineRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [currentIndex])

  const onSelectAudio: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0] ?? null
    setAudioFile(file)
    setAudioMime(guessAudioMime(file))
  }

  const onSelectLrc: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0] ?? null
    setLrcFile(file)
  }

  const onClickLyric = (line: LyricLine) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = Math.max(0, line.timeMs / 1000)
    audio.play().catch(() => {})
  }

  return (
    <div className="app">
      <header className="header" ref={headerRef}>
        <h1>Lyric Player</h1>
        <p className="subtitle">Load an M4A file and a .lrc file to see synchronized lyrics.</p>
      </header>

      <section className="inputs">
        <label className={`file${disableAudioInput ? ' disabled' : ''}`}>
          <span>Audio (.m4a)</span>
          <input
            type="file"
            accept="audio/mp4,audio/aac,.m4a"
            onChange={onSelectAudio}
            disabled={disableAudioInput}
          />
        </label>
        <label className={`file${disableLrcInput ? ' disabled' : ''}`}>
          <span>Lyrics (.lrc)</span>
          <input
            type="file"
            accept=".lrc,text/plain"
            onChange={onSelectLrc}
            disabled={disableLrcInput}
          />
        </label>
      </section>

      <section className="player">
        {audioUrl ? (
          <audio ref={audioRef} controls preload="metadata">
            <source src={audioUrl} type={audioMime ?? undefined} />
          </audio>
        ) : (
          <div className="placeholder">Select an audio file to enable playback.</div>
        )}
      </section>

      <section className="lyrics">
        {lyrics.length === 0 ? (
          <div className="empty">Load a .lrc file to display lyrics.</div>
        ) : (
          <div className="lyrics-scroll" role="list">
            {lyrics.map((line, i) => {
              const isActive = i === currentIndex
              const ref = isActive ? activeLineRef : undefined
              return (
                <div
                  key={`${line.timeMs}-${i}`}
                  ref={ref as React.RefObject<HTMLDivElement>}
                  className={`line${isActive ? ' active' : ''}`}
                  role="listitem"
                  onClick={() => onClickLyric(line)}
                  title={`Jump to ${formatTimestamp(line.timeMs)}`}
                >
                  <span className="timestamp">[{formatTimestamp(line.timeMs)}]</span>
                  <span className="text">{line.text || '\u00A0'}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <footer className="footer">
        <small>
          Vibe-coded by <a href="https://www.bleepingcomputer.com/news/artificial-intelligence/chatgpts-gpt-5-models-released-everything-you-need-to-know/">GPT-5</a> during its inaugural weekend.
        </small>
      </footer>

      {(!isHeaderInView && isPlaying) && (
        <button
          type="button"
          className="fab"
          aria-label="Pause"
          title="Pause"
          onClick={() => audioRef.current?.pause()}
        >
          ⏸
        </button>
      )}
    </div>
  )
}
