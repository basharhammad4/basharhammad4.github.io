// Lists every field in profile.json that still starts with "TODO".
import { readFileSync } from 'node:fs';

const profile = JSON.parse(readFileSync(new URL('../src/content/profile.json', import.meta.url), 'utf8'));
const found = [];

const walk = (value, path) => {
  if (typeof value === 'string') {
    if (value.trim().startsWith('TODO')) found.push([path, value.replace(/^TODO:?\s*/, '')]);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      const name = Array.isArray(value) ? `[${child?.id ?? child?.name ?? child?.label ?? key}]` : `${path ? '.' : ''}${key}`;
      walk(child, path + name);
    }
  }
};

walk(profile, '');
for (const [path, hint] of found) console.log(`- ${path}\n    ${hint}`);
console.log(`\n${found.length} field(s) to fill in.`);
