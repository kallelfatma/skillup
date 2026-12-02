// Statistiques calculées à partir des données (jamais stockées).
// App.jsx appelle computeStats() à chaque rendu et passe le résultat aux pages par les props.
import { addDays, toKey, todayKey } from './date.js'

const DAY_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']

export function computeStats({ tasks, progress, focus, activity, user }) {
  const today = todayKey()
  const tasksDone = tasks.filter((t) => t.done).length
  const tasksOpen = tasks.length - tasksDone
  const overdue = tasks.filter((t) => !t.done && t.due < today).length
  const dueToday = tasks.filter((t) => !t.done && t.due === today).length

  const progressValues = Object.values(progress)
  const completed = progressValues.filter((v) => v >= 100).length
  const started = progressValues.filter((v) => v > 0 && v < 100).length
  const avgProgress = progressValues.length ? Math.round(progressValues.reduce((a, b) => a + b, 0) / progressValues.length) : 0

  // Minutes de focus des 7 derniers jours, jour par jour
  const week = [6, 5, 4, 3, 2, 1, 0].map((daysAgo) => {
    const d = addDays(new Date(), -daysAgo)
    const key = toKey(d)
    const minutes = focus.filter((f) => toKey(new Date(f.at)) === key).reduce((a, f) => a + f.minutes, 0)
    return { key, label: DAY_LABELS[d.getDay()], minutes }
  })
  const weekMinutes = week.reduce((a, d) => a + d.minutes, 0)

  // Série : nombre de jours consécutifs avec une activité (aujourd'hui ou hier inclus)
  const activeDays = [...activity.map((a) => toKey(new Date(a.at))), ...focus.map((f) => toKey(new Date(f.at)))]
  let streak = 0
  let cursor = activeDays.includes(today) ? new Date() : addDays(new Date(), -1)
  while (activeDays.includes(toKey(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }

  return {
    tasksDone,
    tasksOpen,
    tasksTotal: tasks.length,
    taskRate: tasks.length ? Math.round((tasksDone / tasks.length) * 100) : 0,
    overdue,
    dueToday,
    completed,
    started,
    avgProgress,
    week,
    weekMinutes,
    goalRate: Math.min(100, Math.round((weekMinutes / Math.max(1, user.weeklyGoal)) * 100)),
    streak,
  }
}
