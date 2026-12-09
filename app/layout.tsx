import type { Metadata, Viewport } from 'next'
import { Roboto, Outfit, Geist_Mono } from 'next/font/google'
import Script from 'next/script'
import { ThemeProvider } from '@/components/theme-provider'
import { LanguageProvider } from '@/components/language-provider'
import './globals.css'

// Roboto: the brand manual's text face.
const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-roboto',
  display: 'swap',
})

// Outfit stands in for Code Next (the manual's display face) until its licensed
// web files are added; see the @font-face slot in public/assets/home.css.
const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
})

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
})

const TITLE = 'Software a medida para empresas y fábricas | Thorque'
const DESCRIPTION =
  'Software a medida para empresas y fábricas: control de producción, integración de sistemas e inteligencia artificial. Diagnóstico gratis, desde Rosario.'

export const metadata: Metadata = {
  metadataBase: new URL('https://thorque.com.ar'),
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'software a medida para empresas',
    'software para fábricas',
    'control de producción',
    'digitalizar procesos',
    'integración de sistemas',
    'automatización de procesos',
    'inteligencia artificial para empresas',
    'desarrollo de software en Rosario',
  ],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://thorque.com.ar/',
    siteName: 'Thorque Software',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/assets/share.jpg', width: 1200, height: 630, alt: 'Maqueta de una fábrica conectada a un sistema a medida de Thorque Software' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/assets/share.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  // read by the home page's design system (public/assets): the kind of page it is
  other: { 'site-kind': 'software', 'page-type': 'software' },
}

// Organization / ProfessionalService — grafo global del sitio.
// Su @id (#organization) es referenciado por el FAQPage de /preguntas-frecuentes.
const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'ProfessionalService'],
  '@id': 'https://thorque.com.ar/#organization',
  name: 'Thorque Software',
  url: 'https://thorque.com.ar/',
  description:
    'Empresa argentina de desarrollo de software a medida, automatización de procesos, integración de sistemas y agentes con inteligencia artificial para empresas en crecimiento.',
  slogan: 'Ordenamos la operación de tu empresa con tecnología a medida',
  logo: 'https://thorque.com.ar/thorque-dark.svg',
  image: 'https://thorque.com.ar/assets/share.jpg',
  foundingLocation: { '@type': 'Place', name: 'Rosario, Santa Fe, Argentina' },
  areaServed: [
    { '@type': 'Country', name: 'Argentina' },
    { '@type': 'Place', name: 'LATAM' },
  ],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Mendoza 1125',
    addressLocality: 'Rosario',
    addressRegion: 'Santa Fe',
    addressCountry: 'AR',
  },
  telephone: '+5493416009423',
  email: 'contacto@thorque.com.ar',
  knowsAbout: [
    'Desarrollo de software a medida',
    'Automatización de procesos empresariales',
    'Integración de sistemas y APIs',
    'Agentes de inteligencia artificial',
    'Bots de WhatsApp con IA',
    'Dashboards estratégicos',
    'Software para fábricas',
    'Control de producción',
    'Inteligencia artificial para empresas',
    'Next.js',
    'Node.js',
    'Python',
    'TypeScript',
    'PostgreSQL',
    'AWS',
    'Kubernetes',
  ],
  makesOffer: [
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Desarrollo de software a medida' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Automatización de procesos' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Integración de sistemas y APIs' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Bots inteligentes con IA' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Dashboards estratégicos' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Arquitectura escalable en la nube' } },
  ],
  sameAs: [
    'https://linkedin.com/company/thorque-software',
    'https://www.instagram.com/thorque_software/',
    'https://www.facebook.com/profile.php?id=61579726687034',
  ],
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#131325' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      className={`${roboto.variable} ${outfit.variable} ${geistMono.variable}`}
      data-type="software"
      data-radius="soft"
      data-buttons="arrow"
      data-motion=""
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <Script id="fb-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '828150772893555');
          fbq('track', 'PageView');`}
        </Script>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=828150772893555&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
