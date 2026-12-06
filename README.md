# Sentinel-CVE

An open, explainable DevSecOps tool that determines whether
vulnerable functions in your dependencies are actually reachable
through your application's own code — not just present in your
dependency tree.

## The Problem

Tools like Dependabot and Snyk raise an alert the moment a
vulnerable package appears anywhere in your dependencies — whether
or not your code ever calls the dangerous function. This floods
developers with false-positive alerts and causes real threats to
get ignored.

## What Sentinel-CVE Does Differently

Instead of asking *"is this vulnerable package installed?"*,
Sentinel-CVE asks *"does my application's own code actually call
the vulnerable function?"*

It builds a call graph from your application's entry points,
traces every function call path into your dependencies, and checks
whether a path exists to the specific function named in a CVE
advisory. Every verdict is shown with its evidence — the exact call
path, or the proof of its absence.

Each finding is mapped to one of three explicit actions:
- 🔴 **Fix** — a call path to the vulnerable function was found
- 🟡 **Review** — analysis is uncertain; a developer should check
- ⚪ **Ignore** — no path found and analysis is complete

## How It Works

```
PR opened on GitHub
  → Dependency graph built from package-lock.json
  → CVEs fetched live from OSV.dev + GitHub Advisory Database
  → Source files parsed into ASTs via @babel/parser
  → Call graph constructed from application entry points
  → Reachability engine checks for path to vulnerable function
  → Adversarial pass challenges every "not reachable" verdict
  → Fix / Review / Ignore verdict with full call path evidence
  → PR comment posted + dashboard updated in real time
```

## Tech Stack

- **Backend** — Node.js, Express
- **Analysis Engine** — @babel/parser (AST), BFS graph traversal
- **Vulnerability Data** — OSV.dev API, GitHub Advisory Database
- **Database** — MongoDB
- **GitHub Integration** — GitHub App, Octokit
- **Frontend** — Next.js, TypeScript, Tailwind CSS
- **Visualization** — D3.js, Recharts
- **Streaming** — Server-Sent Events (SSE)

## Domain

DevSecOps — Software Supply Chain Security

## Project Structure

```
sentinel-cve/
├── backend/
│   ├── src/
│   │   ├── analysis/                   ← Core analysis engine
│   │   │   ├── dependencyGraph.js      ← Stage 1: Build dependency tree from lockfile
│   │   │   ├── cveCorrelator.js        ← Stage 2: Match packages against OSV.dev advisories
│   │   │   ├── functionResolver.js     ← Stage 3: Identify vulnerable function per advisory
│   │   │   ├── astParser.js            ← Stage 4: Parse source files into ASTs
│   │   │   ├── callGraph.js            ← Stage 4: Build call graph from entry points
│   │   │   ├── reachability.js         ← Stage 5: BFS to find path to vulnerable function
│   │   │   ├── adversarial.js          ← Stage 6: Challenge every "not reachable" verdict
│   │   │   └── governance.js           ← Stage 7: Map outcome to Fix / Review / Ignore
│   │   ├── api/
│   │   │   ├── scan.js                 ← Trigger a scan manually
│   │   │   ├── findings.js             ← Get findings for a pull request
│   │   │   ├── dashboard.js            ← Repository health and security score
│   │   │   └── score.js                ← Security score history across PRs
│   │   ├── github/
│   │   │   ├── webhookHandler.js       ← Receives pull request events from GitHub
│   │   │   ├── prComment.js            ← Posts Fix/Review/Ignore verdicts to the PR
│   │   │   └── repoCheckout.js         ← Clones repository at the PR head commit
│   │   ├── db/
│   │   │   ├── models/
│   │   │   │   ├── Scan.js             ← Scan record per pull request
│   │   │   │   ├── Finding.js          ← Per-CVE verdict with call path evidence
│   │   │   │   └── AuditRecord.js      ← Full audit trail per decision
│   │   │   └── connection.js           ← MongoDB connection
│   │   └── streaming/
│   │       └── scanEvents.js           ← Server-Sent Events for live pipeline view
│   ├── server.js                       ← Express entry point
│   └── package.json
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx                    ← Landing page / Connect GitHub
│   │   ├── dashboard/page.tsx          ← Repository health cards
│   │   ├── scan/[id]/page.tsx          ← Live scan pipeline view
│   │   ├── findings/[id]/page.tsx      ← Fix / Review / Ignore breakdown
│   │   └── history/[repo]/page.tsx     ← PR timeline and security score chart
│   ├── components/
│   │   ├── RepoCard.tsx                ← Repository health summary card
│   │   ├── LivePipeline.tsx            ← SSE-driven real-time stage view
│   │   ├── FindingCard.tsx             ← Single CVE verdict display
│   │   ├── CallPathTree.tsx            ← D3.js call path visualization
│   │   └── ScoreChart.tsx              ← Recharts security score over time
│   └── package.json
│
├── scripts/
│   ├── test-repo/                      ← Local Node.js project used for testing
│   └── run-test.js                     ← Manual engine test runner
│
└── README.md
```
