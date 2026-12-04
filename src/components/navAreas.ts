import { Music, Smile, User, BarChart3, Settings, Smartphone, Home as HomeIcon, CalendarDays, Camera, Gamepad2 } from 'lucide-react';

export const AREAS = [
  { to: '/', label: 'Startseite', sub: 'Übersicht & Schnellstart', icon: HomeIcon },
  { to: '/spiele', label: 'Spiele', sub: '50 Spiele in 6 Kategorien', icon: Gamepad2 },
  { to: '/abende', label: 'Spieleabende', sub: 'Laufend, unterbrochen & vergangen', icon: CalendarDays },
  { to: '/erinnerungen', label: 'Unsere Erinnerungen', sub: 'Fotos & Foto-Aufgaben', icon: Camera },
  { to: '/musik', label: 'Musikwünsche', sub: 'Lieder wünschen & bewerten', icon: Music },
  { to: '/stimmung', label: 'Gruppenstimmung', sub: 'Anonym & freiwillig', icon: Smile },
  { to: '/profile', label: 'Spielerprofile', sub: 'Profile, Erfolge, Wiederherstellung', icon: User },
  { to: '/statistiken', label: 'Statistiken', sub: 'Rückblick & Ehrenhalle', icon: BarChart3 },
  { to: '/beitreten', label: 'Runde beitreten', sub: 'Mit Code oder QR-Code', icon: Smartphone },
  { to: '/einstellungen', label: 'Einstellungen', sub: 'Ton, Zeitlimits, Datenschutz, Sicherung', icon: Settings },
];
