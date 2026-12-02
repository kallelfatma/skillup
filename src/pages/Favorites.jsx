// Page 3 — Favoris : collection personnelle, collections, notes,
// réorganisation par glisser-déposer (ou flèches), suppression avec annulation.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, Reorder, motion, useDragControls } from 'framer-motion'
import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Heart, Library, NotebookPen, Trash2 } from 'lucide-react'
import { getCategory, getOpenLibraryUrl } from '../services/openLibraryApi.js'
import PageHeader from '../components/PageHeader.jsx'
import { Cover } from '../components/ResourceCard.jsx'
import { Counter, MotionLink, Magnetic } from '../components/Motion.jsx'
import { timeAgo } from '../utils/date.js'

const COLLECTIONS = ['À voir', 'En cours', 'Terminé']

const SORTS = {
  manual: 'Ordre personnalisé',
  recent: 'Ajout récent',
  title: 'Titre A → Z',
  progress: 'Progression',
}

// Props reçues de App.jsx :
//   favorites, library, progress : données
//   onRemove(fav), onUpdate(id, changements), onReorder(nouvelleListe) : actions
export default function Favorites({ favorites: allFavorites, library, progress, onRemove, onUpdate, onReorder }) {
  const navigate = useNavigate()
  const open = (id) => navigate(`/ressources/${id}`)
  const [tab, setTab] = useState('all')
  const [sort, setSort] = useState('manual')

  // On garde seulement les favoris dont on connaît le livre
  const favorites = allFavorites.filter((f) => library[f.id])
  const canReorder = tab === 'all' && sort === 'manual'

  // Liste affichée : filtrée par collection puis triée (sur une copie)
  let list = tab === 'all' ? favorites : favorites.filter((f) => f.collection === tab)
  if (sort === 'recent') list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  if (sort === 'title') list = [...list].sort((a, b) => library[a.id].title.localeCompare(library[b.id].title, 'fr'))
  if (sort === 'progress') list = [...list].sort((a, b) => (progress[b.id] ?? 0) - (progress[a.id] ?? 0))

  const finished = favorites.filter((f) => (progress[f.id] ?? 0) >= 100).length
  const avg = favorites.length ? Math.round(favorites.reduce((a, f) => a + (progress[f.id] ?? 0), 0) / favorites.length) : 0

  // Échange immuable de deux éléments voisins (aucune mutation du tableau existant)
  const move = (id, dir) => {
    const i = allFavorites.findIndex((f) => f.id === id)
    const j = i + dir
    if (j < 0 || j >= allFavorites.length) return
    onReorder(allFavorites.map((f, k) => (k === i ? allFavorites[j] : k === j ? allFavorites[i] : f)))
  }

  return (
    <>
      <PageHeader eyebrow="03 — Collection" title="Vos" accent="favoris.">
        Votre bibliothèque personnelle. Classez chaque ressource dans une collection, ajoutez vos notes et réorganisez l'ordre par glisser-déposer.
      </PageHeader>

      {favorites.length === 0 ? (
        <div className="empty glass">
          <div className="empty__icon">
            <Heart size={28} />
          </div>
          <h3>Aucun favori pour l'instant</h3>
          <p>Touchez le cœur d'une ressource pour la retrouver ici, organisée comme vous le souhaitez.</p>
          <Magnetic as={MotionLink} to="/ressources" className="btn btn--primary">
            <Library size={16} /> Explorer les ressources
          </Magnetic>
        </div>
      ) : (
        <>
          <section className="fav-stats">
            <div className="fav-stat glass">
              <span className="eyebrow">Favoris</span>
              <strong>
                <Counter value={favorites.length} />
              </strong>
            </div>
            <div className="fav-stat glass">
              <span className="eyebrow">Lectures terminées</span>
              <strong>
                <Counter value={finished} />
              </strong>
            </div>
            <div className="fav-stat glass">
              <span className="eyebrow">Progression moyenne</span>
              <strong>
                <Counter value={avg} suffix=" %" />
              </strong>
            </div>
          </section>

          <div className="fav-controls">
            <div className="chips" role="tablist" aria-label="Collections">
              {['all', ...COLLECTIONS].map((c) => {
                const count = c === 'all' ? favorites.length : favorites.filter((f) => f.collection === c).length
                return (
                  <button key={c} role="tab" aria-selected={tab === c} className={`chip ${tab === c ? 'is-active' : ''}`} onClick={() => setTab(c)}>
                    {tab === c && <motion.span layoutId="fav-pill" className="chip__bg" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                    <span>{c === 'all' ? 'Toutes' : c}</span>
                    <span className="chip__count">{count}</span>
                  </button>
                )
              })}
            </div>
            <label className="fav-sort">
              <span className="sr-only">Trier</span>
              <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!canReorder && <p className="hint mono">Astuce : choisissez « Toutes » + « Ordre personnalisé » pour réorganiser par glisser-déposer.</p>}

          {list.length === 0 ? (
            <div className="empty glass">
              <h3>Collection vide</h3>
              <p>Aucune ressource dans « {tab} ». Changez la collection d'un favori depuis l'onglet « Toutes ».</p>
            </div>
          ) : canReorder ? (
            <Reorder.Group axis="y" values={allFavorites} onReorder={onReorder} className="fav-list">
              <AnimatePresence initial={false}>
                {allFavorites.map((fav, i) => (
                  <FavoriteRow key={fav.id} fav={fav} resource={library[fav.id]} progress={progress[fav.id] ?? 0} index={i} total={allFavorites.length} reorderable onOpen={open} onRemove={onRemove} onUpdate={onUpdate} onMove={move} />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          ) : (
            <motion.ul layout className="fav-list">
              <AnimatePresence initial={false}>
                {list.map((fav, i) => (
                  <FavoriteRow key={fav.id} fav={fav} resource={library[fav.id]} progress={progress[fav.id] ?? 0} index={i} total={list.length} onOpen={open} onRemove={onRemove} onUpdate={onUpdate} />
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </>
      )}

    </>
  )
}

// Une ligne de favori : les données (fav, resource, progress) et les actions arrivent par props
function FavoriteRow({ fav, resource: r, progress, index, total, reorderable = false, onOpen, onRemove, onUpdate, onMove }) {
  const controls = useDragControls()
  const [note, setNote] = useState(fav.note)
  const [editing, setEditing] = useState(false)

  const anim = {
    layout: 'position',
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, x: -60, height: 0, marginBottom: 0, transition: { duration: 0.3 } },
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  }

  const body = (
    <div className="fav glass glow-border">
      {reorderable && (
        <div className="fav__handle">
          <button className="fav__grip" onPointerDown={(e) => controls.start(e)} aria-label="Glisser pour réorganiser" title="Glisser pour réorganiser">
            <GripVertical size={18} />
          </button>
          <button className="icon-btn icon-btn--sm" onClick={() => onMove(fav.id, -1)} disabled={index === 0} aria-label="Monter">
            <ArrowUp size={14} />
          </button>
          <button className="icon-btn icon-btn--sm" onClick={() => onMove(fav.id, 1)} disabled={index === total - 1} aria-label="Descendre">
            <ArrowDown size={14} />
          </button>
        </div>
      )}

      <button className="fav__cover" onClick={() => onOpen(fav.id)} aria-label={`Détails : ${r.title}`}>
        <Cover resource={r} />
      </button>

      <div className="fav__main">
        <div className="fav__top">
          <span className="eyebrow">{getCategory(r.categoryId)?.label ?? 'Livre'}</span>
          <span className="mono muted fav__added">ajouté {timeAgo(fav.addedAt)}</span>
        </div>
        <button className="fav__title" onClick={() => onOpen(fav.id)}>
          {r.title}
        </button>
        <p className="muted fav__provider">
          {r.author}
          {r.year ? ` · ${r.year}` : ''}
        </p>

        <div className="fav__progress">
          <span className="bar">
            <motion.span initial={false} animate={{ scaleX: progress / 100 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
          </span>
          <span className="mono">{progress}%</span>
        </div>

        {editing ? (
          <textarea
            className="textarea fav__note-input"
            value={note}
            autoFocus
            maxLength={240}
            placeholder="Votre note personnelle…"
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => {
              onUpdate(fav.id, { note: note.trim() })
              setEditing(false)
            }}
            onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
          />
        ) : (
          <button className={`fav__note ${fav.note ? '' : 'is-empty'}`} onClick={() => setEditing(true)}>
            <NotebookPen size={14} /> {fav.note || 'Ajouter une note'}
          </button>
        )}
      </div>

      <div className="fav__side">
        <div className="seg" role="radiogroup" aria-label="Collection">
          {COLLECTIONS.map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={fav.collection === c}
              className={`seg__btn ${fav.collection === c ? 'is-active' : ''}`}
              onClick={() => onUpdate(fav.id, { collection: c })}
            >
              {fav.collection === c && <motion.span layoutId={`seg-${fav.id}`} className="seg__bg" />}
              <span>{c}</span>
            </button>
          ))}
        </div>
        <div className="row fav__actions">
          <a className="icon-btn icon-btn--sm" href={getOpenLibraryUrl(r.id)} target="_blank" rel="noreferrer noopener" aria-label="Voir sur Open Library" title="Voir sur Open Library">
            <ExternalLink size={15} />
          </a>
          <button className="icon-btn icon-btn--sm fav__remove" onClick={() => onRemove(fav)} aria-label="Retirer des favoris" title="Retirer des favoris">
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  )

  return reorderable ? (
    <Reorder.Item value={fav} dragListener={false} dragControls={controls} className="fav-item" {...anim} whileDrag={{ scale: 1.01, zIndex: 5, boxShadow: '0 24px 50px -24px rgba(38,51,45,.35)' }}>
      {body}
    </Reorder.Item>
  ) : (
    <motion.li className="fav-item" {...anim}>
      {body}
    </motion.li>
  )
}

