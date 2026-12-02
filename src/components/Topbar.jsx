// Barre supérieure : titre de la page, thème clair/sombre et menu profil.
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw, Target, UserRound } from 'lucide-react'
import { navFor } from '../data/nav.js'
import ThemeToggle from './ThemeToggle.jsx'
import { LogoMark } from './Logo.jsx'
import { MONTHS } from '../utils/date.js'

export default function Topbar({ theme, user, onThemeChange, onUserChange, onReset, notify }) {
  const { pathname } = useLocation()
  const page = navFor(pathname)
  const now = new Date()

  return (
    <header className="topbar">
      <span className="topbar__mobile-logo">
        <LogoMark size={32} />
      </span>
      <div className="topbar__title">
        <AnimatePresence mode="wait">
          <motion.div
            key={page.to}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <span className="eyebrow">
              {page.index} — {now.getDate()} {MONTHS[now.getMonth()]} {now.getFullYear()}
            </span>
            <strong className="topbar__page">{page.title}</strong>
          </motion.div>
        </AnimatePresence>
      </div>

      <ThemeToggle theme={theme} onChange={onThemeChange} />
      <ProfileMenu user={user} onUserChange={onUserChange} onReset={onReset} notify={notify} />
      <RouteProgress key={pathname} />
    </header>
  )
}

/** Fine ligne lumineuse qui balaie la barre à chaque changement de page. */
function RouteProgress() {
  return (
    <motion.span
      className="route-progress"
      initial={{ scaleX: 0, opacity: 1 }}
      animate={{ scaleX: 1, opacity: 0 }}
      transition={{ scaleX: { duration: 0.6, ease: [0.16, 1, 0.3, 1] }, opacity: { delay: 0.5, duration: 0.4 } }}
    />
  )
}

function ProfileMenu({ user, onUserChange, onReset, notify }) {
  const [open, setOpen] = useState(false)
  // Formulaire contrôlé
  const [name, setName] = useState(user.name)
  const [goal, setGoal] = useState(user.weeklyGoal)
  const [confirmReset, setConfirmReset] = useState(false)

  // Ferme le menu avec Échap ou avec un clic en dehors de .profile
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const onClick = (e) => !e.target.closest('.profile') && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onClick)
    }
  }, [open])

  const openMenu = () => {
    setName(user.name)
    setGoal(user.weeklyGoal)
    setConfirmReset(false)
    setOpen(!open)
  }

  const save = (e) => {
    e.preventDefault()
    const cleanName = name.trim() || 'Étudiant·e'
    const cleanGoal = Math.max(30, Math.min(3000, Number(goal) || 300))
    onUserChange({ ...user, name: cleanName, weeklyGoal: cleanGoal })
    notify('Profil mis à jour')
    setOpen(false)
  }

  return (
    <div className="profile">
      <button className="profile__btn" onClick={openMenu} aria-expanded={open} aria-label="Ouvrir le profil">
        <span className="profile__avatar">{user.name.charAt(0).toUpperCase()}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.form
            className="popover profile__menu"
            onSubmit={save}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
          >
            <span className="eyebrow">Votre profil</span>
            <label className="field">
              <span className="field__label">
                <UserRound size={14} /> Prénom
              </span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
            </label>
            <label className="field">
              <span className="field__label">
                <Target size={14} /> Objectif hebdomadaire (minutes)
              </span>
              <input className="input" type="number" min={30} max={3000} step={10} value={goal} onChange={(e) => setGoal(e.target.value)} />
            </label>
            <button className="btn btn--primary btn--block" type="submit">
              Enregistrer
            </button>
            <div className="profile__danger">
              {confirmReset ? (
                <>
                  <span className="muted">Effacer toutes vos données locales ?</span>
                  <div className="row">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(false)}>
                      Annuler
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() => {
                        onReset()
                        notify('Données réinitialisées (démo restaurée)', null, 'info')
                        setOpen(false)
                      }}
                    >
                      Réinitialiser
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" className="link-btn" onClick={() => setConfirmReset(true)}>
                  <RotateCcw size={14} /> Réinitialiser les données
                </button>
              )}
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}
