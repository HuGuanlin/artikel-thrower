// Route order determines the displayed number only. New scenes and drills
// retain all previous stage and word ids, including the old A2–C2 openers.
const original=[...require('../data/levels.json'),...require('../data/advanced.json')];
const plan={
  A1:{market:require('../data/a1-market.json'),metro:require('../data/a1-metro.json'),
    airport:require('../data/a1-airport.json'),party:require('../data/a1-party.json'),
    home:require('../data/a1-home.json'),school:require('../data/a1-school.json')},
  A2:require('../data/a2.json'),
  B1:{...require('../data/b1.json'),...require('../data/b1-work.json'),...require('../data/b1-services.json')},
  B2:require('../data/b2.json'),
  C1:require('../data/c1.json'),
  C2:require('../data/c2.json')
};
const sceneNames={
  market:'超市',metro:'地铁站',airport:'机场',party:'聚会',home:'家庭',school:'学校',
  restaurant:'餐馆',park:'公园',hotel:'酒店',office:'办公室',pharmacy:'药房',gym:'健身房',
  rent:'租房',civic:'市民中心',bank:'银行',university:'大学',hospital:'医院',news:'新闻编辑部',
  library:'文学沙龙',gallery:'美术馆'
};
const focus={
  A1:'认识身边的人、物品和地点',
  A2:'在购物、出行和看病时表达日常需求',
  B1:'叙述经历，协调住处、工作和办事安排',
  B2:'理解消费、职场与学习中的常用搭配',
  C1:'辨认正式表达和专业语境中的准确含义',
  C2:'辨别论辩、契约与评论中的语义细节'
};
const consolidation=[['mix','综合挑战'],['weak','错词挑战'],['exam','章节考试']];
function backdrop(scene,level,n){
  if(scene==='home'&&[3,5,8,10].includes(n))return 'kitchen';
  if(scene==='school'&&[6,7,9].includes(n))return 'campus';
  if(level==='C2'&&scene==='hotel'&&n>=5)return 'court';
  if(level==='C2'&&(scene==='office'||(scene==='park'&&n>=4)))return 'council';
  return scene;
}
const stages=[];
for(const [level,chapters] of Object.entries(plan)){
  for(const [scene,extra] of Object.entries(chapters)){
    const prefix=scene+'-'+level.toLowerCase();
    const first=original.find(s=>s.id===prefix);
    const units=first?[first,...extra]:extra;
    const name=level==='C2'&&scene==='office'?'议事厅':sceneNames[scene];
    const chapter={level,name,scene};
    for(const [index,lesson] of units.entries()){
      const part=index+1;
      stages.push({...chapter,id:lesson.id??prefix+'-'+part,part,plate:backdrop(scene,level,part),
        title:lesson.title,words:lesson.words,kind:'lesson'});
    }
    const pool=units.flatMap(s=>s.words);
    for(const [index,[kind,title]] of consolidation.entries()){
      const part=index+8;
      stages.push({...chapter,id:prefix+'-'+kind,part,kind,title,plate:backdrop(scene,level,part),words:pool});
    }
  }
}
const lessons=stages.filter(s=>s.kind==='lesson');
const words=lessons.flatMap(s=>s.words);
const daily={id:'daily',kind:'daily',level:'复习',name:'每日复习',title:'间隔复习',words};
module.exports={stages,lessons,words,daily,focus};
