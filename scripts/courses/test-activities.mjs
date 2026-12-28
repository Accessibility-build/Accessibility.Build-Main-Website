import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"
import { JSDOM } from "jsdom"
import { courseManifest, validateCourse } from "./course-content.mjs"
import { pageLink, upgradeCourse } from "./upgrade-course.mjs"

const temp = fs.mkdtempSync(path.join(os.tmpdir(),"course-activities-"))
try {
  const output = path.join(temp,"checks.mjs")
  await build({entryPoints:["lib/courses/activity-checks.ts"],outfile:output,bundle:true,platform:"node",format:"esm"})
  const helpers = await import(pathToFileURL(output).href)
  const parse = (html) => new JSDOM(html).window.document
  const activity = {id:"synthetic-label",version:"1",kind:"lab",title:"Synthetic label test",brief:"Test fixture",outcomes:["Associate a label"],objectiveRefs:["I.A"],minutes:5,steps:[{id:"identify",prompt:"Identify the control",options:[{id:"yes",text:"Associate label",feedback:"Association identifies the field"},{id:"no",text:"Remove label",feedback:"That loses information"}],answer:"yes"}],starterCode:'<p>Contact</p><input id="contact">',solutionCode:'<label for="contact">Contact</label><input id="contact">',checks:[{id:"label",label:"Associated label",selector:'label[for="contact"]',textIncludes:"Contact"}],manualChecks:["Inspect the accessible name"],reflection:{prompt:"Explain",criteria:["Named evidence"],example:"Explanation"},sources:[{title:"Source",url:"https://example.com/"}],transfer:{prompt:"New example",options:[{text:"Keep association",feedback:"Yes"},{text:"Remove it",feedback:"No"}],answer:0}}
  assert.equal(helpers.checkActivityCode(activity,activity.starterCode,parse)[0].passed,false)
  const passed=helpers.checkActivityCode(activity,activity.solutionCode,parse)
  assert.equal(passed[0].passed,true)
  const empty=helpers.initialActivityState(activity)
  assert(helpers.activityCompletionIssues(activity,empty,[]).length>=6,"Unfinished work must not count as completed")
  const complete={...empty,answers:{identify:"yes"},checked:["identify","code","transfer"],code:activity.solutionCode,manual:["0"],criteria:["0"],reflection:"I inspected the field and recorded its associated accessible name.",transfer:"0",confidence:"high"}
  assert.deepEqual(helpers.activityCompletionIssues(activity,complete,passed),[])
  // Skills courses: improving a finished activity keeps it finished; a wrong decision does not.
  const done = "2026-12-28T10:00:00.000Z"
  assert.equal(helpers.completionAfterEdit(activity,{...complete,reflection:"Shorter now"},done),done,"editing the written answer keeps completion")
  assert.equal(helpers.completionAfterEdit(activity,{...complete,criteria:[]},done),done)
  assert.equal(helpers.completionAfterEdit(activity,{...complete,answers:{identify:"no"}},done),undefined,"a wrong decision reopens it")
  assert.equal(helpers.completionAfterEdit(activity,{...complete,version:"0"},done),undefined)
  assert.equal(helpers.completionAfterEdit(activity,complete,undefined),undefined,"an edit never finishes an activity")
  // A held-down key is not an explanation.
  assert.equal(helpers.isWrittenAnswer("x".repeat(60)),false)
  assert.equal(helpers.isWrittenAnswer("word ".repeat(20)),false)
  assert.equal(helpers.isWrittenAnswer("The label sits above the field and stays visible once someone types."),true)
  // Chinese, Japanese and Thai have no spaces between words.
  assert.equal(helpers.isWrittenAnswer("标签始终显示在输入框上方，这样用户在输入时也不会忘记这个字段的用途。"),true)
  assert.equal(helpers.isWrittenAnswer("ラベルは入力欄の上に置き、入力中も消えないようにして、何を書く欄か分かるようにした。"),true)
  assert.equal(helpers.isWrittenAnswer("ป้ายกำกับอยู่เหนือช่องกรอกข้อมูลและยังมองเห็นได้เมื่อผู้ใช้เริ่มพิมพ์"),true)
  assert.equal(helpers.isWrittenAnswer("Метка стоит над полем и остаётся видимой, когда человек начинает печатать."),true)
  assert.equal(helpers.isWrittenAnswer("好".repeat(60)),false,"one character held down is still not an explanation")
  assert.equal(helpers.isWrittenAnswer("标签在上方"),false,"too short")
  // Written fields replace the single answer.
  const withFields={...activity,reflection:{...activity.reflection,fields:[{id:"title",label:"Page title",example:"Book an appointment"},{id:"order",label:"Focus order",example:"Name, date, email"}]}}
  const partly={...complete,reflection:"",fields:{title:"Book an appointment, step 2"}}
  assert(helpers.activityCompletionIssues(withFields,partly,passed).some(issue=>issue.includes("Focus order")&&!issue.includes("Page title")),"names the field that is empty")
  assert.deepEqual(helpers.activityCompletionIssues(withFields,{...partly,fields:{...partly.fields,order:"Name, then date, then email"}},passed),[])
  assert(helpers.activityPortfolio(withFields,partly).includes("Book an appointment, step 2"),"the practice record holds each field")
  const { confidence: _confidence, ...unrated } = complete
  assert(helpers.activityCompletionIssues(activity,unrated,passed).length>0,"Exam-prep courses still require a confidence rating")
  assert.deepEqual(helpers.activityCompletionIssues(activity,unrated,passed,false),[],"Skills courses complete without a confidence rating")
  assert(!helpers.activityPortfolio(activity,unrated).includes("Confidence:"),"An unasked rating is left out of the record")
  assert(helpers.activityCompletionIssues(activity,{...complete,answers:{identify:"no"}},passed).length>0)
  assert(helpers.activityCompletionIssues(activity,{...complete,manual:[]},passed).length>0)
  assert(helpers.activityCompletionIssues(activity,{...complete,checked:complete.checked.filter(x=>x!=="code")},passed).length>0)
  assert(helpers.activityCompletionIssues(activity,{...complete,version:"old"},passed).length>0)
  // A new edition restarts the decisions but never throws away what the learner wrote.
  const revised=helpers.initialActivityState(activity,{...complete,version:"old",fields:{title:"Mine"},completedAt:done})
  assert.equal(revised.completedAt,undefined); assert.equal(revised.version,activity.version)
  assert.deepEqual([revised.answers,revised.checked,revised.criteria,revised.manual],[{},[],[],[]])
  assert.equal(revised.reflection,complete.reflection); assert.equal(revised.code,complete.code); assert.deepEqual(revised.fields,{title:"Mine"})
  assert(helpers.activityPortfolio(withFields,{...partly,reflection:"What I wrote before"}).includes("What I wrote before"),"the practice record keeps an answer from an earlier edition")
  assert(helpers.activityPortfolio(activity,complete).includes("learner attestation"))
  assert(helpers.activityPortfolio(activity,complete).includes("Keep association"))
  assert(helpers.activityPortfolio(activity,empty).includes("Not answered"))
  const preview=helpers.activityPreview('<style>.test{color:red}</style><script>alert(1)</script><input autofocus onfocus="alert(1)"><a href="https://example.com">Link</a><iframe srcdoc="x"></iframe>',parse)
  const rendered=parse(preview)
  assert.equal(rendered.querySelectorAll("script,iframe,[autofocus],[onfocus],a[href]").length,0)
  assert(rendered.querySelector('meta[http-equiv="Content-Security-Policy"]').content.includes("default-src 'none'"))
  assert(preview.includes(".test{color:red}"),"Static CSS is retained within the isolated preview")

  const sections=[{ref:"I.A",domain:1,title:"One"},{ref:"II.A",domain:2,title:"Two"},{ref:"III.A",domain:3,title:"Three"}]
  const make=(id,set,d)=>({id,set,d,sec:sections[d-1].ref,secTitle:"Section",ref:sections[d-1].ref,stem:`Synthetic ${id}`,options:["one","two","three","four"],answer:0,exp:"Fixture explanation",page:"1"})
  const course={slug:"synthetic-course",edition:"1",built:"Test",sections,chapters:[{key:"one",title:"One",outlineRef:"I.A",bokPages:"1",blocks:[{type:"p",text:"Synthetic lesson"}]}],parts:[{title:"One",chapters:["one"]}],flashcards:[{f:"Prompt",b:"Answer",ref:"I.A",d:1}],questions:[...['A','B'].flatMap(set=>[1,1,1,1,2,2,2,2,3,3].map((d,i)=>make(set+i,set,d))),...sections.map((s,i)=>make('D'+i,'drill',i+1))]}
  const patch={edition:"1.1",built:"Test",updatedAt:"2026-11-17",examSource:{title:"Source",url:"https://example.com/bok",context:"exam",pageOffset:8},chapters:{one:{activities:[activity]}}}
  const upgraded=upgradeCourse(course,patch)
  assert.deepEqual(validateCourse(upgraded),[])
  // A PDF viewer counts the file's own pages, not the number printed on them.
  assert.equal(upgraded.questions[0].sourceUrl,"https://example.com/bok#page=9")
  assert.deepEqual(upgraded.questions[0].sources,[{title:"Source",url:"https://example.com/bok#page=9",context:"exam"}])
  assert.equal(pageLink({url:"u",pageOffset:9},"12 to 15"),"u#page=21")
  assert.equal(pageLink({url:"u",pageOffset:9},"with detail from WCAG 2.2"),"u","a number inside other text is not a page")
  assert.equal(pageLink({url:"u"},""),"u")
  assert.throws(()=>pageLink({url:"u"},"12"),/pageOffset/)
  assert.deepEqual(upgradeCourse(upgraded,patch),upgraded,"Upgrades must be idempotent")
  assert(upgraded.flashcards[0].id)
  assert.equal(upgraded.flashcards[0].legacyIndex,0)
  const inserted=structuredClone(upgraded);inserted.flashcards.unshift({f:"New prompt",b:"New answer",ref:"I.A",d:1})
  const migrated=upgradeCourse(inserted,patch)
  assert.equal(migrated.flashcards[0].legacyIndex,undefined,"New cards must not inherit another card's legacy position")
  assert.equal(migrated.flashcards[1].legacyIndex,0)
  assert.equal(upgraded.questions[0].lessonKey,"one")
  assert.equal(courseManifest(upgraded).activityCount,1)
  const appendix=structuredClone(upgraded);appendix.chapters.push({key:"what-changed",blocks:[{type:"table",caption:"What has changed since the BoK",rows:[["change"]]},{type:"table",caption:"Slips and inconsistencies",rows:[["slip"]]},{type:"table",caption:"Statements we could not check",rows:[["unconfirmed"]]}]})
  assert.equal(courseManifest(appendix).changes,2,"Manifest distinguishes changes/slips from unconfirmed statements")
  const broken=structuredClone(upgraded);broken.questions[0].answer=1.5
  assert(validateCourse(broken).some(error=>error.includes("invalid answer")))
  const duplicate=structuredClone(upgraded);duplicate.flashcards.push(duplicate.flashcards[0])
  assert(validateCourse(duplicate).some(error=>error.includes("Duplicate flashcard")))
  let privateActivities=0
  for(const file of process.argv.slice(2)) {
    const data=JSON.parse(fs.readFileSync(file,"utf8"))
    assert.deepEqual(validateCourse(data),[],`${data.slug}: content validation`)
    for(const item of data.chapters.flatMap(chapter=>chapter.activities??[])) {
      if(item.starterCode!==undefined) {
        assert(helpers.checkActivityCode(item,item.starterCode,parse).some(check=>!check.passed),`${item.id}: starter must expose a problem`)
        assert(helpers.checkActivityCode(item,item.solutionCode,parse).every(check=>check.passed),`${item.id}: model repair must pass named checks`)
      }
      privateActivities++
    }
  }
  console.log(`Activity checks passed: completion gates, version reset, preview isolation, stable IDs, idempotent upgrade, content validation${privateActivities?`, ${privateActivities} private activities`:""}.`)
} finally {fs.rmSync(temp,{recursive:true,force:true})}
