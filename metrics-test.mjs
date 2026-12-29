import assert from 'node:assert/strict'
import {csvMetrics,metrics,totals} from './metrics.js'
const csv=csvMetrics(['Moving Time','Elevation Gain','Elapsed Time'],['3600','320.7','3660'])
const date=new Date(2026,1,5)
const records=[['2026-02-05T00:00:00Z',10],['2026-02-05T00:01:00Z',22],['2026-02-05T00:01:30Z',18],['2026-02-05T00:02:00Z',25]]
const fit={total_timer_time:3100,total_ascent:468}
const list=[metrics(csv,fit,[records]),metrics({},fit,[]),metrics({},null,[records]),metrics({},null,[])].map(a=>({...a,date,len:15000}))
let summary=totals(list)
assert.equal(summary.seconds,6820)
assert.equal(summary.clock,'01:53:40')
assert.equal(summary.climb,808)
assert.equal(summary.days,1)
assert.equal(summary.timeCount,3)
assert.equal(summary.climbCount,3)
assert.equal(totals([list[3]]).climb,null)
console.log(summary)
