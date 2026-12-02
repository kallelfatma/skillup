// Page 5 — Assistant pédagogique IA (Questions / Réponses).
// • La question est envoyée à un vrai service d'IA (Gemini ou Groq) via services/aiService.js.
//   La clé est lue depuis .env.local (import.meta.env.VITE_AI_API_KEY), jamais écrite dans le code.
// • Pendant l'appel : indicateur « L'assistant réfléchit… » et bouton désactivé.
// • En cas d'erreur : message convivial + bouton « Réessayer ».
// • La réponse (texte brut) s'affiche dans un encadré, avec un effet machine à écrire.
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ArrowUp, Copy, Info, KeyRound, RotateCcw, Sparkles, Square } from 'lucide-react'
import HoloOrb from '../components/HoloOrb.jsx'
import { SplitWords } from '../components/PageHeader.jsx'
import { EASE } from '../components/Motion.jsx'
import { AI_PROVIDER_LABEL, askAI, isAIConfigured } from '../services/aiService.js'

// Exemples de questions proposées à l'étudiant
const SUGGESTIONS = [
  'Quelle est la différence entre props et state en React ?',
  'Quel est le rôle des dépendances dans useEffect ?',
  "C'est quoi la complexité O(n log n) ?",
  'Explique-moi la technique Pomodoro',
  'Comment fonctionne une jointure SQL ?',
  'Comment mémoriser plus efficacement ?',
]

// Props reçues de App.jsx : user, chat (messages sauvegardés), onAddMessage, onClearChat, notify
export default function Assistant({ user, chat, onAddMessage, onClearChat, notify }) {
  const [question, setQuestion] = useState('') // champ contrôlé
  const [phase, setPhase] = useState('idle') // idle | thinking | typing
  const [typing, setTyping] = useState(null) // { full, shown } : réponse en cours d'affichage

  const busy = phase !== 'idle'

  // Défilement automatique vers le dernier message
  useEffect(() => {
    const thread = document.getElementById('chat-thread')
    if (thread) thread.scrollTo({ top: thread.scrollHeight, behavior: 'smooth' })
  }, [chat.length, typing, phase])

  // Effet machine à écrire : toutes les 16 ms on affiche quelques caractères de plus
  useEffect(() => {
    if (!typing) return
    if (typing.shown >= typing.full.length) {
      // Réponse entièrement affichée : on l'enregistre dans l'historique
      onAddMessage({ role: 'bot', text: typing.full })
      setTyping(null)
      setPhase('idle')
      return
    }
    const id = setTimeout(() => setTyping({ ...typing, shown: typing.shown + 6 }), 16)
    return () => clearTimeout(id)
  }, [typing, onAddMessage])

  const send = async (raw) => {
    const text = raw.trim()
    if (!text || busy) return
    setQuestion('')
    onAddMessage({ role: 'user', text })
    setPhase('thinking')
    try {
      const answer = await askAI(text)
      setPhase('typing')
      setTyping({ full: answer, shown: 0 })
    } catch (error) {
      onAddMessage({ role: 'error', text: error.message, question: text })
      setPhase('idle')
    }
  }

  // « Arrêter » : affiche directement toute la réponse
  const stopTyping = () => setTyping({ ...typing, shown: typing.full.length })

  const clear = () => {
    if (busy) return
    onClearChat()
    notify('Conversation effacée')
  }

  const copy = (text) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => notify('Réponse copiée'))
      .catch(() => notify('Copie impossible dans ce navigateur', null, 'info'))
  }

  return (
    <div className="assistant">
      <aside className="assistant__side glass glow-border">
        <div className="assistant__orb">
          <HoloOrb size={210} state={busy ? 'thinking' : 'idle'} interactive />
        </div>
        <div className="assistant__id">
          <span className="eyebrow">05 — Assistant IA</span>
          <h1 className="display assistant__name">
            <SplitWords text="Nova" /> <span className="serif gradient-text">study guide</span>
          </h1>
          <p className="assistant__status mono">
            <span className={`pulse-dot ${busy ? 'is-busy' : ''}`} />
            {phase === 'thinking' ? "L'assistant réfléchit…" : phase === 'typing' ? 'Rédaction de la réponse…' : 'Prêt à répondre'}
          </p>
        </div>
        {isAIConfigured ? (
          <div className="assistant__notice assistant__notice--ok">
            <Info size={16} />
            <p>
              <strong>IA connectée :</strong> {AI_PROVIDER_LABEL}. La clé est lue depuis le fichier <code>.env.local</code>.
            </p>
          </div>
        ) : (
          <div className="assistant__notice">
            <KeyRound size={16} />
            <p>
              <strong>Clé API manquante.</strong> Ajoutez <code>VITE_AI_API_KEY</code> dans <code>.env.local</code> puis relancez <code>npm run dev</code>.
            </p>
          </div>
        )}
      </aside>

      <section className="chat glass">
        <header className="chat__head">
          <div className="chat__who">
            <span className="chat__avatar">
              <Sparkles size={16} />
            </span>
            <div>
              <strong>Nova</strong>
              <span className="mono muted">
                {chat.length} message{chat.length > 1 ? 's' : ''}
              </span>
            </div>
          </div>
          <button type="button" className="btn btn--sm btn--ghost" onClick={clear} disabled={!chat.length || busy}>
            <RotateCcw size={14} /> Nouvelle conversation
          </button>
        </header>

        <div className="chat__thread" id="chat-thread" aria-live="polite">
          {chat.length === 0 && !busy && (
            <motion.div className="chat__welcome" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
              <h2 className="display">
                Bonjour {user.name}, <span className="serif gradient-text">quelle notion voulez-vous comprendre ?</span>
              </h2>
              <p className="muted">Choisissez une suggestion ou posez votre question.</p>
              <div className="chat__grid">
                {SUGGESTIONS.map((s, i) => (
                  <motion.button
                    key={s}
                    type="button"
                    className="suggest-card glass"
                    onClick={() => send(s)}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.06, duration: 0.5, ease: EASE }}
                  >
                    <Sparkles size={14} />
                    <span>{s}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          <AnimatePresence initial={false}>
            {chat.map((m) =>
              m.role === 'error' ? (
                <ErrorBubble key={m.id} message={m.text} disabled={busy} onRetry={() => send(m.question ?? '')} />
              ) : (
                <Bubble key={m.id} role={m.role} text={m.text} onCopy={() => copy(m.text)} />
              ),
            )}
          </AnimatePresence>

          {phase === 'thinking' && (
            <motion.div className="bubble bubble--bot" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <span className="bubble__avatar">
                <Sparkles size={13} />
              </span>
              <div className="bubble__body thinking" role="status">
                <span className="typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>L'assistant réfléchit…</span>
              </div>
            </motion.div>
          )}
          {typing && <Bubble role="bot" text={typing.full.slice(0, typing.shown)} streaming />}
        </div>

        <footer className="chat__foot">
          <AnimatePresence mode="popLayout">
            {!busy && chat.length > 0 && (
              <motion.div className="chat__follow" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                {SUGGESTIONS.slice(0, 4).map((s) => (
                  <button key={s} type="button" className="chip" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault()
              send(question)
            }}
          >
            <textarea
              className="composer__input"
              value={question}
              rows={1}
              maxLength={800}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send(question)
                }
              }}
              placeholder="Ex. : Quelle est la différence entre props et state en React ?"
              aria-label="Votre question"
            />
            {phase === 'typing' ? (
              <button type="button" className="composer__send" onClick={stopTyping}>
                <Square size={14} /> Arrêter
              </button>
            ) : (
              // Désactivé si le champ est vide ou pendant l'appel au service
              <button type="submit" className="composer__send" disabled={!question.trim() || busy}>
                {phase === 'thinking' ? 'Réflexion…' : 'Poser la question'} <ArrowUp size={16} />
              </button>
            )}
          </form>
        </footer>
      </section>
    </div>
  )
}

function ErrorBubble({ message, disabled, onRetry }) {
  return (
    <motion.div className="bubble bubble--error" role="alert" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <span className="bubble__avatar bubble__avatar--error">
        <AlertTriangle size={14} />
      </span>
      <div className="bubble__body">
        <strong>Le service IA n'a pas pu répondre.</strong>
        <p>{message}</p>
        <button type="button" className="btn btn--sm" onClick={onRetry} disabled={disabled}>
          <RotateCcw size={14} /> Réessayer
        </button>
      </div>
    </motion.div>
  )
}

// Une bulle de message : le texte brut est affiché tel quel (retours à la ligne conservés)
function Bubble({ role, text, streaming = false, onCopy }) {
  return (
    <motion.div
      layout="position"
      className={`bubble bubble--${role}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      {role === 'bot' && (
        <span className="bubble__avatar">
          <Sparkles size={13} />
        </span>
      )}
      <div className="bubble__body">
        {role === 'bot' && <span className="bubble__source">{AI_PROVIDER_LABEL}</span>}
        <p className="bubble__text">{text}</p>
        {streaming && <span className="caret" />}
        {role === 'bot' && !streaming && onCopy && (
          <button type="button" className="bubble__copy" onClick={onCopy} aria-label="Copier la réponse" title="Copier">
            <Copy size={13} />
          </button>
        )}
      </div>
    </motion.div>
  )
}
