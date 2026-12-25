import type { LegalPageCopy, LegalSection, LocaleCode } from './types'

interface Change {
  updated: string
  /** Takes the place of the section that has the same title. */
  section: LegalSection
}

/** What the legal pages say when Cloudflare serves the site instead of the server of the publisher. */
const CLOUDFLARE: Record<LocaleCode, Record<'legal' | 'privacy', Change>> = {
  fr: {
    legal: {
      updated: '25 décembre 2026',
      section: {
        title: 'Hébergement',
        paragraphs: [
          'Le site est hébergé par Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis, téléphone : +1 888 993 5273.',
          'Les fichiers du CV et la mesure d’audience sont hébergés par OVH SAS, 2 rue Kellermann, 59100 Roubaix, France (RCS Lille Métropole 424 761 419 00045), téléphone : +33 9 72 10 10 07.',
        ],
      },
    },
    privacy: {
      updated: '25 décembre 2026',
      section: {
        title: 'Adresse IP et sécurité',
        paragraphs: [
          'Le site est servi par Cloudflare, dont les serveurs peuvent se trouver hors de l’Union européenne : votre adresse IP et le contenu du formulaire de contact y transitent. Le site n’y enregistre ni l’un ni l’autre.',
          'Pour limiter les envois abusifs, Cloudflare compte les envois du formulaire par adresse IP pendant une minute. Cloudflare et le serveur de l’éditeur peuvent aussi consigner les adresses IP dans leurs journaux techniques, à des fins de sécurité.',
        ],
      },
    },
  },
  en: {
    legal: {
      updated: '25 December 2026',
      section: {
        title: 'Hosting',
        paragraphs: [
          'The website is hosted by Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, United States, phone: +1 888 993 5273.',
          'The resume files and the audience measurement are hosted by OVH SAS, 2 rue Kellermann, 59100 Roubaix, France (RCS Lille Métropole 424 761 419 00045), phone: +33 9 72 10 10 07.',
        ],
      },
    },
    privacy: {
      updated: '25 December 2026',
      section: {
        title: 'IP address and security',
        paragraphs: [
          'The website is served by Cloudflare, whose servers may be outside the European Union: your IP address and the content of the contact form go through them. The website records neither of them there.',
          'To limit abuse, Cloudflare counts the submissions of the form by IP address for one minute. Cloudflare and the publisher’s server may also record IP addresses in their technical logs for security purposes.',
        ],
      },
    },
  },
}

export function hostedCopy(
  copy: LegalPageCopy,
  page: 'legal' | 'privacy',
  locale: string,
  hosting: string,
): LegalPageCopy {
  if (hosting !== 'cloudflare') return copy
  const { updated, section } = CLOUDFLARE[locale === 'en' ? 'en' : 'fr'][page]
  return {
    ...copy,
    updated,
    sections: copy.sections.map((former) => (former.title === section.title ? section : former)),
  }
}
