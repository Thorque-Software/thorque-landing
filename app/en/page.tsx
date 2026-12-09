import type { Metadata } from 'next'
import en from '@/messages/en.json'
import { HomePage } from '@/components/home/home-page'
import { KitStyles } from '@/components/home/kit'
import { LanguageProvider } from '@/components/language-provider'

// The home in English at its own address, so search engines and AI search index it (before, English
// was only a switch in the browser on the Spanish URL).
const URL = 'https://thorque.com.ar/en/'
const TITLE = 'Custom software for companies and factories | Thorque'
const DESCRIPTION =
  'Custom software for companies and factories: production control, systems integration and artificial intelligence. Free assessment, from Rosario, Argentina.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: URL,
    languages: { 'es-AR': 'https://thorque.com.ar/', en: URL, 'x-default': 'https://thorque.com.ar/' },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: 'Thorque Software',
    locale: 'en_US',
    alternateLocale: ['es_AR'],
    type: 'website',
    images: [{ url: '/assets/share.jpg', width: 1200, height: 630, alt: 'A factory model connected to a custom system by Thorque Software' }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/assets/share.jpg'] },
}

const ORG = { '@id': 'https://thorque.com.ar/#organization' }

const webPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': `${URL}#webpage`,
  url: URL,
  name: TITLE,
  description: DESCRIPTION,
  inLanguage: 'en',
  about: ORG,
  publisher: ORG,
}

// Same words as the answers shown on this page (messages/en.json).
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': `${URL}#faq`,
  inLanguage: 'en',
  about: ORG,
  mainEntity: en.home.faq.items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
}

export default function Page() {
  return (
    <>
      <KitStyles />
      {/* the page's language before the first paint (the root layout serves lang="es"), then the kit's head lines */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "document.documentElement.lang='en';document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)",
        }}
      />
      {[webPageSchema, faqSchema].map((schema) => (
        <script key={schema['@id']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      ))}
      <LanguageProvider fixed="en">
        <HomePage />
      </LanguageProvider>
    </>
  )
}
