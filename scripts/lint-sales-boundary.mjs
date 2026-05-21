import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const projectRoot = process.cwd();
const sourceRoots = ['app', 'src'];
const allowedLegacyRoot = resolve(projectRoot, 'src/features/pos');
const allowedLegacyEntry = resolve(projectRoot, 'src/features/pos/index.ts');
const targetImport = "@/features/pos";
const posFeatureRoot = resolve(projectRoot, 'src/features/pos');
const ventasEndpointPattern = /['"`]\/ventas(?:\/[\w-]+)?['"`]/;
const ventasApiUsagePattern = /\bventasApi\b/;
const ventasApiImportPattern = /from\s+['"`][^'"`]*lib\/api\/ventas-api['"`]/;

function walk(directory) {
  const entries = readdirSync(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
      continue;
    }

    if ([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"].includes(extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

function shouldSkip(filePath) {
  const normalized = resolve(filePath);
  if (normalized === allowedLegacyEntry) return true;
  return normalized.startsWith(allowedLegacyRoot + '\\');
}

function isPosFeatureFile(filePath) {
  return resolve(filePath).startsWith(posFeatureRoot + '\\');
}

const violations = [];

for (const root of sourceRoots) {
  const rootPath = resolve(projectRoot, root);
  for (const filePath of walk(rootPath)) {
    if (shouldSkip(filePath)) {
      continue;
    }

    const content = readFileSync(filePath, 'utf-8');
    if (content.includes(targetImport)) {
      violations.push(filePath.replace(projectRoot + '\\', ''));
    }

    if (isPosFeatureFile(filePath) && ventasApiUsagePattern.test(content)) {
      violations.push(`${filePath.replace(projectRoot + '\\', '')} uses ventasApi directly`);
    }

    if (isPosFeatureFile(filePath) && ventasEndpointPattern.test(content)) {
      violations.push(`${filePath.replace(projectRoot + '\\', '')} uses /ventas endpoint directly`);
    }

    if (isPosFeatureFile(filePath) && ventasApiImportPattern.test(content)) {
      violations.push(`${filePath.replace(projectRoot + '\\', '')} imports lib/api/ventas-api directly`);
    }
  }
}

const posPagePath = resolve(projectRoot, 'app/(app)/pos/page.tsx');
const posPageContent = readFileSync(posPagePath, 'utf-8');
if (!posPageContent.includes('from "@/features/sales/ui/pos"')) {
  violations.push('app/(app)/pos/page.tsx must import from @/features/sales/ui/pos');
}

if (violations.length > 0) {
  console.error('Boundary checkpoint FAILED: POS root import detected outside Sales boundary.');
  for (const violation of violations) {
    console.error(` - ${violation}`);
  }
  process.exit(1);
}

console.log('Boundary checkpoint OK: POS no aparece como feature raíz fuera de sales.');
