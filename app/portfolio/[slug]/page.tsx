import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { projects, getProject } from "@/lib/projects"
import { ProjectDetail } from "@/components/sections/project-detail"
import es from "@/messages/es.json"

const SITE = "https://thorque.com.ar"

// each case page carries its own title, description and canonical (before, every case repeated the home's)
type CaseCopy = { tagline?: string; challenge?: string; solution?: string }
const copyOf = (slug: string): CaseCopy =>
  ((es as unknown as { portfolio: { projects: Record<string, CaseCopy> } }).portfolio.projects[slug]) ?? {}

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) return {}
  const { tagline } = copyOf(slug)
  const title = `Caso ${project.name}: software a medida | Thorque`
  const description = tagline ?? `Caso de software a medida de Thorque Software para ${project.name}.`
  const url = `${SITE}/portfolio/${slug}/`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Thorque Software", locale: "es_AR", type: "article", images: [{ url: "/assets/share.jpg", width: 1200, height: 630, alt: `Caso ${project.name} de Thorque Software` }] },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) notFound()

  const { tagline, challenge, solution } = copyOf(slug)
  const url = `${SITE}/portfolio/${slug}/`
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#caso`,
        name: `Caso ${project.name}`,
        headline: tagline ?? project.name,
        description: [challenge, solution].filter(Boolean).join(" "),
        url,
        inLanguage: "es-AR",
        about: { "@type": "Organization", name: project.name, ...(project.url ? { url: project.url } : {}) },
        creator: { "@type": "Organization", name: "Thorque Software", url: `${SITE}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Casos", item: `${SITE}/#casos` },
          { "@type": "ListItem", position: 3, name: project.name, item: url },
        ],
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProjectDetail project={project} />
    </>
  )
}
