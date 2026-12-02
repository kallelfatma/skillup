// Mise en page commune à toutes les pages (chapitre 7 : Layout + Outlet).
// Sidebar, Topbar et barre mobile restent affichées ; seule la page au centre change :
// c'est la route enfant (Accueil, Ressources…) déclarée dans App.jsx.
import { useEffect } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { MobileNav, Sidebar } from '../components/Sidebar.jsx'
import Topbar from '../components/Topbar.jsx'
import ParticleField from '../components/ParticleField.jsx'

// Transition de page : flou + glissement
const pageMotion = {
  initial: { opacity: 0, y: 24, filter: 'blur(10px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] }, transitionEnd: { filter: 'none' } },
  exit: { opacity: 0, y: -12, filter: 'blur(6px)', transition: { duration: 0.22, ease: [0.65, 0, 0.35, 1] } },
}

export default function MainLayout({ theme, user, stats, favoritesCount, onThemeChange, onUserChange, onReset, notify }) {
  const location = useLocation()
  // useOutlet() renvoie la même chose que <Outlet /> (la page de la route active),
  // mais sous forme de valeur : la page qui sort garde ainsi son contenu pendant l'animation.
  const outlet = useOutlet()

  // Retour en haut à chaque changement de page
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const badges = {
    '/favoris': favoritesCount,
    '/revisions': stats.overdue + stats.dueToday,
  }

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <div className="backdrop__blob backdrop__blob--a" />
        <div className="backdrop__blob backdrop__blob--b" />
        <div className="backdrop__blob backdrop__blob--c" />
        <div className="backdrop__grid" />
        <div className="backdrop__noise" />
      </div>
      <ParticleField />

      <div className="shell">
        <Sidebar badges={badges} stats={stats} user={user} />
        <div className="shell__main">
          <Topbar theme={theme} user={user} onThemeChange={onThemeChange} onUserChange={onUserChange} onReset={onReset} notify={notify} />
          <AnimatePresence mode="wait">
            <motion.main key={location.pathname} className="page" {...pageMotion}>
              {outlet}
            </motion.main>
          </AnimatePresence>
        </div>
      </div>
      <MobileNav badges={badges} />
    </>
  )
}
