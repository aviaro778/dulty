import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { MAX_MESSAGE } from '@shared/types.ts'

export function InputBar({ placeholder, busy, onSend }: { placeholder: string; busy?: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState('')
  const ready = text.trim() !== '' && !busy
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!ready) return
        onSend(text.trim())
        setText('')
      }}
      className="flex h-input-bar items-center gap-2 rounded-card border-[1.5px] border-line-strong bg-surface p-2 focus-within:shadow-[var(--dl-focus-ring)]"
    >
      <input
        type="text"
        dir="auto"
        enterKeyHint="send"
        autoComplete="off"
        maxLength={MAX_MESSAGE}
        aria-label={placeholder}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent ps-3 text-start outline-none focus-visible:shadow-none placeholder-shown:[direction:rtl]"
      />
      <button
        type="submit"
        aria-label="שליחה"
        aria-disabled={!ready}
        className="flex size-button-sm shrink-0 items-center justify-center rounded-input bg-primary text-surface active:bg-primary-pressed"
      >
        <ArrowLeft size={22} strokeWidth={2} aria-hidden />
      </button>
    </form>
  )
}
