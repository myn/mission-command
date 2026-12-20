import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const gh = (...args) => execFileSync('gh', args, {
  encoding: 'utf8', timeout: 90000, maxBuffer: 128 * 1024 * 1024
}).trim()

const query = `query($owner:String!, $name:String!, $endCursor:String) {
  repository(owner:$owner,name:$name) {
    issues(states:OPEN, first:50, after:$endCursor) {
      totalCount pageInfo { hasNextPage endCursor }
      nodes {
        number title body
        parent { number repository { nameWithOwner } }
        subIssuesSummary { total completed }
        labels(first:50) { nodes { name } pageInfo { hasNextPage } }
        assignees(first:1) { totalCount }
        blockedBy(first:50) {
          nodes { number state repository { nameWithOwner } }
          pageInfo { hasNextPage }
        }
      }
    }
  }
}`

function section(body, heading) {
  const lines = body.replaceAll('**', '').split(/\r?\n/)
  const start = lines.findIndex(line => heading.test(line))
  if (start < 0) return ''
  const parts = [lines[start].replace(heading, '')]
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,6}\s/.test(line) || (!line.trim() && parts.join('').trim())) break
    parts.push(line)
  }
  return parts.join(' ').trim()
}

export function summarize(issues, repo) {
  const open = new Set(issues.map(i => i.number))
  const ref = i => i.repository.nameWithOwner === repo ? '#' + i.number : i.repository.nameWithOwner + '#' + i.number
  const rows = issues.map(i => {
    const labels = i.labels.nodes.map(l => l.name)
    const parent = i.parent ? ref(i.parent) : section(i.body, /^(?:#+\s*)?(?:parent\b|part of\b)\s*:?\s*/i).match(/(?:[\w.-]+\/[\w.-]+)?#\d+/)?.[0]
    const text = section(i.body, /^(?:#+\s*)?(?:blocked by|depends on)\b\s*:?\s*/i)
    const blockers = new Set(i.blockedBy.nodes.filter(b => b.state === 'OPEN').map(ref))
    const flags = []
    if (text && !/^[-* ]*none\b[^#]*$/i.test(text)) {
      const remaining = text.replace(/(?:([\w.-]+\/[\w.-]+))?#(\d+)/g, (all, project, n) => {
        if (project && project !== repo) flags.push('verify ' + all)
        else if (open.has(Number(n))) blockers.add('#' + n)
        else flags.push('verify closed #' + n)
        return ''
      })
      if (/[^\s,*;-]/.test(remaining)) flags.push('check wording: ' + text.slice(0,180))
    }
    if (i.labels.pageInfo.hasNextPage || i.blockedBy.pageInfo.hasNextPage) flags.push('incomplete links or labels')
    if (i.assignees.totalCount) flags.push('assigned')
    const {total,completed} = i.subIssuesSummary
    if (total) flags.push('parent ' + completed + '/' + total + ' done')
    else if (/^(spec|roadmap)\b/i.test(i.title)) flags.push('check scope')
    if (blockers.size) flags.unshift('wait for ' + [...blockers].join(', '))
    if (!labels.includes('ready-for-agent') || labels.some(l => /^(needs-info|needs-triage|ready-for-human|wontfix|blocked|in.progress|parked|on.hold)$/i.test(l))) flags.push('review status')
    return {number:i.number, title:i.title, parent, labels, total, completed, blockers:[...blockers], flags, unlocks:[]}
  })
  const index = new Map(rows.map(row => ['#' + row.number, row]))
  for (const row of rows) {
    if (row.blockers.length === 1) index.get(row.blockers[0])?.unlocks.push(row.number)
  }
  const visited = new Set()
  function visit(row, path) {
    if (!row) return
    if (path.has(row)) {
      const cycle = [...path].slice([...path].indexOf(row))
      const chain = [...cycle, row].map(r => '#' + r.number).join(' -> ')
      for (const member of cycle) member.flags.push('cycle ' + chain)
      return
    }
    if (visited.has(row)) return
    visited.add(row)
    path.add(row)
    for (const ref of row.blockers) visit(index.get(ref), path)
    path.delete(row)
  }
  for (const row of rows) visit(row, new Set())
  return rows
}

// A structural shortlist only. The agent checks roadmap order, ownership and shared resources.
export function shortlist(rows) {
  const groups = new Map()
  const byId = new Map(rows.map(row => ['#'+row.number,row]))
  for (const row of rows) {
    if (!groups.has(row.parent)) groups.set(row.parent,[])
    groups.get(row.parent).push(row)
  }
  const result = []
  for (const [parent,children] of groups) {
    const spec = byId.get(parent)
    // Parent summaries are informational. A held ancestor still needs a plan check.
    const seen = new Set()
    let ancestor = spec
    while (ancestor && !seen.has(ancestor) && ancestor.flags.every(f => f.startsWith('parent '))) {
      seen.add(ancestor)
      ancestor = byId.get(ancestor.parent)
    }
    if (ancestor) continue
    const ready = children.filter(c => !c.flags.length)
    if (!ready.length) continue
    const whole = spec && /^spec\b/i.test(spec.title) && spec.total === children.length &&
      !spec.completed && spec.total > 0 &&
      children.every(c => c.flags.every(f => f.startsWith('wait for ')) &&
        c.blockers.every(id => byId.get(id)?.parent === parent))
    const tickets = ready.map(c => c.number)
    if (whole) {
      result.push({skill:'implement-spec',target:spec.number,tickets})
    } else {
      for (const target of tickets) result.push({skill:'implement',target,tickets:[target]})
    }
  }
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2)
    const verify = args[0] === '--verify'
    if (verify) args.shift()
    if (args.length > 1) throw Error('Usage: backlog.mjs [--verify] [OWNER/REPO]')
    const repo = args[0] || gh('repo','view','--json','nameWithOwner','--jq','.nameWithOwner')
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error('Expected OWNER/REPO')
    const [owner,name] = repo.split('/')
    const pages = JSON.parse(gh('api','graphql','--paginate','--slurp','-f','query='+query,'-f','owner='+owner,'-f','name='+name))
    const batches = pages.map(p => p.data.repository.issues)
    const issues = batches.flatMap(b => b.nodes)
    if (batches.at(-1).pageInfo.hasNextPage || batches.some(b => b.totalCount !== issues.length) ||
        new Set(issues.map(i=>i.number)).size !== issues.length) throw Error('Backlog changed during pagination. Refresh.')
    if (verify) {
      const rest = JSON.parse(gh('api','--paginate','--slurp',
        'repos/'+repo+'/issues?state=open&per_page=100')).flat().filter(i => !i.pull_request)
      const index = new Map(rest.map(i => [i.number,i]))
      assert.deepEqual(new Set(issues.map(i => i.number)), new Set(index.keys()))
      for (const issue of issues) {
        const other = index.get(issue.number)
        const id = '#' + issue.number
        assert.equal(issue.blockedBy.pageInfo.hasNextPage, false, id+' truncated blockers')
        assert.equal(issue.blockedBy.nodes.filter(b => b.state === 'OPEN').length,
          other.issue_dependencies_summary?.blocked_by, id+' open blocker count')
        for (const key of ['completed','total']) {
          assert.equal(issue.subIssuesSummary[key],other.sub_issues_summary?.[key],id+' children '+key)
        }
      }
      console.log('REST agrees on open issue IDs, open blocker counts and child totals/completions.')
    }
    console.log(repo, new Date().toISOString(), issues.length, 'open | candidates require plan and ownership checks')
    const rows = summarize(issues, repo)
    for (const option of shortlist(rows)) {
      console.log('Check',option.skill,'#'+option.target,'| ready by edges #'+option.tickets.join(', #'))
    }
    for (const row of rows) {
      const {number,title,parent,labels,flags} = row
      console.log('#'+number, parent ? 'in '+parent : '', labels.join(','), '|', flags.join('; ') || 'candidate', '|', JSON.stringify(title), row.unlocks.length ? '| sole open edge for #' + row.unlocks.join(', #') : '')
    }
  } catch (e) {
    console.error('Backlog unavailable:', e.message)
    process.exitCode = 1
  }
}
