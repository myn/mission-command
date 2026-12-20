import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarize, shortlist } from './backlog.mjs'

const repo = 'team/demo'
const link = (number, state = 'OPEN', nameWithOwner = repo) => ({number,state,repository:{nameWithOwner}})
const list = (...nodes) => ({nodes,pageInfo:{hasNextPage:false}})
const issue = (number, body = '', ...edges) => ({
  number, title:'Task', body, labels:list({name:'ready-for-agent'}),
  assignees:{totalCount:0}, subIssuesSummary:{total:0,completed:0}, blockedBy:list(...edges)
})
const graph = (...items) => summarize(items,repo)

test('only a sole open blocker gets credit for freeing the ticket', () => {
  const [a,b,c] = graph(issue(1),issue(2,'',link(1),link(8,'CLOSED')),issue(3,'## Blocked by\n\n- #1\n- #2',link(1)))
  assert.deepEqual(a.unlocks,[2])
  assert.deepEqual(b.blockers,['#1'])
  assert.deepEqual(c.blockers,['#1','#2'])
})
test('a parent, incidental mention and closed edge do not block', () => {
  const [a] = graph(issue(1,'## Parent\nSpec #3\n\n## What to build\nSee #2\n## Blocked by\nNone (can start immediately)',link(2,'CLOSED')))
  assert.equal(a.parent,'#3')
  assert.deepEqual(a.flags,[])
})
test('unverified, external and ambiguous dependencies require inspection', () => {
  for (const body of ['**Blocked by:** #12','Depends on other/app#1','Blocked by: review','Blocked by: None until #7']) {
    assert.ok(graph(issue(1,body))[0].flags.length)
  }
  assert.deepEqual(graph(issue(1,'',link(1,'OPEN','other/app')))[0].blockers,['other/app#1'])
})
test('cyclic tickets stay held while an independent ticket remains available', () => {
  const [a,b,c] = graph(issue(1,'Blocked by: #2'),issue(2,'',link(1)),issue(3))
  for (const row of [a,b]) assert.ok(row.flags.some(f=>f.includes('#1 -> #2 -> #1')))
  assert.deepEqual(c.flags,[])
})
test('missing status, human holds, ownership, truncated edges and parents require review', () => {
  for (const override of [{labels:list()},{labels:list({name:'ready-for-agent'},{name:'ready-for-human'})},
    {assignees:{totalCount:1}},{blockedBy:{nodes:[],pageInfo:{hasNextPage:true}}},
    {subIssuesSummary:{total:2,completed:2}}]) {
    assert.ok(graph({...issue(1),...override})[0].flags.length)
  }
})
test('empty backlog has no candidates', () => assert.deepEqual(graph(),[]))

const spec = {...issue(10),title:'Spec: export',subIssuesSummary:{total:3,completed:0}}
const child = (id,...edges) => ({...issue(id,'',...edges),parent:link(10)})
test('one spec command covers both ready siblings and waits on their dependent', () => {
  assert.deepEqual(shortlist(graph(spec,child(11),child(12),child(13,link(11),link(12)))),[
    {skill:'implement-spec',target:10,tickets:[11,12]}
  ])
})
test('human, assigned, external and cyclic dependencies prevent whole-spec dispatch', () => {
  for (const held of [{...child(12),labels:list({name:'ready-for-human'})},
    {...child(12),assignees:{totalCount:1}},child(12,link(99)),child(12,link(13))]) {
    assert.deepEqual(shortlist(graph(spec,child(11),held,child(13,link(12)))),[
      {skill:'implement',target:11,tickets:[11]}
    ])
  }
})
test('partly completed specs recommend the remaining ready slice', () => {
  assert.deepEqual(shortlist(graph({...spec,subIssuesSummary:{total:3,completed:1}},child(12),child(13,link(12)))),[
    {skill:'implement',target:12,tickets:[12]}
  ])
})

test('a hold on an ancestor keeps nested work out of the shortlist', () => {
  const roadmap = {...issue(1),labels:list({name:'ready-for-human'}),subIssuesSummary:{total:1,completed:0}}
  assert.deepEqual(shortlist(graph(roadmap,{...spec,parent:link(1)},child(11),child(12),child(13))),[])
})
