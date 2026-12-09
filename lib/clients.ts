// Every client and partner shown on the home page. Names and project types only:
// contacts, phones and amounts from Thorque Hub never belong here.
export type Client = {
  name: string
  /** key under home.clients.types */
  type: string
  logo: string
  w: number
  h: number
  /** white or light logos sit on a dark plate */
  dark?: boolean
  /** case page under /portfolio/<slug>, when there is one */
  slug?: string
}

export const clients: Client[] = [
  { name: "Vandalia", type: "vandalia", logo: "/empresas/logos/vandalia.webp", w: 600, h: 166, slug: "vandalia" },
  { name: "Brafh", type: "brafh", logo: "/empresas/logos/brafh.webp", w: 560, h: 560, slug: "brafh" },
  { name: "Industrias Facciano", type: "facciano", logo: "/empresas/logos/facciano.webp", w: 653, h: 83, slug: "industrias-facciano" },
  { name: "UTN", type: "utn", logo: "/empresas/logos/utn.webp", w: 1200, h: 311, slug: "utn" },
  { name: "Posgrados UNR", type: "unr", logo: "/empresas/logos/unr.webp", w: 800, h: 401, dark: true, slug: "posgrados-unr" },
  { name: "Arroyo Fitness", type: "arroyo", logo: "/empresas/arroyofitness.webp", w: 245, h: 105, slug: "arroyo-fitness" },
  { name: "Credimundo", type: "credimundo", logo: "/empresas/credimundo.webp", w: 542, h: 640, slug: "credimundo" },
  { name: "RBA Residents", type: "rba", logo: "/empresas/rbaresidents.webp", w: 640, h: 307, slug: "rba-residents" },
  { name: "Agribusiness", type: "agribusiness", logo: "/empresas/agribusiness.webp", w: 640, h: 152, dark: true, slug: "agribusiness" },
  { name: "Grid", type: "grid", logo: "/empresas/grid.webp", w: 640, h: 195, slug: "grid" },
  { name: "HopesLab", type: "hopeslab", logo: "/empresas/hopeslab.webp", w: 640, h: 174, slug: "hopeslab" },
  { name: "Ocularis", type: "ocularis", logo: "/empresas/ocularis.webp", w: 210, h: 146, slug: "ocularis" },
  { name: "Gaje", type: "gaje", logo: "/empresas/logos/gaje.webp", w: 538, h: 461 },
  { name: "DisDen", type: "disden", logo: "/empresas/logos/disden.webp", w: 800, h: 219 },
  { name: "Axeros Group", type: "axeros", logo: "/empresas/logos/axeros.webp", w: 226, h: 45, dark: true },
  { name: "Libros Silvestres", type: "silvestres", logo: "/empresas/logos/libros-silvestres.webp", w: 699, h: 103 },
  { name: "Gabbee", type: "gabbee", logo: "/empresas/logos/gabbee.webp", w: 378, h: 378 },
]

export type Partner = { name: string; logo: string; w: number; h: number; dark?: boolean; url?: string }

export const partners: Partner[] = [
  { name: "Streambe", logo: "/empresas/logos/streambe.webp", w: 534, h: 111, dark: true, url: "https://streambe.com" },
  { name: "AyJ Sistemas", logo: "/empresas/logos/ayj-sistemas.webp", w: 600, h: 543, url: "https://ayjsistemas.com" },
  { name: "Clase X", logo: "/empresas/logos/clase-x.webp", w: 245, h: 70, dark: true },
  { name: "Gabbee", logo: "/empresas/logos/gabbee.webp", w: 378, h: 378 },
  { name: "UTN", logo: "/empresas/logos/utn-frro.webp", w: 578, h: 80, url: "https://www.frro.utn.edu.ar" },
]
