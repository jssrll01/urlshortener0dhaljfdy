import { useSettings } from './settings.jsx'

const D = {
  en: {
    home: 'Home', links: 'Links', create: 'Create', stats: 'Stats', settings: 'Settings',
    newLink: 'New link', createSub: 'Paste a long URL and shorten it.',
    analytics: 'Analytics', analyticsSub: 'How your links are performing.',
    settingsSub: 'Make URLink yours.', recent: 'Recent links', viewAll: 'View all',
    pinned: 'Pinned', shorten: 'Shorten link', search: 'Search links', yourLinks: 'Your private links, all in one place.',
    morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', late: 'Working late'
  },
  es: {
    home: 'Inicio', links: 'Enlaces', create: 'Crear', stats: 'Datos', settings: 'Ajustes',
    newLink: 'Nuevo enlace', createSub: 'Pega una URL larga y acortala.',
    analytics: 'Analitica', analyticsSub: 'Como rinden tus enlaces.',
    settingsSub: 'Haz URLink tuyo.', recent: 'Enlaces recientes', viewAll: 'Ver todo',
    pinned: 'Fijados', shorten: 'Acortar enlace', search: 'Buscar enlaces', yourLinks: 'Tus enlaces privados en un solo lugar.',
    morning: 'Buenos dias', afternoon: 'Buenas tardes', evening: 'Buenas noches', late: 'Trabajando hasta tarde'
  },
  fr: {
    home: 'Accueil', links: 'Liens', create: 'Creer', stats: 'Stats', settings: 'Reglages',
    newLink: 'Nouveau lien', createSub: 'Collez une longue URL et raccourcissez-la.',
    analytics: 'Analyses', analyticsSub: 'Les performances de vos liens.',
    settingsSub: 'Personnalisez URLink.', recent: 'Liens recents', viewAll: 'Tout voir',
    pinned: 'Epingles', shorten: 'Raccourcir le lien', search: 'Rechercher des liens', yourLinks: 'Vos liens prives, au meme endroit.',
    morning: 'Bonjour', afternoon: 'Bon apres-midi', evening: 'Bonsoir', late: 'Il se fait tard'
  }
}

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Espanol' },
  { value: 'fr', label: 'Francais' }
]

export function useT() {
  const { settings } = useSettings()
  const dict = D[settings.language] || D.en
  return (key) => (dict[key] !== undefined ? dict[key] : D.en[key] !== undefined ? D.en[key] : key)
}
