import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DOCUMENTED_FOLDERS = ['src', 'tests', 'e2e', 'scripts', 'eslint-rules'];
const LISTED_BY_PARENT = ['tests'];
const GENERATED = [/\.generated\.ts$/, /^src\/ui\/landing\/paper\.json$/];
const README = 'README.md';
const LISTED_FILE = /^\|\s*`([^`]+)`\s*\|/gm;

function slashed(path: string): string {
  return path.split(sep).join('/');
}

function folders(dir: string): string[] {
  const subfolders = readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory());
  return [dir, ...subfolders.flatMap((name) => folders(join(dir, name)))];
}

function filesIn(dir: string): string[] {
  return readdirSync(dir).filter((name) => name !== README && statSync(join(dir, name)).isFile());
}

function filesUnder(dir: string): string[] {
  return folders(dir).flatMap((folder) => filesIn(folder).map((name) => slashed(relative(dir, join(folder, name)))));
}

function listedFiles(readme: string): string[] {
  return [...readFileSync(readme, 'utf8').matchAll(LISTED_FILE)].map((match) => match[1]);
}

export function readmeProblems(repo: string): string[] {
  const isGenerated = (path: string) => GENERATED.some((pattern) => pattern.test(slashed(relative(repo, path))));
  const problems: string[] = [];
  for (const top of DOCUMENTED_FOLDERS.map((name) => join(repo, name)).filter(existsSync)) {
    const listsSubfolders = LISTED_BY_PARENT.includes(slashed(relative(repo, top)));
    for (const folder of listsSubfolders ? [top] : folders(top)) {
      const name = slashed(relative(repo, folder));
      const readme = join(folder, README);
      if (!existsSync(readme)) {
        problems.push(`${name} has no ${README}`);
        continue;
      }
      const files = (listsSubfolders ? filesUnder(folder) : filesIn(folder)).filter((file) => !isGenerated(join(folder, file)));
      const listed = listedFiles(readme);
      for (const file of files.filter((f) => !listed.includes(f))) problems.push(`${name}/${README} does not list ${file}`);
      for (const file of listed.filter((f) => !existsSync(join(folder, f)))) problems.push(`${name}/${README} lists ${file}, which does not exist`);
    }
  }
  return problems;
}
