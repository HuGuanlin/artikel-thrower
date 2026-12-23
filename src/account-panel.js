export function renderAccount({nickname,total,onRename,onAvatar}){
  const host=document.getElementById('account');
  const view=document.createElement('div');
  view.className='account-content';
  host.replaceChildren(view);

  function add(parent,tag,text,style){
    const node=document.createElement(tag);
    if(style) node.className=style;
    if(text!=null) node.textContent=String(text);
    parent.append(node);
    return node;
  }

  const form=add(view,'form',null,'account-editor');
  form.id='nickname-editor';
  form.noValidate=true;
  const label=add(form,'label','本机昵称');
  label.htmlFor='account-nickname';
  const count=add(label,'span',null,'account-count');
  count.setAttribute('aria-hidden','true');
  const field=add(form,'input');
  field.id=label.htmlFor;
  field.name='nickname';
  field.type='text';
  field.value=nickname;
  field.required=true;
  field.spellcheck=false;
  field.autocomplete='off';
  field.setAttribute('autocapitalize','none');
  field.setAttribute('autocorrect','off');
  field.enterKeyHint='done';
  field.placeholder='请输入昵称';
  const hint=add(form,'p','2 至 16 个字符，可用汉字、拉丁字母、数字、空格、下划线和连字符。','account-hint');
  hint.id='nickname-hint';
  const issue=add(form,'div','','account-error');
  issue.id='nickname-error';
  issue.setAttribute('role','alert');
  field.setAttribute('aria-describedby',hint.id+' '+issue.id);
  const actions=add(form,'div',null,'account-actions');
  const submit=add(actions,'button','保存昵称','account-main');
  submit.type='submit';
  if(onAvatar){
    const avatar=add(actions,'button');
    avatar.type='button';
    avatar.id='home-avatar';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#shirt');
    svg.setAttribute('aria-hidden','true');
    svg.append(use);
    avatar.append(svg,'修改形象');
    avatar.addEventListener('click',()=>onAvatar());
  }

  const stats=add(view,'div',null,'account-stats');
  add(stats,'span','总积分');
  add(stats,'strong',total.toLocaleString('zh-CN'));
  add(view,'p','昵称、形象和学习进度只保存在当前浏览器。换用其他浏览器无法读取存档，清除本站数据会丢失进度。','account-hint');

  function clean(){return field.value.normalize('NFKC').trim().replace(/ +/g,' ')}
  function counter(){
    const n=Array.from(clean()).length;
    count.textContent=n+' / 16';
    count.classList.toggle('over',n>16);
  }
  counter();
  field.addEventListener('input',function(){
    field.removeAttribute('aria-invalid');
    issue.textContent='';
    counter();
  });
  function reject(message){
    issue.textContent=message;
    field.setAttribute('aria-invalid','true');
    field.focus();
  }
  form.addEventListener('submit',function(event){
    event.preventDefault();
    const value=clean(),length=Array.from(value).length;
    if(length<2||length>16) return reject('昵称请用 2 至 16 个字符。');
    if(!/^[\p{Script=Han}\p{Script=Latin}\p{Nd} _-]+$/u.test(value))
      return reject('请只使用汉字、拉丁字母、数字、空格、下划线和连字符。');
    if(!/[\p{Script=Han}\p{Script=Latin}\p{Nd}]/u.test(value))
      return reject('昵称中至少要有一个汉字、拉丁字母或数字。');
    onRename(value);
  });
}
