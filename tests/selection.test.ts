import {describe,it,expect} from 'vitest'
import {DAY,type Field} from '../src/model'
import {preview,selectedFields,timeLeft} from '../src/selection'
const fields:Field[]=['hello','world','again'].map((value,i)=>({
  form:'page',field:'subject'+i,kind:'text',value,updated:1000+i
}))
describe('draft review',()=>{
  it('limits preview data and retains expiry per field',()=>{
    expect(preview(fields,7)[1]).toEqual({kind:'text',value:'world',expires:1001+7*DAY})
  })
  it('returns only selected records in saved order',()=>{
    expect(selectedFields(fields,'v1',{revision:'v1',indexes:[2,0]})).toEqual([fields[0],fields[2]])
  })
  it('declines a selection from a stale preview',()=>{
    expect(()=>selectedFields(fields,'new',{revision:'old',indexes:[1]})).toThrow('changed')
  })
  it.each([[],[0,0],[1,-1],[0.2],[3],[NaN],[Infinity]].map(indexes=>({indexes})))('rejects invalid selection %#',({indexes})=>{
    expect(()=>selectedFields(fields,'v1',{revision:'v1',indexes})).toThrow('changed')
  })
  it.each([[0,'Expired'],[1,'Expires in <1m'],[60_001,'Expires in 1m'],[3600000,'Expires in 1h'],[7*DAY,'Expires in 7d']] as const)('shows remaining time at %i', (delta,label)=>{
    expect(timeLeft(123+delta,123)).toBe(label)
  })
})
