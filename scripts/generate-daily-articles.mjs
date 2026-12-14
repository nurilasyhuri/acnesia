/**
 * Answer-First SEO & GEO Article Workflow (Core-Update Safe)
 * Replaces the legacy city-swapped doorway generator for Sentra AC.
 *
 * Usage:
 *   node scripts/generate-daily-articles.mjs --audit
 *   node scripts/generate-daily-articles.mjs --new <slug> --title "<Title>" [--category "<category>"]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const artikelDir = path.join(projectRoot, 'src', 'content', 'artikel');

function getIndonesianDate(date = new Date()) {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { fm: {}, body: raw };
  const fm = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    fm[key] = val;
  }
  return { fm, body: match[2] };
}

function auditArticles() {
  const files = fs.readdirSync(artikelDir).filter((f) => f.endsWith('.md')).sort();
  let warnings = 0;

  console.log(`Auditing ${files.length} pillar articles in src/content/artikel/...\n`);
  for (const file of files) {
    const raw = fs.readFileSync(path.join(artikelDir, file), 'utf8');
    const { fm, body } = parseFrontmatter(raw);
    const words = body.trim().split(/\s+/).filter(Boolean).length;
    const issues = [];

    if (words < 350) issues.push(`thin content (${words} words < 350)`);
    const img = fm.heroImage || fm.image || '';
    if (img.includes('unsplash.com')) {
      issues.push('external Unsplash image (prefer local WebP in /images/)');
    }
    if (!fm.description || fm.description.length < 100 || fm.description.length > 165) {
      issues.push(`description length ${fm.description?.length || 0} (target 120-155)`);
    }
    if (!/^##\s+Jawaban Singkat/im.test(body)) {
      issues.push('missing Answer-First block (## Jawaban Singkat)');
    }
    if (!/\n\|[^\n]+\|\n\|\s*:?---/.test(body)) {
      issues.push('missing comparison/specification Markdown table');
    }
    if (issues.length > 0) {
      warnings += issues.length;
      console.log(`WARN ${file}:`);
      for (const issue of issues) console.log(`  - ${issue}`);
    }
  }

  console.log(`\nAudit complete: ${files.length} articles checked, ${warnings} warning(s).`);
}

function scaffoldArticle(slug, title, category) {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    console.error('Error: slug must be lowercase alphanumeric with hyphens only.');
    process.exit(1);
  }
  const targetPath = path.join(artikelDir, `${slug}.md`);
  if (fs.existsSync(targetPath)) {
    console.error(`Error: ${targetPath} already exists.`);
    process.exit(1);
  }

  const today = getIndonesianDate();
  const template = `---
title: '${title.replace(/'/g, "''")}'
description: 'Ringkasan teknis 120-155 karakter yang langsung menjawab pertanyaan utama procurement/teknisi dan diakhiri titik.'
publishDate: '${today}'
author: 'Tim Teknisi & Engineer Sentra AC'
category: '${category}'
tags: ['sentra ac', 'hvac komersial']
image: '/images/services/service-ac-kantor.webp'
featured: false
---

## Jawaban Singkat

> Tulis 2-3 kalimat jawaban langsung (*answer-first*) untuk pertanyaan utama artikel ini dengan angka PK/BTU, spesifikasi, atau kriteria teknis nyata.

## 1. Perbandingan Spesifikasi & Estimasi

| Parameter | Skala Kantor Kecil | Skala Gedung / Pabrik | Catatan Teknis |
| --- | --- | --- | --- |
| Kapasitas | ... | ... | Disesuaikan beban panas ruangan |

## 2. Pertanyaan yang Sering Diajukan (FAQ)

### Pertanyaan spesifik klien B2B 1?
Jawaban singkat dan jelas.

---

Butuh penawaran resmi atau survei lokasi HVAC? [Konsultasi via WhatsApp (0851-8300-2070)](https://wa.me/6285183002070?text=Halo%20Sentra%20AC%2C%20saya%20ingin%20konsultasi%20terkait%20${encodeURIComponent(title)}).
`;

  fs.writeFileSync(targetPath, template, 'utf8');
  console.log(`Created answer-first article scaffold: ${targetPath}`);
}

const args = process.argv.slice(2);
if (args.includes('--audit') || args.length === 0) {
  auditArticles();
} else if (args.includes('--new')) {
  const slug = args[args.indexOf('--new') + 1];
  const titleIdx = args.indexOf('--title');
  const catIdx = args.indexOf('--category');
  const title = titleIdx !== -1 ? args[titleIdx + 1] : slug;
  const category = catIdx !== -1 ? args[catIdx + 1] : 'Panduan HVAC';
  scaffoldArticle(slug, title, category);
} else {
  console.log('Usage:');
  console.log('  node scripts/generate-daily-articles.mjs --audit');
  console.log('  node scripts/generate-daily-articles.mjs --new <slug> --title "<Title>" [--category "<category>"]');
}
