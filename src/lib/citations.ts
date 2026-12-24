import type { AuthorName, Publication } from '@/lib/types';

function toInitials(firstName: string): string {
  return firstName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => (part.endsWith('.') ? part : `${part[0]}.`))
    .join(' ');
}

function formatBibAuthors(authors: AuthorName[]): string {
  return authors.map((a) => `${a.last}, ${a.first}`).join(' and ');
}

function formatIeeeAuthors(authors: AuthorName[]): string {
  const formatted = authors.map((a) => `${toInitials(a.first)} ${a.last}`);
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(', ')}, and ${formatted[formatted.length - 1]}`;
}

function formatAbntAuthors(authors: AuthorName[]): string {
  return authors.map((a) => `${a.last.toUpperCase()}, ${toInitials(a.first)}`).join('; ');
}

function formatApaAuthors(authors: AuthorName[]): string {
  const formatted = authors.map((a) => `${a.last}, ${toInitials(a.first)}`);
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(', ')}, & ${formatted[formatted.length - 1]}`;
}

export function formatBibTeX(pub: Publication): string {
  const entryType =
    pub.type === 'journal'
      ? 'article'
      : pub.type === 'chapter'
        ? 'incollection'
        : 'inproceedings';
  const venueField = pub.type === 'journal' ? 'journal' : 'booktitle';
  const lines = [
    `@${entryType}{${pub.citeKey},`,
    `  author = {${formatBibAuthors(pub.authors)}},`,
    `  title = {{${pub.title}}},`,
    `  ${venueField} = {${pub.venue}},`,
    `  year = {${pub.year}},`,
  ];
  if (pub.volume) lines.push(`  volume = {${pub.volume}},`);
  if (pub.issue) lines.push(`  number = {${pub.issue}},`);
  if (pub.pages) lines.push(`  pages = {${pub.pages}},`);
  if (pub.doi) lines.push(`  doi = {${pub.doi}},`);
  else lines.push(`  url = {${pub.url}},`);
  lines.push('}');
  return lines.join('\n');
}

export function formatIEEE(pub: Publication): string {
  const venueParts = [pub.venue];
  if (pub.volume) venueParts.push(`vol. ${pub.volume}`);
  if (pub.issue) venueParts.push(`no. ${pub.issue}`);
  if (pub.pages) venueParts.push(`pp. ${pub.pages}`);
  venueParts.push(`${pub.year}.`);
  let result = `${formatIeeeAuthors(pub.authors)}, "${pub.title}," ${venueParts.join(', ')}`;
  if (pub.doi) result += ` doi: ${pub.doi}.`;
  return result;
}

export function formatABNT(pub: Publication): string {
  const auth = formatAbntAuthors(pub.authors);
  const authPart = auth.endsWith('.') ? auth : `${auth}.`;
  const details: string[] = [pub.venue];
  if (pub.volume) details.push(`v. ${pub.volume}`);
  if (pub.issue) details.push(`n. ${pub.issue}`);
  if (pub.pages) details.push(`p. ${pub.pages}`);
  details.push(`${pub.year}.`);
  const tail = pub.doi ? ` DOI: ${pub.doi}.` : ` Disponível em: ${pub.url}.`;
  return `${authPart} ${pub.title}. ${details.join(', ')}${tail}`;
}

export function formatAPA(pub: Publication): string {
  const auth = formatApaAuthors(pub.authors);
  const volIssue = pub.volume
    ? pub.issue
      ? `${pub.volume}(${pub.issue})`
      : pub.volume
    : '';
  const venueDetails = [pub.venue, volIssue, pub.pages].filter(Boolean).join(', ');
  const tail = pub.doi ? ` https://doi.org/${pub.doi}` : ` ${pub.url}`;
  return `${auth} (${pub.year}). ${pub.title}. ${venueDetails}.${tail}`;
}
