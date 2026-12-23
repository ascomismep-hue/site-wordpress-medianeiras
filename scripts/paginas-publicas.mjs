import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { origemPublica, paginasPublicas } from "../src/data/paginasPublicas.js";

const base = await readFile("dist/index.html", "utf8");
const escapar = (texto) => texto.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

for (const [rota, pagina] of Object.entries(paginasPublicas)) {
  const url = origemPublica + rota;
  const titulo = escapar(pagina.titulo);
  const descricao = escapar(pagina.descricao);
  const metadados = [
    ...(pagina.noindex ? ['<meta name="robots" content="noindex">'] : []),
    '<base href="/">',
    `<title>${titulo}</title>`,
    `<meta name="description" content="${descricao}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${titulo}">`,
    `<meta property="og:description" content="${descricao}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${origemPublica}/logo.png">`,
  ].join("\n    ");
  const pasta = join("dist", rota.slice(1));
  await mkdir(pasta, { recursive: true });
  await writeFile(join(pasta, "index.html"), base.replace(/<!-- METADADOS_PUBLICOS -->\s*<title>[^<]*<\/title>/, metadados));
}

const urls = Object.keys(paginasPublicas).filter((rota) => !paginasPublicas[rota].noindex).map((rota) => `  <url><loc>${origemPublica + rota}</loc></url>`).join("\n");
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
await writeFile("dist/robots.txt", `User-agent: *\nDisallow: /admin\nSitemap: ${origemPublica}/sitemap.xml\n`);
