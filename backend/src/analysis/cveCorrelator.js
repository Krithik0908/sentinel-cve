const { buildDependencyGraph } = require('./dependencyGraph')
const path = require('path')

async function fetchCVEsForPackage(name, version) {
  const response = await fetch('https://api.osv.dev/v1/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      package: { name, ecosystem: 'npm' },
      version
    })
  })

  if (!response.ok) {
    console.error(`OSV.dev request failed for ${name}@${version}: ${response.status}`)
    return []
  }

  const data = await response.json()
  return data.vulns || []
}

async function correlateCVEs(lockfilePath) {
  const packages = buildDependencyGraph(lockfilePath)
  const results = []

  console.log(`Checking ${packages.length} packages against OSV.dev...\n`)

  for (const pkg of packages) {
    const vulns = await fetchCVEsForPackage(pkg.name, pkg.version)

    if (vulns.length > 0) {
      const finding = {
        package: pkg.name,
        version: pkg.version,
        vulnerabilities: vulns.map(v => ({
          id: v.id,
          summary: v.summary || 'No summary available',
          severity: v.database_specific?.severity || 'UNKNOWN',
          affected_functions: v.affected?.[0]?.ecosystem_specific?.functions || []
        }))
      }

      results.push(finding)

      console.log(`⚠️  ${pkg.name}@${pkg.version}`)
      finding.vulnerabilities.forEach(vuln => {
        console.log(`   → ${vuln.id}`)
        console.log(`     Summary: ${vuln.summary}`)
        console.log(`     Severity: ${vuln.severity}`)
        if (vuln.affected_functions.length > 0) {
          console.log(`     Vulnerable functions: ${vuln.affected_functions.join(', ')}`)
        }
      })
      console.log()
    }
  }

  console.log(`\nResult: ${results.length} packages with known CVEs out of ${packages.length} total`)
  return results
}

module.exports = { correlateCVEs }

// Run directly
if (require.main === module) {
  const lockfilePath = path.resolve(
    __dirname,
    '../../../scripts/test-repo/package-lock.json'
  )

  correlateCVEs(lockfilePath).catch(console.error)
}