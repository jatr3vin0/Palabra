import { EXAM_GAMES } from "~/quest/games/exam";
import { EXAMS, examForm } from "~/quest/examForm";
import { st, reset, assert } from "../independent-b/model.mjs";
for(const [b,ex] of Object.entries(EXAMS)){
  reset(7004+b.charCodeAt(1));
  const game=EXAM_GAMES.find(x=>x.id==="examen_"+b.toLowerCase());
  let passed,graded=0,restored=0;
  const ctx={say(){},setPrompt(){},finish(win){passed=win},answer(ok,x,y,w){if(w)graded++},resumeExam(a){restored=a.length}};
  let scene=game.make(ctx);
  const seed=st.S().examDrafts[b].seed;
  const first=examForm(b,1,seed,3,st.S().examDrafts[b].ids);
  scene.down(scene.solve());
  scene=game.make(ctx);
  assert.equal(restored,1);
  const draft=st.S().examDrafts[b];
  assert.equal(draft.version,3);
  assert.deepEqual(examForm(b,1,draft.seed,draft.version,draft.ids),first);
  st.S().examDrafts[b]={...draft,version:2};
  scene=game.make(ctx);
  assert.equal(st.S().examDrafts[b].version,2);
  assert.equal(scene.dbg().i,1);
  scene.down(scene.solve());
  assert.equal(st.S().examDrafts[b].version,2);
  assert.deepEqual(st.S().examDrafts[b].answers,[true,true]);
  assert.equal(scene.dbg().i,1);
  const ids=ex.items.map((_,i)=>i);
  // Complete a legacy draft. The saved marks and previous trophies must stand.
  st.S().examDrafts[b]={version:1,ids,answers:ids.map(()=>true)};
  st.S().coins=555;st.S().gear={belt:4};
  scene=game.make(ctx);
  assert.equal(restored,ids.length);
  scene.update(14);
  assert(passed);
  assert.equal(st.S().examResults[b].first,ids.length);
  assert(!st.S().examDrafts[b]);
  const prev=graded;
  st.S().exams=[b];
  scene=game.make(ctx);
  assert.equal(scene.dbg().attempt,2);
  for(let n=0;n<ids.length;n++){
    assert.equal(scene.dbg().i,n);
    scene.down(scene.solve());scene.update(12);
  }
  assert.equal(graded,prev);
  assert.equal(scene.dbg().total,ids.length);
  scene.update(14);
  assert.equal(st.S().examResults[b].last,ids.length);
  assert.equal(st.S().examResults[b].count,2);
  for(const [kind,floor] of Object.entries(ex.floors)){
    let left=floor-1;
    st.S().examDrafts[b]={version:2,seed,ids,answers:ex.items.map(it=>it.type!==kind||left-->0)};
    scene=game.make(ctx);scene.update(14);
    assert.equal(passed,false,kind);
  }
  assert.equal(st.S().examResults[b].first,ids.length);
  assert.deepEqual(st.S().exams,[b]);assert.equal(st.S().coins,555);assert.equal(st.S().gear.belt,4);
  console.log("PASS",b,"resume, retake, skill floors, historical progress");
}
