// Composant racine : il contient TOUTES les données de l'application (useState),
// les sauvegarde dans le localStorage (useEffect) et les transmet aux pages par les props.
// Les pages ne modifient jamais les données directement : elles appellent les fonctions
// reçues en props (onAddTask, onToggleFavorite…), qui mettent à jour l'état ici.
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import MainLayout from './layouts/MainLayout.jsx'
import BootLoader from './components/BootLoader.jsx'
import Toasts from './components/Toasts.jsx'
import Home from './pages/Home.jsx'
import Resources from './pages/Resources.jsx'
import Favorites from './pages/Favorites.jsx'
import Revisions from './pages/Revisions.jsx'
import ResourceDetails from './pages/ResourceDetails.jsx'
import Assistant from './pages/Assistant.jsx'
import NotFound from './pages/NotFound.jsx'
import { DEMO_ACTIVITY, DEMO_FAVORITES, DEMO_FOCUS, DEMO_LIBRARY, DEMO_PROGRESS, DEMO_TASKS, DEMO_USER } from './data/demo.js'
import { computeStats } from './utils/stats.js'
import { uid } from './utils/id.js'

// Lit une valeur dans le localStorage (ou renvoie la valeur par défaut au premier lancement)
function load(key, defaultValue) {
  try {
    const text = localStorage.getItem(key)
    return text ? JSON.parse(text) : defaultValue
  } catch {
    return defaultValue
  }
}

export default function App() {
  // ---------- États (initialisés depuis le localStorage) ----------
  const [theme, setTheme] = useState(() => load('skillup-theme', 'light'))
  const [user, setUser] = useState(() => load('skillup-user', DEMO_USER))
  const [library, setLibrary] = useState(() => load('skillup-library', DEMO_LIBRARY))
  const [favorites, setFavorites] = useState(() => load('skillup-favorites', DEMO_FAVORITES))
  const [progress, setProgress] = useState(() => load('skillup-progress', DEMO_PROGRESS))
  const [tasks, setTasks] = useState(() => load('skillup-tasks', DEMO_TASKS))
  const [focus, setFocus] = useState(() => load('skillup-focus', DEMO_FOCUS))
  const [activity, setActivity] = useState(() => load('skillup-activity', DEMO_ACTIVITY))
  const [chat, setChat] = useState(() => load('skillup-chat', []))

  // Notifications et écran d'ouverture (non sauvegardés)
  const [toasts, setToasts] = useState([])
  const [booting, setBooting] = useState(() => !sessionStorage.getItem('skillup-booted'))

  // ---------- Persistance : on sauvegarde chaque donnée quand elle change ----------
  useEffect(() => {
    localStorage.setItem('skillup-theme', JSON.stringify(theme))
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => localStorage.setItem('skillup-user', JSON.stringify(user)), [user])
  useEffect(() => localStorage.setItem('skillup-library', JSON.stringify(library)), [library])
  useEffect(() => localStorage.setItem('skillup-favorites', JSON.stringify(favorites)), [favorites])
  useEffect(() => localStorage.setItem('skillup-progress', JSON.stringify(progress)), [progress])
  useEffect(() => localStorage.setItem('skillup-tasks', JSON.stringify(tasks)), [tasks])
  useEffect(() => localStorage.setItem('skillup-focus', JSON.stringify(focus)), [focus])
  useEffect(() => localStorage.setItem('skillup-activity', JSON.stringify(activity)), [activity])
  useEffect(() => localStorage.setItem('skillup-chat', JSON.stringify(chat)), [chat])

  // Statistiques recalculées à chaque rendu à partir des données
  const stats = computeStats({ tasks, progress, focus, activity, user })

  // ---------- Notifications ----------
  function dismissToast(id) {
    setToasts((list) => list.filter((t) => t.id !== id))
  }

  // action (facultative) : { label: 'Annuler', onClick: () => … }
  function notify(message, action = null, tone = 'success') {
    const id = uid()
    setToasts((list) => [...list.slice(-2), { id, message, action, tone }])
    setTimeout(() => dismissToast(id), 4200)
  }

  // ---------- Journal d'activité (affiché sur l'accueil) ----------
  function addActivity(type, text) {
    const entry = { id: uid(), type, text, at: new Date().toISOString() }
    setActivity((list) => [entry, ...list].slice(0, 40))
  }

  // Garde une copie locale du livre (pour l'afficher dans les favoris même hors connexion)
  function rememberResource(resource) {
    setLibrary((lib) => ({ ...lib, [resource.id]: { ...lib[resource.id], ...resource } }))
  }

  // ---------- Favoris ----------
  const isFavorite = (id) => favorites.some((f) => f.id === id)

  function addFavorite(resource) {
    const item = { id: resource.id, collection: 'À voir', note: '', addedAt: new Date().toISOString() }
    // Dédoublonnage : on n'ajoute pas un livre déjà présent
    setFavorites((list) => (list.some((f) => f.id === resource.id) ? list : [item, ...list]))
    rememberResource(resource)
    addActivity('favorite', `Ajouté aux favoris : ${resource.title}`)
  }

  function deleteFavorite(id) {
    setFavorites((list) => list.filter((f) => f.id !== id))
  }

  function toggleFavorite(resource) {
    if (isFavorite(resource.id)) {
      deleteFavorite(resource.id)
      addActivity('favorite', `Retiré des favoris : ${resource.title}`)
      notify('Retiré des favoris', { label: 'Annuler', onClick: () => addFavorite(resource) })
    } else {
      addFavorite(resource)
      notify('Ajouté aux favoris', { label: 'Annuler', onClick: () => deleteFavorite(resource.id) })
    }
  }

  // Suppression depuis la page Favoris : « Annuler » remet le favori à sa place
  function removeFavorite(fav) {
    const index = favorites.findIndex((f) => f.id === fav.id)
    const title = library[fav.id]?.title ?? ''
    deleteFavorite(fav.id)
    addActivity('favorite', `Retiré des favoris : ${title}`)
    notify(`« ${title} » retiré`, {
      label: 'Annuler',
      // Insertion sans splice : avant + élément + après
      onClick: () => setFavorites((list) => (list.some((f) => f.id === fav.id) ? list : [...list.slice(0, index), fav, ...list.slice(index)])),
    })
  }

  function updateFavorite(id, changes) {
    setFavorites((list) => list.map((f) => (f.id === id ? { ...f, ...changes } : f)))
  }

  // ---------- Progression de lecture ----------
  function setResourceProgress(resource, value) {
    const v = Math.max(0, Math.min(100, Math.round(value)))
    setProgress((p) => ({ ...p, [resource.id]: v }))
    rememberResource(resource)
    addActivity('progress', v === 100 ? `Ressource terminée : ${resource.title}` : `Progression « ${resource.title} » → ${v} %`)
  }

  // ---------- Tâches de révision ----------
  function addTask(task) {
    setTasks((list) => [task, ...list])
    addActivity('task', `Nouvelle tâche : ${task.title}`)
  }

  function updateTask(task) {
    setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, ...task } : t)))
  }

  function toggleTask(id) {
    const task = tasks.find((t) => t.id === id)
    if (!task) return
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
    if (!task.done) addActivity('task', `Tâche terminée : ${task.title}`)
  }

  function deleteTask(id) {
    setTasks((list) => list.filter((t) => t.id !== id))
  }

  function restoreTask(task) {
    setTasks((list) => [task, ...list.filter((t) => t.id !== task.id)])
  }

  // ---------- Minuteur focus ----------
  function logFocus(minutes) {
    setFocus((list) => [{ at: new Date().toISOString(), minutes }, ...list].slice(0, 200))
    addActivity('focus', `Session focus de ${minutes} min terminée`)
  }

  // ---------- Assistant ----------
  function addMessage(message) {
    setChat((list) => [...list, { id: uid(), at: new Date().toISOString(), ...message }].slice(-80))
  }

  // ---------- Profil ----------
  function resetData() {
    setUser(DEMO_USER)
    setLibrary(DEMO_LIBRARY)
    setFavorites(DEMO_FAVORITES)
    setProgress(DEMO_PROGRESS)
    setTasks(DEMO_TASKS)
    setFocus(DEMO_FOCUS)
    setActivity(DEMO_ACTIVITY)
    setChat([])
  }

  function finishBoot() {
    sessionStorage.setItem('skillup-booted', '1')
    setBooting(false)
  }

  return (
    <>
      <Routes>
        {/* Route parente : contient le Layout principal (Sidebar + Topbar).
            Les routes enfants s'affichent à l'emplacement de l'Outlet. */}
        <Route
          path="/"
          element={
            <MainLayout
              theme={theme}
              user={user}
              stats={stats}
              favoritesCount={favorites.length}
              onThemeChange={setTheme}
              onUserChange={setUser}
              onReset={resetData}
              notify={notify}
            />
          }
        >
          <Route
            index
            element={
              <Home
                user={user}
                tasks={tasks}
                favorites={favorites}
                library={library}
                progress={progress}
                activity={activity}
                stats={stats}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onToggleTask={toggleTask}
                onLogFocus={logFocus}
                notify={notify}
              />
            }
          />
          <Route path="ressources" element={<Resources progress={progress} isFavorite={isFavorite} onToggleFavorite={toggleFavorite} />} />
          <Route
            path="ressources/:id"
            element={
              <ResourceDetails
                library={library}
                progress={progress}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onSetProgress={setResourceProgress}
                notify={notify}
              />
            }
          />
          <Route
            path="favoris"
            element={
              <Favorites
                favorites={favorites}
                library={library}
                progress={progress}
                onRemove={removeFavorite}
                onUpdate={updateFavorite}
                onReorder={setFavorites}
              />
            }
          />
          <Route
            path="revisions"
            element={
              <Revisions
                tasks={tasks}
                stats={stats}
                onAdd={addTask}
                onUpdate={updateTask}
                onToggle={toggleTask}
                onDelete={deleteTask}
                onRestore={restoreTask}
                notify={notify}
              />
            }
          />
          {/* Ancienne adresse conservée : redirige vers /revisions */}
          <Route path="planner" element={<Navigate to="/revisions" replace />} />
          <Route path="assistant" element={<Assistant user={user} chat={chat} onAddMessage={addMessage} onClearChat={() => setChat([])} notify={notify} />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>

      <Toasts toasts={toasts} onDismiss={dismissToast} />
      <AnimatePresence>{booting && <BootLoader onDone={finishBoot} />}</AnimatePresence>
    </>
  )
}
