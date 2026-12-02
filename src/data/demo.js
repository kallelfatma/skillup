// Données de démonstration : utilisées seulement au premier lancement,
// quand le localStorage est encore vide.
import { addDays, toKey } from '../utils/date.js'
import { uid } from '../utils/id.js'

const now = new Date()
const day = (n) => toKey(addDays(now, n))
const ago = (hours) => new Date(now.getTime() - hours * 3600000).toISOString()

export const DEMO_USER = { name: 'Fatma', weeklyGoal: 300 }

// Copie locale des livres Open Library déjà utilisés (favoris, progression)
export const DEMO_LIBRARY = {
  OL17192141W: { id: 'OL17192141W', title: 'Automate the Boring Stuff with Python', author: 'Al Sweigart', categoryId: 'programming', coverId: 7363640, year: 2015 },
  OL4781294W: { id: 'OL4781294W', title: 'Introduction to Algorithms', author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest', categoryId: 'algo', coverId: 2341462, year: 1990 },
  OL2945002W: { id: 'OL2945002W', title: 'Database Design for Mere Mortals', author: 'Michael J. Hernandez', categoryId: 'db', coverId: 135738, year: 1996 },
  OL20709638W: { id: 'OL20709638W', title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow', author: 'Aurélien Géron', categoryId: 'ml', coverId: 9388208, year: 2019 },
}

export const DEMO_FAVORITES = [
  { id: 'OL4781294W', collection: 'En cours', note: 'Chapitres 6 à 8 pour l’examen.', addedAt: ago(30) },
  { id: 'OL20709638W', collection: 'À voir', note: '', addedAt: ago(52) },
  { id: 'OL2945002W', collection: 'Terminé', note: 'Très utile pour le TP BD.', addedAt: ago(80) },
]

export const DEMO_PROGRESS = { OL4781294W: 45, OL2945002W: 100, OL20709638W: 20, OL17192141W: 70 }

export const DEMO_TASKS = [
  { id: uid(), title: 'Réviser les jointures SQL', subject: 'Bases de données', due: day(0), priority: 'high', done: false, notes: 'INNER, LEFT, RIGHT + exercices du TD 4', createdAt: ago(20) },
  { id: uid(), title: 'Projet React : page Favoris', subject: 'Développement web', due: day(2), priority: 'high', done: false, notes: '', createdAt: ago(40) },
  { id: uid(), title: 'Fiche résumé — valeurs propres', subject: 'Mathématiques', due: day(4), priority: 'medium', done: false, notes: '', createdAt: ago(44) },
  { id: uid(), title: 'Lire le chapitre 3 de Pro Git', subject: 'Outils', due: day(6), priority: 'low', done: false, notes: '', createdAt: ago(60) },
  { id: uid(), title: 'Exercices sur les tris (VisuAlgo)', subject: 'Algorithmique', due: day(-1), priority: 'medium', done: true, notes: '', createdAt: ago(70) },
  { id: uid(), title: 'Quiz Kaggle Python — leçon 4', subject: 'Data', due: day(-2), priority: 'low', done: true, notes: '', createdAt: ago(90) },
]

export const DEMO_FOCUS = [
  { at: ago(2), minutes: 25 },
  { at: ago(26), minutes: 50 },
  { at: ago(28), minutes: 25 },
  { at: ago(50), minutes: 45 },
  { at: ago(75), minutes: 25 },
  { at: ago(98), minutes: 60 },
  { at: ago(122), minutes: 30 },
]

export const DEMO_ACTIVITY = [
  { id: uid(), type: 'focus', text: 'Session focus de 25 min terminée', at: ago(2) },
  { id: uid(), type: 'progress', text: 'Progression « Introduction to Algorithms » → 45 %', at: ago(5) },
  { id: uid(), type: 'task', text: 'Tâche terminée : Exercices sur les tris', at: ago(22) },
  { id: uid(), type: 'favorite', text: 'Ajouté aux favoris : Introduction to Algorithms', at: ago(30) },
  { id: uid(), type: 'task', text: 'Tâche terminée : Quiz Kaggle Python', at: ago(49) },
]
