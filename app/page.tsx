import type { Metadata } from 'next'
import es from '@/messages/es.json'
import { HomePage } from '@/components/home/home-page'
import { KitStyles } from '@/components/home/kit'
import { LanguageProvider } from '@/components/language-provider'

// the canonical belongs to this page only: the case pages and the FAQ must not inherit it
export const metadata: Metadata = {
  alternates: {
    canonical: 'https://thorque.com.ar/',
    languages: { 'es-AR': 'https://thorque.com.ar/', en: 'https://thorque.com.ar/en/', 'x-default': 'https://thorque.com.ar/' },
  },
}

const ORG = { '@id': 'https://thorque.com.ar/#organization' }

// The home page as a node of the site's graph. schema.org has no "partner" property for an
// Organization, so the partner companies are declared as what the page mentions.
const webPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': 'https://thorque.com.ar/#webpage',
  url: 'https://thorque.com.ar/',
  name: 'Software a medida para empresas y fábricas | Thorque',
  inLanguage: 'es-AR',
  about: ORG,
  publisher: ORG,
  mentions: [
    { '@type': 'Organization', name: 'Streambe', url: 'https://streambe.com', description: 'Empresa asociada de Thorque Software' },
    { '@type': 'Organization', name: 'AyJ Sistemas', url: 'https://ayjsistemas.com', description: 'Empresa asociada de Thorque Software' },
    { '@type': 'Organization', name: 'Clase X', description: 'Empresa asociada de Thorque Software' },
    { '@type': 'Organization', name: 'Gabbee', description: 'Empresa asociada de Thorque Software' },
    {
      '@type': 'CollegeOrUniversity',
      name: 'Universidad Tecnológica Nacional, Facultad Regional Rosario',
      url: 'https://www.frro.utn.edu.ar',
      description: 'Institución asociada de Thorque Software',
    },
  ],
}

const serviceSchema = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  '@id': 'https://thorque.com.ar/#servicio-software-a-medida',
  name: 'Desarrollo de software a medida para empresas y fábricas',
  serviceType: 'Desarrollo de software a medida',
  description:
    'Sistemas a medida para empresas y fábricas: control de producción, stock y compras, integración con ERP, tiendas online y portales, y agentes con inteligencia artificial.',
  provider: ORG,
  areaServed: { '@type': 'Country', name: 'Argentina' },
  audience: { '@type': 'BusinessAudience', audienceType: 'Dueños y gerentes de pymes industriales y fábricas' },
  offers: {
    '@type': 'Offer',
    name: 'Diagnóstico gratis y sin compromiso',
    description:
      'Una reunión de 30 minutos para entender la operación, una visita a la planta para ver cómo se trabaja hoy y una propuesta por escrito con alcance, etapas y precio.',
    price: '0',
    priceCurrency: 'ARS',
    url: 'https://thorque.com.ar/#contact',
    availability: 'https://schema.org/InStock',
  },
}

// Same words as the four answers shown on the page (messages/es.json, the language served).
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': 'https://thorque.com.ar/#faq',
  inLanguage: 'es-AR',
  about: ORG,
  mainEntity: es.home.faq.items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
}

export default function Page() {
  return (
    <>
      <KitStyles />
      {/* the hero's entrance and the moments' guard, set before the first paint (the kit's head lines) */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{if(localStorage.getItem('thorque-locale')==='en')location.replace('/en/')}catch(e){}document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)",
        }}
      />
      {[webPageSchema, serviceSchema, faqSchema].map((schema) => (
        <script key={schema['@id']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      ))}
      <LanguageProvider fixed="es">
        <HomePage />
      </LanguageProvider>
    </>
  )
}
