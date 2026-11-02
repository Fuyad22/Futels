// The founder's public details, used by the homepage team card, the /founder page and the
// structured data (JSON-LD) that tells search engines who the founder is. Keep every fact here
// matching what the pages say, so Google sees one consistent person.

export const FOUNDER = {
  name: "Fuyad Hassan",
  role: "Founder & CEO",
  company: "Futels Technology",
  education: "BSc in Software Engineering, Metropolitan University, Bangladesh",
  bio: "Founded Futels Technology to build small, sharp software for the way people actually work, starting with tools for schools, farmers and freelancers. A full-stack and machine-learning developer who builds every Futels product from design to deployment.",
  photo: "/team/fuyad-hassan.jpg",
  links: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/fuyad-hassan/" },
    { label: "GitHub", href: "https://github.com/Fuyad22" },
    { label: "Portfolio", href: "https://fuyad22.github.io/fuyad/" },
  ],
  knowsAbout: ["Full-stack web development", "Machine learning", "Mobile app development", "Software engineering"],
};

/** The founder as a schema.org Person; `url` is the site origin (no trailing slash). */
export function founderPersonJsonLd(url: string) {
  return {
    "@type": "Person",
    "@id": `${url}/founder#person`,
    name: FOUNDER.name,
    url: `${url}/founder`,
    jobTitle: FOUNDER.role,
    description: `${FOUNDER.name} is the founder and CEO of ${FOUNDER.company}, a software company in Bangladesh. A full-stack and machine-learning developer.`,
    image: `${url}${FOUNDER.photo}`,
    nationality: { "@type": "Country", name: "Bangladesh" },
    worksFor: { "@id": `${url}/#organization` },
    knowsAbout: FOUNDER.knowsAbout,
    sameAs: FOUNDER.links.map((link) => link.href),
  };
}
