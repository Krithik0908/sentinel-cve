function extractFunctionFromAdvisory(vuln) {
  // Method 1: OSV.dev gives it directly in affected functions array
  const affected = vuln.affected || []
  for (const entry of affected) {
    const functions = entry.ecosystem_specific?.functions || []
    if (functions.length > 0) {
      return {
        functions,
        source: 'advisory'
      }
    }
  }

  // Method 2: Parse from summary text
  // e.g. "Code Injection via `_.template` imports key names"
  const summary = vuln.summary || ''
  const backtickMatch = summary.match(/`([^`]+)`/g)
  if (backtickMatch) {
    const functions = backtickMatch
      .map(m => m.replace(/`/g, '').replace('_.', '').trim())
      .filter(f => f.length > 0)
    if (functions.length > 0) {
      return {
        functions,
        source: 'summary'
      }
    }
  }

  // Method 3: Unresolved — never treat as unreachable
  return {
    functions: [],
    source: 'unresolved'
  }
}

function resolveVulnerableFunctions(vulns) {
  return vulns.map(vuln => {
    const resolved = extractFunctionFromAdvisory(vuln)

    return {
      id: vuln.id,
      summary: vuln.summary || 'No summary',
      severity: vuln.database_specific?.severity || 'UNKNOWN',
      vulnerable_functions: resolved.functions,
      function_source: resolved.source,
      // Key rule from paper: unresolved = Review, never Ignore
      action_hint: resolved.source === 'unresolved' ? 'REVIEW' : 'PENDING_REACHABILITY'
    }
  })
}

module.exports = { resolveVulnerableFunctions }

// Run directly for testing
if (require.main === module) {
  const { buildDependencyGraph } = require('./dependencyGraph')
  const { correlateCVEs } = require('./cveCorrelator')
  const path = require('path')

  const lockfilePath = path.resolve(
    __dirname,
    '../../../scripts/test-repo/package-lock.json'
  )

  correlateCVEs(lockfilePath).then(findings => {
    console.log('\n--- Function Resolver Output ---\n')

    findings.forEach(finding => {
      console.log(`Package: ${finding.package}@${finding.version}`)
      const resolved = resolveVulnerableFunctions(finding.vulnerabilities)

      resolved.forEach(r => {
        console.log(`\n  ${r.id}`)
        console.log(`  Summary: ${r.summary}`)
        console.log(`  Severity: ${r.severity}`)
        console.log(`  Vulnerable functions: ${
          r.vulnerable_functions.length > 0
            ? r.vulnerable_functions.join(', ')
            : 'UNRESOLVED'
        }`)
        console.log(`  Source: ${r.function_source}`)
        console.log(`  Action hint: ${r.action_hint}`)
      })
    })
  }).catch(console.error)
}