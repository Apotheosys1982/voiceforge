// Explicit local fixture installation for the approved Clear search exercise.
// Never changes the active pointer or invokes a model.
import {home,read} from '../src/projects.ts'
import {own,Releases} from '../src/releases.ts'
if(process.argv[2]!=='--stage-clear-search'||!process.env.VF_HOME)throw Error('Use an explicit VF_HOME and --stage-clear-search with the service stopped')
process.umask(0o077)
own(home)
const r=new Releases(home)
const example=JSON.parse(read('examples/clear-search.json'))
if(r.head.live!==example.live||r.head.live!==r.head.draft||r.head.undo)throw Error('Expected clean matching baseline')
const {to}=r.stage(example.live,example.edits)
if(to!==example.draft){r.discard(to);throw Error('Example mismatch')}
console.log('Staged',to)
