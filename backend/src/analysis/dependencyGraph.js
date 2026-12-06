const fs = require('fs');
const path = require('path');

function packageNameFromLocation(location) {
  const marker = '/node_modules/';
  const nodeModulesIndex = location.lastIndexOf(marker);
  const packageLocation = nodeModulesIndex === -1
    ? location.startsWith('node_modules/')
      ? location.slice('node_modules/'.length)
      : ''
    : location.slice(nodeModulesIndex + marker.length);

  if (!packageLocation) {
    return null;
  }

  const parts = packageLocation.split('/');
  return parts[0].startsWith('@') && parts.length > 1
    ? `${parts[0]}/${parts[1]}`
    : parts[0];
}

function extractFromPackages(packages) {
  const result = [];

  for (const [location, metadata] of Object.entries(packages)) {
    if (location === '' || !metadata || typeof metadata !== 'object') {
      continue;
    }

    const name = typeof metadata.name === 'string'
      ? metadata.name
      : packageNameFromLocation(location);

    if (name && typeof metadata.version === 'string') {
      result.push({ name, version: metadata.version });
    }
  }

  return result;
}

function extractFromDependencies(dependencies) {
  const result = [];

  function visit(entries) {
    for (const [name, metadata] of Object.entries(entries)) {
      if (!metadata || typeof metadata !== 'object') {
        continue;
      }

      if (typeof metadata.version === 'string') {
        result.push({ name, version: metadata.version });
      }

      if (metadata.dependencies && typeof metadata.dependencies === 'object') {
        visit(metadata.dependencies);
      }
    }
  }

  visit(dependencies);
  return result;
}

function buildDependencyGraph(lockfilePath = path.resolve(process.cwd(), 'package-lock.json')) {
  const lockfile = JSON.parse(fs.readFileSync(lockfilePath, 'utf8'));

  if (!lockfile || typeof lockfile !== 'object' || Array.isArray(lockfile)) {
    throw new TypeError('package-lock.json must contain a JSON object');
  }

  if (lockfile.packages && typeof lockfile.packages === 'object') {
    return extractFromPackages(lockfile.packages);
  }

  if (lockfile.dependencies && typeof lockfile.dependencies === 'object') {
    return extractFromDependencies(lockfile.dependencies);
  }

  throw new TypeError('package-lock.json does not contain a packages or dependencies object');
}

module.exports = { buildDependencyGraph };

if (require.main === module) {
  const lockfilePath = path.resolve(
    __dirname,
    '../../../scripts/test-repo/package-lock.json'
  );
  const result = buildDependencyGraph(lockfilePath);

  console.log(`Found ${result.length} packages:\n`);
  result.forEach((pkg) => console.log(`  ${pkg.name}@${pkg.version}`));
}
