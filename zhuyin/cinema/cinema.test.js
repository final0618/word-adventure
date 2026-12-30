'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')

function cinema(store){
 const elements={}
 const document={
  getElementById(id){return elements[id]||(elements[id]={close(){this.open=false}})},
  addEventListener(){}
 }
 const state={films:[],newPrice:37,coins:250,passes:{existing:12}}
 const context=vm.createContext({
  document,window:{addEventListener(){}},parent:{},URL,
  setInterval(){},clearInterval(){},
  mockHost:{store},state,drawCalls:[]
 })
 vm.runInContext(fs.readFileSync(path.join(__dirname,'cinema.js'),'utf8'),context)
 vm.runInContext("host=mockHost;d=state;draw=message=>drawCalls.push(message);highlight=()=>{}",context)
 return {context,state,elements}
}

test('adding a parent-selected film saves the default price without spending coins',()=>{
 let saved
 const {context,state,elements}=cinema(next=>{saved=next;return true})
 assert.equal(context.addParentFilm('https://youtu.be/ABCDEFGHIJK',' 故事 '),'')
 assert.equal(saved.films[0].youtubeId,'ABCDEFGHIJK')
 assert.equal(saved.films[0].title,'故事')
 assert.equal(saved.films[0].price,37)
 assert.equal(saved.coins,250)
 assert.equal(saved.passes.existing,12)
 assert.equal(state.films.length,0)
 assert.equal(elements.movie.value,'youtube-ABCDEFGHIJK')
 assert.equal(context.drawCalls.length,1)
})

test('invalid and duplicate videos do not change the playlist',()=>{
 let calls=0
 const {context,state}=cinema(()=>{calls++;return true})
 state.films.push({id:'youtube-ABCDEFGHIJK',youtubeId:'ABCDEFGHIJK',title:'舊片',price:50})
 assert.match(context.addParentFilm('https://example.com/ABCDEFGHIJK',''),/有效/)
 assert.match(context.addParentFilm('https://www.youtube.com/watch?v=ABCDEFGHIJK',''),/已在/)
 assert.equal(calls,0)
 assert.equal(state.films.length,1)
})

test('failed storage leaves the film, balance and playback passes unchanged',()=>{
 for(const store of [()=>false,()=>{throw Error('storage error')}]){
  const {context,state}=cinema(store)
  assert.match(context.addParentFilm('ABCDEFGHIJK',''),/無法儲存/)
  assert.equal(state.films.length,0)
  assert.equal(state.coins,250)
  assert.equal(state.passes.existing,12)
  assert.equal(context.drawCalls.length,0)
 }
})
