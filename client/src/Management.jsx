import React,{useEffect,useRef,useState} from 'react';
import {Activity,Archive,CalendarDays,CheckCircle2,CheckSquare,Clock3,Download,Edit2,FolderKanban,Plus,RotateCcw,Users,Trash2,X,Save,ClipboardCheck,ChevronDown} from 'lucide-react';
import api from './api';

const cardClass='bg-white rounded-2xl border border-slate-200';
const buttonClass='inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium';
const inputClass='mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100';
const deliverableDefinitions=[
  {key:'reels',label:'Reels',targetField:'reelsTarget'},
  {key:'carousel',label:'Carousel',targetField:'carouselTarget'},
  {key:'staticPosts',label:'Static Post',targetField:'staticPostsTarget'},
  {key:'stories',label:'Story',targetField:'storiesTarget'},
  {key:'gmbPosts',label:'GMB Post',targetField:'gmbPostsTarget'},
  {key:'adVideos',label:'Ad Videos',targetField:'adVideosTarget'}
];

function idOf(value){return value&&typeof value==='object'?value._id:value}
function labelOf(value){return value&&typeof value==='object'?value.name||value.companyName||value.title:'—'}
function money(value){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(value)||0)}

export function AuthPage({onLogin}){
  const [mode,setMode]=useState('login');
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(event){
    event.preventDefault();
    setError('');
    setBusy(true);
    try{
      const body=mode==='register'?{name,email,password}:{email,password};
      const response=await api.post(`/auth/${mode}`,body);
      onLogin(response.data);
    }catch(err){
      setError(err.response?.data?.message||'Unable to connect to the server.');
    }finally{
      setBusy(false);
    }
  }
  return <div className="min-h-screen grid place-items-center p-5 bg-gradient-to-br from-indigo-50 to-slate-100">
    <form onSubmit={submit} className="bg-white w-full max-w-md p-8 rounded-3xl shadow-xl border border-slate-100">
      <div className="flex items-center gap-3 mb-8"><div className="bg-indigo-600 p-3 rounded-xl text-white"><CheckCircle2/></div><div><h1 className="font-bold text-2xl">WorkTrack</h1><p className="text-xs text-slate-500">Internal work management</p></div></div>
      <h2 className="text-xl font-bold">{mode==='login'?'Sign in':'Create employee account'}</h2>
      <p className="text-slate-500 text-sm mt-1 mb-5">{mode==='login'?'Use your WorkTrack account.':'New accounts have employee access.'}</p>
      {mode==='register'&&<label className="block mb-4"><span className="text-sm font-medium">Name</span><input required value={name} onChange={event=>setName(event.target.value)} className={inputClass}/></label>}
      <label className="block mb-4"><span className="text-sm font-medium">Email</span><input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} className={inputClass}/></label>
      <label className="block mb-4"><span className="text-sm font-medium">Password (8+ characters)</span><input required minLength={8} type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={event=>setPassword(event.target.value)} className={inputClass}/></label>
      {error&&<p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}
      <button disabled={busy} className="w-full bg-indigo-600 disabled:opacity-60 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold">{busy?'Please wait…':mode==='login'?'Sign in':'Create account'}</button>
      <button type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}} className="w-full mt-4 text-indigo-600 text-sm">{mode==='login'?'Create an employee account':'Back to sign in'}</button>
    </form>
  </div>;
}

export function Dashboard({data,clients,projects,tasks,search,isAdmin,user,onAddClient,onOpenSection,onQuickStatus}){
  const visibleTasks=isAdmin?tasks:tasks.filter(task=>String(idOf(task.assignedTo))===String(user?.id));
  const visibleClients=isAdmin?clients.filter(client=>client.active!==false):[];
  const completed=visibleTasks.filter(task=>task.status==='completed').length;
  const inProgress=visibleTasks.filter(task=>task.status==='in-progress').length;
  const pending=visibleTasks.filter(task=>task.status==='pending').length;
  const activeProjects=projects.filter(project=>project.status==='active').length;
  const overallProgress=visibleTasks.length?Math.round(visibleTasks.reduce((sum,task)=>sum+(task.progress||0),0)/visibleTasks.length):0;
  const completedAngle=visibleTasks.length?completed/visibleTasks.length*100:0;
  const inProgressAngle=visibleTasks.length?(completed+inProgress)/visibleTasks.length*100:0;
  const ringStyle={background:visibleTasks.length?`conic-gradient(#10b981 0 ${completedAngle}%, #6366f1 ${completedAngle}% ${inProgressAngle}%, #f59e0b ${inProgressAngle}% 100%)`:'#e2e8f0'};
  const today=new Date();
  today.setHours(0,0,0,0);
  const tomorrow=new Date(today);
  tomorrow.setDate(tomorrow.getDate()+1);
  const dueToday=visibleTasks.filter(task=>task.status!=='completed'&&task.dueDate&&new Date(task.dueDate)>=today&&new Date(task.dueDate)<tomorrow).length;
  const overdue=visibleTasks.filter(task=>task.status!=='completed'&&task.dueDate&&new Date(task.dueDate)<today).length;
  const query=search.trim().toLowerCase();
  const summaries=visibleClients.map(client=>{
    const clientProjects=projects.filter(project=>String(idOf(project.client))===String(client._id));
    const projectIds=clientProjects.map(project=>String(project._id));
    const clientTasks=tasks.filter(task=>projectIds.includes(String(idOf(task.project))));
    const progress=clientTasks.length?Math.round(clientTasks.reduce((sum,task)=>sum+(task.progress||0),0)/clientTasks.length):0;
    return {client,clientProjects,clientTasks,progress};
  }).filter(item=>!query||JSON.stringify(item).toLowerCase().includes(query)).slice(0,6);
  const taskList=(isAdmin?data?.taskList||[]:visibleTasks.filter(task=>task.status!=='completed')).filter(task=>!query||JSON.stringify(task).toLowerCase().includes(query));
  const updates=(data?.updates||[]).filter(update=>!query||JSON.stringify(update).toLowerCase().includes(query));
  const stats=isAdmin?[
    {title:'Total clients',value:visibleClients.length,icon:Users,detail:'Active client accounts',tone:'blue'},
    {title:'Active projects',value:activeProjects,icon:FolderKanban,detail:`${projects.length} projects total`,tone:'green'},
    {title:'Completed work',value:completed,icon:CheckCircle2,detail:`${visibleTasks.length} tasks total`,tone:'mint'},
    {title:'Pending tasks',value:pending,icon:Clock3,detail:`${inProgress} currently in progress`,tone:'amber'}
  ]:[
    {title:'My tasks',value:visibleTasks.length,icon:CheckSquare,detail:'Assigned to you',tone:'blue'},
    {title:'In progress',value:inProgress,icon:FolderKanban,detail:`${pending} still pending`,tone:'green'},
    {title:'Due today',value:dueToday,icon:CalendarDays,detail:'Finish or update these tasks',tone:'amber'},
    {title:'Overdue',value:overdue,icon:Clock3,detail:'Past their due date',tone:'mint'}
  ];
  return <>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
      {stats.map(stat=><DashboardStat key={stat.title} {...stat}/>)}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.9fr)] gap-5">
      <div className="space-y-5">
        <section className={`${cardClass} p-5`}>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5"><div><h2 className="font-bold text-lg flex items-center gap-2"><Activity size={18} className="text-indigo-600"/>{isAdmin?'Work progress overview':'My work progress'}</h2><p className="text-sm text-slate-500 mt-1">Current task completion at a glance.</p></div><span className="text-sm text-slate-500">{visibleTasks.length} tasks</span></div>
          <div className="grid grid-cols-1 md:grid-cols-[150px_minmax(110px,0.7fr)_minmax(0,1.3fr)] items-center gap-5">
            <div className="mx-auto grid h-36 w-36 place-items-center rounded-full" style={ringStyle}><div className="grid h-24 w-24 place-content-center rounded-full bg-white text-center"><span className="text-2xl font-bold text-slate-900">{overallProgress}%</span><span className="text-[11px] text-slate-500">Overall progress</span></div></div>
            <div className="space-y-4">
              {[['Completed',completed,'bg-emerald-500'],['In progress',inProgress,'bg-indigo-500'],['Pending',pending,'bg-amber-500']].map(([label,count,color])=><div key={label} className="flex items-center gap-2"><span className={`h-3 w-3 shrink-0 rounded-full ${color}`}/><div><p className="text-sm font-medium">{label}</p><p className="text-xs text-slate-500">{count} {count===1?'task':'tasks'}</p></div></div>)}
            </div>
            <WeeklyActivityChart weeks={data?.weeklyActivity||[]}/>
          </div>
        </section>
        {isAdmin?<section className={`${cardClass} p-5`}>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4"><div><h2 className="font-bold text-lg flex items-center gap-2"><Users size={18} className="text-indigo-600"/>Clients overview</h2><p className="text-sm text-slate-500 mt-1">Progress by client and project.</p></div><div className="flex items-center gap-3">{isAdmin&&<button onClick={onAddClient} className={`${buttonClass} bg-indigo-600 text-white`}><Plus size={16}/>Add client</button>}<button onClick={()=>onOpenSection('Clients')} className="text-sm font-medium text-indigo-600">View all →</button></div></div>
          {summaries.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{['Client','Projects','Progress','Status'].map(title=><th key={title} className="px-3 py-3 text-left font-medium">{title}</th>)}</tr></thead><tbody>{summaries.map(({client,clientProjects,clientTasks,progress})=><tr key={client._id} className="border-t"><td className="px-3 py-3 font-semibold">{client.companyName}</td><td className="px-3 py-3">{clientProjects.length}</td><td className="px-3 py-3 min-w-32"><Progress value={progress}/><span className="sr-only">{clientTasks.length} tasks</span></td><td className="px-3 py-3"><Status value={client.active===false?'Inactive':'Active'}/></td></tr>)}</tbody></table></div>:<EmptyState message={query?'No clients match your search.':'No clients yet. Add a client to get started.'}/>}
        </section>:<section className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between mb-4"><div><h2 className="font-bold text-lg">My tasks</h2><p className="text-sm text-slate-500 mt-1">Your assigned work and current status.</p></div><button onClick={()=>onOpenSection('Monthly Workflow')} className="text-sm font-medium text-indigo-600">Monthly workflow →</button></div>
          {visibleTasks.length?<div className="space-y-3">{visibleTasks.slice(0,6).map(task=><div key={task._id} className="flex flex-wrap items-center justify-between gap-3 border-b last:border-0 pb-3 last:pb-0"><div className="min-w-0"><p className="font-medium text-sm">{task.title}</p><p className="text-xs text-slate-500 mt-1">{labelOf(task.project)} · {task.dueDate?new Date(task.dueDate).toLocaleDateString():'No due date'}</p></div><select aria-label={`Update status for ${task.title}`} value={task.status} onChange={event=>onQuickStatus(task,event.target.value)} className="border rounded-lg px-2 py-1.5 text-xs"><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></div>)}</div>:<EmptyState message="No tasks are assigned to you yet."/>}
        </section>}
      </div>
      <div className="space-y-5">
        <section className={`${cardClass} p-5`}><div className="flex items-center justify-between mb-4"><h2 className="font-bold text-lg flex items-center gap-2"><Activity size={18} className="text-indigo-600"/>Recent activity</h2></div>{updates.length?<div className="space-y-4">{updates.slice(0,6).map(update=><div key={update._id} className="flex gap-3 border-b last:border-0 pb-3 last:pb-0"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">{(update.employee?.name||'T').slice(0,2).toUpperCase()}</span><div className="min-w-0"><p className="text-sm font-medium">{update.employee?.name||'Team member'}{update.status?` · ${update.status}`:''}</p><p className="text-sm text-slate-600 mt-1">{update.message||update.task?.title||'Task updated'}</p><p className="text-xs text-slate-400 mt-1">{new Date(update.createdAt).toLocaleString()}</p></div></div>)}</div>:<EmptyState message={query?'No activity matches your search.':'Task updates will appear here.'}/>}</section>
        <section className={`${cardClass} p-5`}><div className="flex items-center justify-between gap-3 mb-4"><h2 className="font-bold text-lg flex items-center gap-2"><CalendarDays size={18} className="text-indigo-600"/>Upcoming deadlines</h2><button onClick={()=>onOpenSection('Monthly Workflow')} className="text-sm font-medium text-indigo-600">Monthly workflow →</button></div>{taskList.length?<div className="space-y-3">{taskList.slice(0,5).map(task=><div key={task._id} className="flex gap-3 border-b last:border-0 pb-3 last:pb-0"><span className={`mt-1 h-9 w-1 shrink-0 rounded-full ${task.status==='in-progress'?'bg-indigo-500':'bg-amber-500'}`}/><div className="min-w-0 flex-1"><p className="font-medium text-sm">{task.project?.client?.companyName||labelOf(task.project)} · {task.project?.title||'Project'}</p><p className="text-xs text-slate-600 mt-1">{task.title}</p><p className="text-xs text-slate-500 mt-1">{task.dueDate?new Date(task.dueDate).toLocaleDateString():'No due date'} · <span className="capitalize">{task.status}</span></p></div></div>)}</div>:<EmptyState message={query?'No tasks match your search.':'No upcoming tasks.'}/>}</section>
      </div>
    </div>
  </>;
}

function DashboardStat({title,value,icon:Icon,detail,tone}){
  const tones={
    blue:{card:'border-blue-100 bg-blue-50/70',icon:'bg-blue-100 text-blue-700'},
    green:{card:'border-emerald-100 bg-emerald-50/70',icon:'bg-emerald-100 text-emerald-700'},
    mint:{card:'border-teal-100 bg-teal-50/70',icon:'bg-teal-100 text-teal-700'},
    amber:{card:'border-amber-100 bg-amber-50/80',icon:'bg-amber-100 text-amber-700'}
  };
  return <section className={`rounded-2xl border p-4 ${tones[tone].card}`}>
    <div className="flex items-center justify-between gap-3">
      <div><p className="text-sm text-slate-700">{title}</p><p className="mt-1 text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tones[tone].icon}`}><Icon size={22}/></span>
    </div>
  </section>;
}

function WeeklyActivityChart({weeks}){
  if(!weeks.length)return <p className="text-sm text-slate-500">Weekly activity will appear here.</p>;
  const left=34;
  const right=500;
  const top=18;
  const bottom=166;
  const maxValue=Math.max(4,...weeks.map(week=>week.count));
  const scaleMax=Math.ceil(maxValue/4)*4;
  const points=weeks.map((week,index)=>({
    ...week,
    x:weeks.length===1?(left+right)/2:left+index*(right-left)/(weeks.length-1),
    y:bottom-(week.count/scaleMax)*(bottom-top)
  }));
  const line=points.map((point,index)=>`${index?'L':'M'} ${point.x} ${point.y}`).join(' ');
  const area=`${line} L ${points[points.length-1].x} ${bottom} L ${points[0].x} ${bottom} Z`;
  const ticks=Array.from({length:5},(_,index)=>scaleMax-index*(scaleMax/4));
  return <div className="min-w-0">
    <div className="mb-1 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Weekly task activity</h3><span className="text-[11px] text-slate-500">Updates</span></div>
    <svg role="img" aria-label="Task updates per week over the last four weeks" viewBox="0 0 520 205" className="w-full overflow-visible">
      <defs><linearGradient id="activity-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity=".22"/><stop offset="100%" stopColor="#6366f1" stopOpacity="0"/></linearGradient></defs>
      {ticks.map(value=>{
        const y=bottom-(value/scaleMax)*(bottom-top);
        return <g key={value}><line x1={left} x2={right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 4"/><text x="25" y={y+3} textAnchor="end" fill="#64748b" fontSize="10">{value}</text></g>;
      })}
      <path d={area} fill="url(#activity-fill)"/>
      <path d={line} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {points.map(point=><g key={point.weekStart}><circle cx={point.x} cy={point.y} r="4" fill="white" stroke="#6366f1" strokeWidth="3"/><text x={point.x} y={Math.max(top+11,point.y-10)} textAnchor="middle" fill="#3730a3" fontSize="10" fontWeight="600">{point.count}</text><text x={point.x} y="192" textAnchor="middle" fill="#64748b" fontSize="10">{new Date(point.weekStart).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</text></g>)}
    </svg>
  </div>;
}

function Stat({title,value,icon,caption}){
  const icons={clients:'C',projects:'P',completed:'✓',open:'…'};
  return <div className={`${cardClass} p-5`}><div className="flex justify-between items-start"><div><p className="text-sm text-slate-500">{title}</p><p className="text-3xl font-bold mt-2">{value}</p><p className="text-xs text-slate-500 mt-2">{caption}</p></div><span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">{icons[icon]}</span></div></div>;
}

function Progress({value}){return <div><div className="text-xs mb-1">{value}%</div><div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-indigo-500" style={{width:`${Math.max(0,Math.min(100,value))}%`}}/></div></div>}
function Status({value}){const complete=value==='completed'||value==='Active'||value==='Reviewed';const color=complete?'bg-emerald-100 text-emerald-700':value==='Inactive'?'bg-slate-100 text-slate-600':'bg-amber-100 text-amber-800';return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{value||'pending'}</span>}
function EmptyState({message}){return <p className="py-6 text-center text-sm text-slate-500">{message}</p>}

const columns={
  clients:['Client','Contact','Account manager','Email','Phone','Status'],
  employees:['Employee','Email','Status'],
  plans:['Plan','Price','Features','Description'],
  projects:['Project','Client','Plan','Status','Deadline'],
  tasks:['Task','Project','Assignee','Status','Progress','Due date']
};
const headings={clients:'Clients',employees:'Employees',plans:'Plans',projects:'Projects',tasks:'Tasks'};
const planFeatureGroups=[
  {label:'Social profiles',features:['Facebook Page Optimization','Instagram Profile Optimization','LinkedIn Company Profile Optimization','YouTube Channel Optimization']},
  {label:'Google Business Profile',features:['Business details and profile','Photos, services and business hours','Reviews and responses']},
  {label:'Monthly content',features:['Content plan and calendar','Copy and creative production','Client approvals','Scheduling and publishing']},
  {label:'Meta Ads',features:['Campaign setup and budget','Monitoring and optimization','Spend, leads, CPL and creative tracking']},
  {label:'Monthly reporting',features:['Performance and insights review','Prepare monthly report','Share report with client']},
  {label:'Final review',features:['Verify planned and published content','Verify Meta Ads results','Client status and next-month priorities']}
];
const standardPlanFeatures=new Set(planFeatureGroups.flatMap(group=>group.features));

export function ManagementPage({type,records,clients,employees,plans,projects,search,isAdmin,user,onCreate,onEdit,onDelete,onToggleEmployee,onArchiveClient,onQuickStatus,onViewUpdates}){
  const [taskView,setTaskView]=useState('table');
  const [statusFilter,setStatusFilter]=useState('all');
  const [assigneeFilter,setAssigneeFilter]=useState('all');
  const [deadlineFilter,setDeadlineFilter]=useState('all');
  const [clientFilter,setClientFilter]=useState('active');
  const query=search.trim().toLowerCase();
  let filtered=records.filter(record=>!query||JSON.stringify(record).toLowerCase().includes(query));
  if(type==='clients'&&clientFilter!=='all')filtered=filtered.filter(record=>clientFilter==='archived'?record.active===false:record.active!==false);
  if(type==='tasks'){
    if(statusFilter!=='all')filtered=filtered.filter(record=>record.status===statusFilter);
    if(assigneeFilter==='unassigned')filtered=filtered.filter(record=>!idOf(record.assignedTo));
    else if(assigneeFilter!=='all')filtered=filtered.filter(record=>String(idOf(record.assignedTo))===assigneeFilter);
    if(deadlineFilter!=='all'){
      const today=new Date();
      today.setHours(0,0,0,0);
      const tomorrow=new Date(today);
      tomorrow.setDate(tomorrow.getDate()+1);
      const nextWeek=new Date(today);
      nextWeek.setDate(nextWeek.getDate()+7);
      filtered=filtered.filter(record=>{
        if(!record.dueDate)return deadlineFilter==='no-date';
        const dueDate=new Date(record.dueDate);
        dueDate.setHours(0,0,0,0);
        if(deadlineFilter==='overdue')return record.status!=='completed'&&dueDate<today;
        if(deadlineFilter==='today')return dueDate>=today&&dueDate<tomorrow;
        if(deadlineFilter==='next-7-days')return dueDate>=today&&dueDate<nextWeek;
        return true;
      });
    }
  }
  const canCreate=isAdmin;
  const rowCells=record=>{
    if(type==='clients')return [record.companyName,record.contactPerson||'—',labelOf(record.accountManager),record.email||'—',record.phone||'—',<Status key="status" value={record.active===false?'Inactive':'Active'}/>];
    if(type==='employees')return [record.name,record.email,<Status key="status" value={record.active?'Active':'Inactive'}/>];
    if(type==='plans')return [record.name,money(record.price),(record.features||[]).join(', ')||'—',record.description||'—'];
    if(type==='projects')return [record.title,labelOf(record.client),labelOf(record.plan),<Status key="status" value={record.status}/>,record.deadline?new Date(record.deadline).toLocaleDateString():'—'];
    return [record.title,labelOf(record.project),labelOf(record.assignedTo),<Status key="status" value={record.status}/>,<Progress key="progress" value={record.progress||0}/>,record.dueDate?new Date(record.dueDate).toLocaleDateString():'—'];
  };
  return <section className={`${cardClass} p-5`}>
    <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
      <div><h2 className="font-bold text-lg">{headings[type]}</h2><p className="text-sm text-slate-500">{filtered.length} {filtered.length===1?'record':'records'}</p></div>
      <div className="flex flex-wrap items-center gap-2">
        {type==='clients'&&isAdmin&&<select aria-label="Client archive filter" value={clientFilter} onChange={event=>setClientFilter(event.target.value)} className="border rounded-xl px-3 py-2 text-sm"><option value="active">Active clients</option><option value="archived">Archived clients</option><option value="all">All clients</option></select>}
        {canCreate&&<button onClick={onCreate} className={`${buttonClass} bg-indigo-600 text-white`}><Plus size={16}/>{type==='employees'?'Add employee':`Add ${type.slice(0,-1)}`}</button>}
      </div>
    </div>
    {type==='tasks'&&<div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="flex flex-wrap gap-2">
        <select aria-label="Filter by status" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="all">All statuses</option><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select>
        <select aria-label="Filter by assignee" value={assigneeFilter} onChange={event=>setAssigneeFilter(event.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="all">All assignees</option><option value="unassigned">Unassigned</option>{employees.map(employee=><option key={employee._id} value={employee._id}>{employee.name}</option>)}</select>
        <select aria-label="Filter by due date" value={deadlineFilter} onChange={event=>setDeadlineFilter(event.target.value)} className="border rounded-lg px-3 py-2 text-sm"><option value="all">Any due date</option><option value="overdue">Overdue</option><option value="today">Due today</option><option value="next-7-days">Next 7 days</option><option value="no-date">No due date</option></select>
      </div>
      <div className="inline-flex rounded-lg border p-1 text-sm"><button onClick={()=>setTaskView('table')} className={`rounded-md px-3 py-1.5 ${taskView==='table'?'bg-indigo-600 text-white':'text-slate-600'}`}>Table</button><button onClick={()=>setTaskView('board')} className={`rounded-md px-3 py-1.5 ${taskView==='board'?'bg-indigo-600 text-white':'text-slate-600'}`}>Board</button></div>
    </div>}
    {type==='tasks'&&taskView==='board'?<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[
        ['pending','Pending','bg-amber-100 text-amber-800'],
        ['in-progress','In progress','bg-indigo-100 text-indigo-700'],
        ['completed','Completed','bg-emerald-100 text-emerald-700']
      ].map(([status,label,badge])=>{
        const column=filtered.filter(record=>record.status===status);
        return <section key={status} className="rounded-xl bg-slate-50 p-3">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-sm">{label}</h3><span className={`rounded-full px-2 py-0.5 text-xs ${badge}`}>{column.length}</span></div>
          <div className="space-y-3">{column.map(record=>{
            const owned=String(idOf(record.assignedTo))===String(user?.id);
            const editable=isAdmin||owned;
            return <article key={record._id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <h4 className="font-medium text-sm">{record.title}</h4>
              <p className="mt-1 text-xs text-slate-500">{labelOf(record.project)} · {labelOf(record.assignedTo)}</p>
              <div className="mt-3 flex items-center justify-between gap-2"><span className="text-xs text-slate-500">{record.dueDate?new Date(record.dueDate).toLocaleDateString():'No due date'}</span>{editable&&<select aria-label={`Update status for ${record.title}`} value={record.status} onChange={event=>onQuickStatus(record,event.target.value)} className="max-w-32 rounded-lg border px-2 py-1 text-xs"><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select>}</div>
              <div className="mt-3 flex justify-end gap-2">{(isAdmin||owned)&&<button onClick={()=>onViewUpdates(record)} className="rounded-lg border px-2.5 py-1 text-xs">Activity</button>}{editable&&<button aria-label={`Edit ${record.title}`} onClick={()=>onEdit(record)} className="rounded-lg border p-1.5 text-slate-600"><Edit2 size={14}/></button>}</div>
            </article>;
          })}{!column.length&&<p className="rounded-lg border border-dashed bg-white px-3 py-5 text-center text-xs text-slate-400">No {label.toLowerCase()} tasks</p>}</div>
        </section>;
      })}
    </div>:filtered.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{columns[type].map(column=><th key={column} className="px-3 py-3 text-left font-medium whitespace-nowrap">{column}</th>)}<th className="px-3 py-3 text-right font-medium">Actions</th></tr></thead><tbody>{filtered.map(record=>{
      const owned=type==='tasks'&&String(idOf(record.assignedTo))===String(user?.id);
      const editable=isAdmin||(type==='tasks'&&owned);
      return <tr key={record._id} className="border-t align-middle">{rowCells(record).map((cell,index)=><td key={index} className="px-3 py-3">{cell}</td>)}<td className="px-3 py-3"><div className="flex justify-end gap-2">
        {type==='tasks'&&(isAdmin||owned)&&<button aria-label={`View ${record.title} activity`} onClick={()=>onViewUpdates(record)} className="border rounded-lg px-2.5 py-1.5 text-xs">Activity</button>}
        {editable&&<button aria-label={`Edit ${record.title||record.companyName||record.name}`} onClick={()=>onEdit(record)} className="border rounded-lg p-2 text-slate-600 hover:text-indigo-600"><Edit2 size={15}/></button>}
        {type==='employees'&&isAdmin&&<button onClick={()=>onToggleEmployee(record)} className="border rounded-lg px-2.5 py-1.5 text-xs">{record.active?'Deactivate':'Activate'}</button>}
        {type==='clients'&&isAdmin&&<button aria-label={`${record.active===false?'Restore':'Archive'} ${record.companyName}`} onClick={()=>onArchiveClient(record)} className="inline-flex items-center gap-1 border rounded-lg px-2.5 py-1.5 text-xs text-slate-600">{record.active===false?<RotateCcw size={14}/>:<Archive size={14}/>}{record.active===false?'Restore':'Archive'}</button>}
        {isAdmin&&type!=='employees'&&type!=='clients'&&<button aria-label={`Delete ${record.title||record.companyName||record.name}`} onClick={()=>onDelete(record)} className="border rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={15}/></button>}
      </div></td></tr>;
    })}</tbody></table></div>:<EmptyState message={query?`No ${headings[type].toLowerCase()} match your search.`:type==='clients'&&clientFilter==='archived'?'No archived clients.':`No ${headings[type].toLowerCase()} yet.`}/>}
  </section>;
}

const fieldSets={
  clients:[
    {key:'companyName',label:'Company name',required:true},
    {key:'contactPerson',label:'Contact person'},
    {key:'email',label:'Email',type:'email'},
    {key:'phone',label:'Phone'},
    {key:'deliveryDay',label:'Monthly delivery day',type:'number',min:1,max:31},
    {key:'accountManager',label:'Account manager',type:'select',optionKey:'employees'},
    ...deliverableDefinitions.map(item=>({key:item.targetField,label:`${item.label} per month`,type:'number',min:0})),
    {key:'quotationUrl',label:'Quotation URL',type:'url'},
    {key:'youtubeInScope',label:'YouTube included in package',type:'checkbox'},
    {key:'gbpInScope',label:'Google Business Profile included',type:'checkbox'},
    {key:'metaAdsInScope',label:'Meta Ads included',type:'checkbox'},
    {key:'notes',label:'Notes',type:'textarea'},
    {key:'active',label:'Active',type:'checkbox'}
  ],
  employees:[
    {key:'name',label:'Name',required:true},
    {key:'email',label:'Email',type:'email',required:true},
    {key:'password',label:'Initial password (8+ characters)',type:'password',required:true}
  ],
  plans:[
    {key:'name',label:'Plan name',required:true},
    {key:'price',label:'Price',type:'number',min:0},
    {key:'description',label:'Description',type:'textarea'},
    {key:'features',label:'Select included services',type:'checkboxGroup'}
  ],
  projects:[
    {key:'title',label:'Project title',required:true},
    {key:'client',label:'Client',type:'select',optionKey:'clients',required:true},
    {key:'plan',label:'Plan',type:'select',optionKey:'plans'},
    {key:'description',label:'Description',type:'textarea'},
    {key:'startDate',label:'Start date',type:'date'},
    {key:'deadline',label:'Deadline',type:'date'},
    {key:'status',label:'Status',type:'select',options:['active','on-hold','completed']}
  ],
  tasks:[
    {key:'title',label:'Task title',required:true},
    {key:'project',label:'Project',type:'select',optionKey:'projects',required:true},
    {key:'description',label:'Description',type:'textarea'},
    {key:'assignedTo',label:'Assign employee',type:'select',optionKey:'employees'},
    {key:'status',label:'Status',type:'select',options:['pending','in-progress','completed']},
    {key:'progress',label:'Progress (%)',type:'number',min:0,max:100},
    {key:'dueDate',label:'Due date',type:'date'},
    {key:'message',label:'Update note (activity log)',type:'textarea'}
  ],
  taskUpdate:[
    {key:'status',label:'Status',type:'select',options:['pending','in-progress','completed']},
    {key:'progress',label:'Progress (%)',type:'number',min:0,max:100},
    {key:'message',label:'Update note',type:'textarea'}
  ]
};

function toInputDate(value){return value?new Date(value).toISOString().slice(0,10):''}
function initialValues(type,record){
  if(type==='taskUpdate')return {status:record?.status||'pending',progress:record?.progress||0,message:''};
  if(type==='employees')return {name:'',email:'',password:''};
  const fields=fieldSets[type];
  return Object.fromEntries(fields.map(field=>{
    if(field.key==='youtubeInScope')return [field.key,record?.scope?.youtube??true];
    if(field.key==='gbpInScope')return [field.key,record?.scope?.googleBusinessProfile??true];
    if(field.key==='metaAdsInScope')return [field.key,record?.scope?.metaAds??true];
    if(field.key==='deliveryDay')return [field.key,record?.workflow?.deliveryDay??''];
    if(field.key==='quotationUrl')return [field.key,record?.workflow?.quotationUrl??''];
    const target=deliverableDefinitions.find(item=>item.targetField===field.key);
    if(target)return [field.key,record?.workflow?.monthlyTargets?.[target.key]??0];
    const value=record?.[field.key];
    if(field.type==='checkbox')return [field.key,value??true];
    if(field.type==='date')return [field.key,toInputDate(value)];
    if(field.type==='checkboxGroup')return [field.key,Array.isArray(value)?value:[]];
    if(field.type==='select'){
      const selected=idOf(value);
      if(field.key==='client'&&(!selected||String(selected)==='null'))return [field.key,''];
      return [field.key,selected||field.options?.[0]||''];
    }
    if(field.key==='progress')return [field.key,value??0];
    if(field.key==='status')return [field.key,value||field.options?.[0]||''];
    return [field.key,value??''];
  }));
}

export function RecordForm({type,record,isAdmin,onClose,onSave,clients,plans,projects,employees}){
  const isTaskUpdate=type==='tasks'&&record&&!isAdmin;
  const fields=isTaskUpdate?fieldSets.taskUpdate:fieldSets[type];
  const [values,setValues]=useState(()=>initialValues(type,record));
  const [busy,setBusy]=useState(false);
  async function submit(event){
    event.preventDefault();
    setBusy(true);
    const payload={...values};
    if(type==='plans')payload.features=Array.isArray(values.features)?values.features:[];
    if(type==='clients'){
      payload.scope={youtube:values.youtubeInScope,googleBusinessProfile:values.gbpInScope,metaAds:values.metaAdsInScope};
      payload.workflow={
        deliveryDay:values.deliveryDay===''?undefined:Number(values.deliveryDay),
        quotationUrl:values.quotationUrl.trim(),
        monthlyTargets:Object.fromEntries(deliverableDefinitions.map(item=>[item.key,Number(values[item.targetField]||0)]))
      };
      delete payload.deliveryDay;
      delete payload.quotationUrl;
      deliverableDefinitions.forEach(item=>delete payload[item.targetField]);
      delete payload.youtubeInScope;
      delete payload.gbpInScope;
      delete payload.metaAdsInScope;
      if(!payload.accountManager)payload.accountManager=null;
    }
    ['price','progress'].forEach(key=>{if(payload[key]!==undefined&&payload[key]!=='')payload[key]=Number(payload[key])});
    ['startDate','deadline','dueDate'].forEach(key=>{if(payload[key]==='')payload[key]=null});
    try{await onSave(payload)}finally{setBusy(false)}
  }
  const options={clients:clients.filter(client=>client.active!==false||String(client._id)===String(idOf(record?.client))),plans,projects,employees:employees.filter(employee=>employee.active||String(employee._id)===String(idOf(record?.accountManager)))};
  return <div className="fixed inset-0 bg-slate-950/50 z-50 grid place-items-center p-4 overflow-y-auto"><form onSubmit={submit} className="bg-white w-full max-w-xl rounded-2xl p-6 shadow-xl my-auto">
    <div className="flex justify-between items-center mb-5"><h2 className="text-xl font-bold">{record?(isTaskUpdate?'Update assigned task':`Edit ${type.slice(0,-1)}`):`Add ${type==='employees'?'employee':type.slice(0,-1)}`}</h2><button type="button" aria-label="Close" onClick={onClose}><X/></button></div>
    <div className="grid sm:grid-cols-2 gap-3">{fields.map(field=>field.type==='checkboxGroup'?<fieldset key={field.key} className="sm:col-span-2">
      <legend className="text-sm font-medium">{field.label}</legend>
      <div className="mt-2 grid gap-3 md:grid-cols-2">{planFeatureGroups.map(group=><section key={group.label} className="rounded-xl border border-slate-200 p-3">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.label}</h3>
        <div className="space-y-2">{group.features.map(feature=><label key={feature} className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={values.features.includes(feature)} onChange={event=>setValues({...values,features:event.target.checked?[...values.features,feature]:values.features.filter(item=>item!==feature)})} className="mt-0.5"/>
          <span>{feature}</span>
        </label>)}</div>
      </section>)}</div>
      {values.features.some(feature=>!standardPlanFeatures.has(feature))&&<section className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-800">Existing custom features</h3>
        <div className="space-y-2">{values.features.filter(feature=>!standardPlanFeatures.has(feature)).map(feature=><label key={feature} className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" checked onChange={event=>setValues({...values,features:event.target.checked?values.features:values.features.filter(item=>item!==feature)})} className="mt-0.5"/>
          <span>{feature}</span>
        </label>)}</div>
      </section>}
    </fieldset>:<label key={field.key} className={`block ${field.type==='textarea'?'sm:col-span-2':''}`}>
      {field.type!=='checkbox'&&<span className="text-sm font-medium">{field.label}</span>}
      {field.type==='select'?<select required={field.required} value={values[field.key]||''} onChange={event=>setValues({...values,[field.key]:event.target.value})} className={inputClass}>
        {field.optionKey&&field.key!=='plan'&&field.key!=='assignedTo'&&<option value="">Select…</option>}
        {(field.key==='plan'||field.key==='assignedTo'||field.key==='accountManager')&&<option value="">None</option>}
        {(field.optionKey?options[field.optionKey]||[]:field.options||[]).map(option=>{
          const value=field.optionKey?option._id:option;
          const label=field.optionKey?field.optionKey==='clients'?option.companyName:field.optionKey==='projects'?option.title:option.name:option;
          return <option key={value} value={value}>{label}</option>;
        })}
      </select>:field.type==='textarea'?<textarea rows={3} value={values[field.key]??''} onChange={event=>setValues({...values,[field.key]:event.target.value})} className={inputClass}/>:field.type==='checkbox'?<span className="flex items-center gap-2 pt-3"><input type="checkbox" checked={Boolean(values[field.key])} onChange={event=>setValues({...values,[field.key]:event.target.checked})}/><span className="text-sm">{field.label}</span></span>:<input required={field.required} type={field.type||'text'} min={field.min} max={field.max} minLength={field.type==='password'?8:undefined} value={values[field.key]??''} onChange={event=>setValues({...values,[field.key]:event.target.value})} className={inputClass}/>}
    </label>)}</div>
    <div className="flex justify-end gap-2 mt-6"><button type="button" onClick={onClose} className="border px-4 py-2 rounded-xl">Cancel</button><button disabled={busy} className="bg-indigo-600 disabled:opacity-60 text-white px-4 py-2 rounded-xl">{busy?'Saving…':'Save'}</button></div>
  </form></div>;
}

function currentReportingMonth(){
  const now=new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
}

function ordinalDay(value){
  const day=Number(value);
  if(!Number.isInteger(day)||day<1||day>31)return '—';
  const suffix=day%100>=11&&day%100<=13?'th':['th','st','nd','rd'][day%10]||'th';
  return `${day}${suffix}`;
}

function safeQuotationUrl(value){
  try{
    const url=new URL(value);
    return url.protocol==='http:'||url.protocol==='https:'?url.href:'';
  }catch{return ''}
}

function copyWorkflow(workflow){
  return workflow?JSON.parse(JSON.stringify(workflow)):null;
}

function WorkflowDisclosure({title,summary,defaultOpen=false,children}){
  const [open,setOpen]=useState(defaultOpen);
  return <div>
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex w-full items-center justify-between gap-3 text-left font-semibold">
      <span>{title}</span><span className="flex shrink-0 items-center gap-2 text-xs font-normal text-slate-500">{summary}<ChevronDown size={16} className={`transition-transform ${open?'rotate-180':''}`}/></span>
    </button>
    {open&&<div className="pt-3">{children}</div>}
  </div>;
}

export function MonthlyWorkflowPage({records,clients,isAdmin,user,search,targetWorkflow,onCreate,onSave}){
  const [clientId,setClientId]=useState('');
  const [month,setMonth]=useState(currentReportingMonth);
  const [draft,setDraft]=useState(null);
  const [savedSnapshot,setSavedSnapshot]=useState(null);
  const [remoteUpdateAvailable,setRemoteUpdateAvailable]=useState(false);
  const [busy,setBusy]=useState(false);
  const [saveError,setSaveError]=useState('');
  const activeSelection=useRef('');
  const query=search.trim().toLowerCase();
  const availableClients=clients.filter(client=>client.active!==false&&(isAdmin||String(idOf(client.accountManager))===String(user?.id)));
  const visibleClients=availableClients.filter(client=>!query||`${client.companyName} ${client.contactPerson||''}`.toLowerCase().includes(query));
  const selectedClient=availableClients.find(client=>String(client._id)===clientId);
  const workflow=records.find(item=>String(idOf(item.client))===clientId&&item.reportingMonth===month);
  const clientRows=visibleClients.map(client=>({
    client,
    workflow:records.find(item=>String(idOf(item.client))===String(client._id)&&item.reportingMonth===month)
  }));

  useEffect(()=>{
    if(!clientId&&availableClients.length)setClientId(availableClients[0]._id);
  },[availableClients,clientId]);

  useEffect(()=>{
    if(targetWorkflow){
      setClientId(String(idOf(targetWorkflow.client)||''));
      setMonth(targetWorkflow.reportingMonth);
    }
  },[targetWorkflow]);

  useEffect(()=>{
    const selectionKey=`${clientId}|${month}`;
    const latest=copyWorkflow(workflow);
    if(activeSelection.current!==selectionKey){
      activeSelection.current=selectionKey;
      setDraft(latest);
      setSavedSnapshot(latest);
      setRemoteUpdateAvailable(false);
      return;
    }
    const localHasChanges=Boolean(draft&&savedSnapshot&&JSON.stringify(draft)!==JSON.stringify(savedSnapshot));
    if(!localHasChanges){
      setDraft(latest);
      setSavedSnapshot(latest);
      setRemoteUpdateAvailable(false);
    }else if(JSON.stringify(latest)!==JSON.stringify(savedSnapshot)){
      setRemoteUpdateAvailable(true);
    }
  },[clientId,month,workflow?._id,workflow?.updatedAt]);

  const groupedItems=(draft?.items||[]).reduce((groups,item)=>{
    (groups[item.section]??=[]).push(item);
    return groups;
  },{});
  const pendingItems=(draft?.items||[]).filter(item=>item.status==='pending').length;
  const deliverableTotals=deliverableDefinitions.reduce((totals,item)=>{
    totals.planned+=Number(draft?.deliverables?.[item.key]?.planned)||0;
    totals.completed+=Number(draft?.deliverables?.[item.key]?.completed)||0;
    return totals;
  },{planned:0,completed:0});
  const completion=deliverableTotals.planned?Math.min(100,Math.round(deliverableTotals.completed/deliverableTotals.planned*100)):0;
  const scope=draft?.scope||{};
  const adsInScope=scope.metaAds!==false;
  const hasContentPlan=(draft?.items||[]).some(item=>item.section==='Monthly content');
  const hasAdsPlan=(draft?.items||[]).some(item=>item.section==='Meta Ads');
  const hasReportingPlan=(draft?.items||[]).some(item=>item.section==='Monthly performance report');
  const hasFinalReviewPlan=(draft?.items||[]).some(item=>item.section==='Final client review');
  const reviewComplete=Boolean(draft?.finalReview?.reviewedAt);
  const hasChanges=Boolean(workflow&&draft&&savedSnapshot&&JSON.stringify(draft)!==JSON.stringify(savedSnapshot));
  const scopeExcludedKeys=new Set([
    ...(scope.youtube===false?['youtubeProfile']:[]),
    ...(scope.googleBusinessProfile===false?['gbpInformation','gbpPhotos','gbpReviews']:[]),
    ...(scope.metaAds===false?['adsSetup','adsOptimization','adsReview','adsVerified']:[])
  ]);

  function updateField(group,key,value){
    setDraft(previous=>({...previous,[group]:{...previous[group],[key]:value}}));
  }

  function updateItem(key,status){
    setDraft(previous=>({...previous,items:previous.items.map(item=>item.key===key?{...item,status}:item)}));
  }

  function updateDeliverable(key,count,value){
    setDraft(previous=>({...previous,deliverables:{
      ...previous.deliverables,
      [key]:{...previous.deliverables?.[key],[count]:value}
    }}));
  }

  async function save(patch){
    if(!workflow)return;
    setBusy(true);
    setSaveError('');
    try{
      const saved=await onSave(workflow,patch||draft);
      const snapshot=copyWorkflow(saved||patch||draft);
      setDraft(snapshot);
      setSavedSnapshot(snapshot);
      setRemoteUpdateAvailable(false);
    }catch(err){
      setSaveError(err.response?.data?.message||err.message||'Unable to save workflow');
      return;
    }finally{
      setBusy(false);
    }
  }

  function selectClient(nextClientId){
    if(nextClientId!==clientId&&hasChanges&&!window.confirm('Discard your unsaved changes?'))return false;
    setClientId(nextClientId);
    return true;
  }

  async function create(forClient=clientId){
    if(!forClient||!month)return;
    setBusy(true);
    try{await onCreate(forClient,month)}
    finally{setBusy(false)}
  }

  return <div className="space-y-5">
    <section className={`${cardClass} p-5`}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1"><span className="text-sm font-medium">Client</span><select value={clientId} onChange={event=>selectClient(event.target.value)} className={inputClass}><option value="">Select client</option>{visibleClients.map(client=><option key={client._id} value={client._id}>{client.companyName}</option>)}</select></label>
        <label><span className="text-sm font-medium">Reporting month</span><input type="month" value={month} onChange={event=>{if(hasChanges&&!window.confirm('Discard your unsaved changes?'))return;setMonth(event.target.value)}} className={inputClass}/></label>
        {isAdmin&&!workflow&&<button disabled={!clientId||busy} onClick={()=>create()} className={`${buttonClass} h-[43px] bg-indigo-600 text-white disabled:opacity-50`}><Plus size={16}/>Create monthly workflow</button>}
      </div>
      <p className="mt-3 text-xs text-slate-500">Monthly targets are configured on the client record. Track completed work for the selected reporting month.</p>
      {selectedClient&&<div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>Account manager: <strong className="font-medium text-slate-700">{labelOf(selectedClient.accountManager)}</strong></span>
        <span>Contact: <strong className="font-medium text-slate-700">{selectedClient.contactPerson||'—'}</strong></span>
        <span>Phone: <strong className="font-medium text-slate-700">{selectedClient.phone||'—'}</strong></span>
        <span>Delivery day: <strong className="font-medium text-slate-700">{ordinalDay(selectedClient.workflow?.deliveryDay)}</strong></span>
        <span>Scope: YouTube {selectedClient.scope?.youtube===false?'Excluded':'Included'}, Google Business Profile {selectedClient.scope?.googleBusinessProfile===false?'Excluded':'Included'}, Meta Ads {selectedClient.scope?.metaAds===false?'Excluded':'Included'}</span>
        {safeQuotationUrl(selectedClient.workflow?.quotationUrl)&&<a href={safeQuotationUrl(selectedClient.workflow?.quotationUrl)} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 underline">Open quotation</a>}
      </div>}
    </section>

    {clientRows.length>0&&<section className={`${cardClass} p-5`}>
      <div className="mb-4"><h2 className="font-bold text-lg">Client workflow sheet</h2><p className="mt-1 text-sm text-slate-500">Monthly targets and completed deliverables for {new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined,{month:'long',year:'numeric'})}.</p></div>
      <div className="overflow-x-auto">
        <table className="min-w-[1150px] w-full text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr>
            {['Business Name','Client Name','Contact Number','Month',...deliverableDefinitions.map(item=>item.label),'Quotation','Workflow'].map(label=><th key={label} className="px-3 py-3 text-left font-medium whitespace-nowrap">{label}</th>)}
          </tr></thead>
          <tbody>{clientRows.map(({client,workflow:clientWorkflow},index)=><tr key={client._id} className={`border-t ${String(client._id)===clientId?'bg-indigo-50/50':''}`}>
            <td className="px-3 py-3 font-semibold whitespace-nowrap">{index+1}. {client.companyName}</td>
            <td className="px-3 py-3 whitespace-nowrap">{client.contactPerson||'—'}</td>
            <td className="px-3 py-3 whitespace-nowrap">{client.phone||'—'}</td>
            <td className="px-3 py-3 whitespace-nowrap">{ordinalDay(client.workflow?.deliveryDay)}</td>
            {deliverableDefinitions.map(item=>{
              const target=clientWorkflow?.deliverables?.[item.key]?.planned??client.workflow?.monthlyTargets?.[item.key]??0;
              const completed=clientWorkflow?.deliverables?.[item.key]?.completed??0;
              return <td key={item.key} className="px-3 py-3 text-center whitespace-nowrap">{completed}/{target}</td>;
            })}
            <td className="px-3 py-3 whitespace-nowrap">{safeQuotationUrl(client.workflow?.quotationUrl)?<a href={safeQuotationUrl(client.workflow.quotationUrl)} target="_blank" rel="noreferrer" className="text-indigo-600 underline">Open</a>:'—'}</td>
            <td className="px-3 py-3 whitespace-nowrap"><div className="flex items-center gap-2">
              <button type="button" onClick={()=>selectClient(String(client._id))} className="rounded-lg border px-2.5 py-1.5 text-xs">Open</button>
              {!clientWorkflow&&isAdmin&&<button type="button" disabled={busy} onClick={()=>{if(selectClient(String(client._id)))create(String(client._id))}} className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs text-white disabled:opacity-50">Create month</button>}
              {!clientWorkflow&&!isAdmin&&<span className="text-xs text-slate-500">Not created</span>}
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>}

    {!availableClients.length?<section className={`${cardClass} p-8 text-center`}><ClipboardCheck className="mx-auto text-slate-400" size={30}/><p className="mt-3 font-semibold">No assigned clients</p><p className="mt-1 text-sm text-slate-500">{isAdmin?'Add a client and assign an account manager to start a monthly workflow.':'Ask an admin to assign you as the account manager for a client.'}</p></section>
    :!workflow?<section className={`${cardClass} p-8 text-center`}><ClipboardCheck className="mx-auto text-indigo-400" size={30}/><p className="mt-3 font-semibold">No workflow for this month</p><p className="mt-1 text-sm text-slate-500">{isAdmin?'Create a monthly workflow to track client deliverables.':'The admin has not created this month’s workflow yet.'}</p></section>
    :draft&&<div className="space-y-5">
      <section className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="text-lg font-bold">{workflow.client?.companyName} · {new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2><p className="mt-1 text-sm text-slate-500">Mark work complete only after it has been checked and verified.</p></div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-4 text-center">
              {[['Completed',deliverableTotals.completed,'text-emerald-700'],['Planned',deliverableTotals.planned,'text-slate-500'],['Checklist pending',pendingItems,'text-amber-700']].map(([label,count,color])=><div key={label}><p className={`text-xl font-bold ${color}`}>{count}</p><p className="text-xs text-slate-500">{label}</p></div>)}
              <div><p className="text-xl font-bold text-indigo-700">{completion}%</p><p className="text-xs text-slate-500">Progress</p></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button type="button" disabled={busy||!hasChanges} onClick={()=>save()} className={`${buttonClass} bg-indigo-600 text-white disabled:cursor-not-allowed disabled:opacity-50`}><Save size={16}/>{busy?'Saving…':'Save changes'}</button>
              <span className="text-[11px] text-slate-500">{hasChanges?'Unsaved changes':'All changes saved'}</span>
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{width:`${completion}%`}}/></div>
      </section>

      {remoteUpdateAvailable&&<div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <span>This workflow changed elsewhere. Your unsaved edits are safe.</span>
        <button type="button" onClick={()=>{const latest=copyWorkflow(workflow);setDraft(latest);setSavedSnapshot(latest);setRemoteUpdateAvailable(false)}} className="font-semibold underline">Load latest version</button>
      </div>}
      {saveError&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{saveError}</p>}

      <section className={`${cardClass} p-5`}>
        <h3 className="font-semibold">Monthly deliverables</h3>
        <p className="mt-1 text-sm text-slate-500">Targets come from the client record and can be adjusted for this month.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr>{['Deliverable','Planned','Completed','Remaining'].map(label=><th key={label} className="px-3 py-2 text-left font-medium">{label}</th>)}</tr></thead>
            <tbody>{deliverableDefinitions.map(item=>{
              const planned=Number(draft.deliverables?.[item.key]?.planned)||0;
              const completed=Number(draft.deliverables?.[item.key]?.completed)||0;
              return <tr key={item.key} className="border-t">
                <td className="px-3 py-2 font-medium">{item.label}</td>
                <td className="px-3 py-2"><input aria-label={`${item.label} planned`} type="number" min="0" step="1" value={draft.deliverables?.[item.key]?.planned??0} onChange={event=>updateDeliverable(item.key,'planned',event.target.value)} className="w-24 rounded-lg border px-2 py-1.5"/></td>
                <td className="px-3 py-2"><input aria-label={`${item.label} completed`} type="number" min="0" step="1" value={draft.deliverables?.[item.key]?.completed??0} onChange={event=>updateDeliverable(item.key,'completed',event.target.value)} className="w-24 rounded-lg border px-2 py-1.5"/></td>
                <td className="px-3 py-2 text-slate-600">{Math.max(0,planned-completed)}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {Object.entries(groupedItems).map(([section,items],index)=><section key={section} className={`${cardClass} p-5`}>
          <WorkflowDisclosure title={section} summary={`${items.filter(item=>item.status==='completed').length}/${items.length} complete`} defaultOpen={index===0}>
            <div className="divide-y">{items.map(item=><div key={item.key} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
              <span className="min-w-0 text-sm text-slate-700">{item.label}{(item.projectName||item.planName)&&<span className="mt-1 block text-xs text-slate-400">{[item.projectName,item.planName].filter(Boolean).join(' · ')}</span>}</span>
              <select aria-label={`Status: ${item.label}`} disabled={item.scope?scope[item.scope]===false:scopeExcludedKeys.has(item.key)} value={item.status} onChange={event=>updateItem(item.key,event.target.value)} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed ${item.status==='completed'?'border-emerald-200 bg-emerald-50 text-emerald-700':item.status==='na'?'border-slate-200 bg-slate-100 text-slate-600':'border-amber-200 bg-amber-50 text-amber-800'}`}>
                <option value="pending">Pending</option><option value="completed">Completed</option><option value="na">N/A</option>
              </select>
            </div>)}</div>
          </WorkflowDisclosure>
        </section>)}
      </div>

      {(hasContentPlan||hasAdsPlan)&&<div className="grid gap-5 xl:grid-cols-2">
        {hasContentPlan&&<section className={`${cardClass} p-5`}>
          <WorkflowDisclosure title="Monthly content deliverables" summary={`${draft.contentMetrics?.completed??0}/${draft.contentMetrics?.planned??0} complete`} defaultOpen>
          <p className="mt-1 text-sm text-slate-500">Compare planned content with verified completions.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-sm">Planned<input type="number" min="0" value={draft.contentMetrics?.planned??0} onChange={event=>updateField('contentMetrics','planned',event.target.value)} className={inputClass}/></label>
            <label className="text-sm">Completed<input type="number" min="0" value={draft.contentMetrics?.completed??0} onChange={event=>updateField('contentMetrics','completed',event.target.value)} className={inputClass}/></label>
          </div>
          <label className="mt-3 block text-sm">Remarks<textarea rows={3} value={draft.contentMetrics?.remarks||''} onChange={event=>updateField('contentMetrics','remarks',event.target.value)} className={inputClass}/></label>
          </WorkflowDisclosure>
        </section>}
        {hasAdsPlan&&<section className={`${cardClass} p-5 ${!adsInScope?'opacity-75':''}`}>
          <WorkflowDisclosure title="Meta Ads results" summary={!adsInScope?'N/A — out of scope':`${money(draft.adsMetrics?.spend)} · ${draft.adsMetrics?.leads||0} leads`}>
          <p className="mt-1 text-sm text-slate-500">{adsInScope?'Record monthly spend, lead volume and best creative.':'Meta Ads are excluded from this client’s package.'}</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <label className="text-sm">Spend (₹)<input type="number" min="0" step="0.01" disabled={!adsInScope} value={draft.adsMetrics?.spend??0} onChange={event=>updateField('adsMetrics','spend',event.target.value)} className={inputClass}/></label>
            <label className="text-sm">Leads<input type="number" min="0" step="1" disabled={!adsInScope} value={draft.adsMetrics?.leads??0} onChange={event=>updateField('adsMetrics','leads',event.target.value)} className={inputClass}/></label>
            <div className="text-sm">CPL<div className={`${inputClass} bg-slate-50 text-slate-600`}>{Number(draft.adsMetrics?.leads)>0?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(draft.adsMetrics?.spend||0)/Number(draft.adsMetrics.leads)):'—'}</div></div>
          </div>
          <label className="mt-3 block text-sm">Best creative<input disabled={!adsInScope} value={draft.adsMetrics?.bestCreative||''} onChange={event=>updateField('adsMetrics','bestCreative',event.target.value)} className={inputClass}/></label>
          <label className="mt-3 block text-sm">Remarks<textarea rows={2} disabled={!adsInScope} value={draft.adsMetrics?.remarks||''} onChange={event=>updateField('adsMetrics','remarks',event.target.value)} className={inputClass}/></label>
          </WorkflowDisclosure>
        </section>}
      </div>}

      {hasReportingPlan&&<section className={`${cardClass} p-5`}>
        <WorkflowDisclosure title="Monthly performance report" summary={draft.performance?.achievements?'Notes added':'Add report notes'}>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[['achievements','Key achievements'],['issues','Issues / challenges'],['nextPriorities','Next month priorities']].map(([key,label])=><label key={key} className="text-sm">{label}<textarea rows={4} value={draft.performance?.[key]||''} onChange={event=>updateField('performance',key,event.target.value)} className={inputClass}/></label>)}
        </div>
        </WorkflowDisclosure>
      </section>}

      {hasFinalReviewPlan&&<section className={`${cardClass} p-5`}>
        <WorkflowDisclosure title="Final client review" summary={reviewComplete?'Reviewed':'Pending'}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><p className="text-sm text-slate-500">All checklist items must be completed or marked N/A before admin review.</p>
                <p className="mt-2 text-xs text-slate-500">Prepared by {labelOf(draft.finalReview?.preparedBy)}{reviewComplete?` · Reviewed by ${labelOf(draft.finalReview?.reviewedBy)} on ${new Date(draft.finalReview.reviewedAt).toLocaleDateString()}`:''}</p>
              </div>
              {isAdmin&&<button type="button" disabled={busy||(!reviewComplete&&pendingItems>0)} onClick={()=>save({...draft,finalReview:{...draft.finalReview,reviewed:!reviewComplete}})} className={`${buttonClass} ${reviewComplete?'border border-slate-300 text-slate-700':'bg-emerald-600 text-white'} disabled:opacity-50`}><CheckCircle2 size={16}/>{reviewComplete?'Reopen review':'Mark reviewed'}</button>}
            </div>
            <label className="mt-4 block text-sm">Additional remarks<textarea rows={3} value={draft.finalReview?.additionalRemarks||''} onChange={event=>updateField('finalReview','additionalRemarks',event.target.value)} className={inputClass}/></label>
        </WorkflowDisclosure>
      </section>}
    </div>}
  </div>;
}

export function ReportsPage({workflows}){
  const summaries=workflows.map(workflow=>{
    const items=workflow.items||[];
    const checklistCompleted=items.filter(item=>item.status==='completed').length;
    const checklistPending=items.filter(item=>item.status==='pending').length;
    const na=items.filter(item=>item.status==='na').length;
    const applicable=items.length-na;
    const deliverablePlanned=deliverableDefinitions.reduce((total,item)=>total+(Number(workflow.deliverables?.[item.key]?.planned)||0),0);
    const deliverableCompleted=deliverableDefinitions.reduce((total,item)=>total+(Number(workflow.deliverables?.[item.key]?.completed)||0),0);
    const hasMonthlyDeliverables=deliverablePlanned>0||deliverableCompleted>0;
    const completed=hasMonthlyDeliverables?deliverableCompleted:checklistCompleted;
    const pending=Math.max(0,deliverablePlanned-deliverableCompleted)+checklistPending;
    return {
      workflow,
      completed,
      pending,
      na,
      progress:deliverablePlanned?Math.min(100,Math.round(deliverableCompleted/deliverablePlanned*100)):hasMonthlyDeliverables?0:applicable?Math.round(checklistCompleted/applicable*100):0,
      deliverablePlanned,
      contentPlanned:workflow.contentMetrics?.planned||0,
      contentCompleted:workflow.contentMetrics?.completed||0,
      adsSpend:workflow.adsMetrics?.spend||0,
      leads:workflow.adsMetrics?.leads||0,
      cpl:workflow.adsMetrics?.costPerLead
    };
  });
  const exportCsv=()=>{
    const rows=[['Business name','Client name','Contact number','Delivery day','Reporting month','Account manager','Deliverables complete (%)',...deliverableDefinitions.flatMap(item=>[`${item.label} planned`,`${item.label} completed`]),'Pending deliverables','Quotation URL','Content planned','Content completed','N/A checklist items','Meta Ads spend (INR)','Leads','Cost per lead (INR)','Key achievements','Issues','Next priorities','Final review','Reviewed on'],...summaries.map(summary=>{
      const {workflow}=summary;
      return [
        workflow.client?.companyName||'',
        workflow.client?.contactPerson||'',
        workflow.client?.phone||'',
        ordinalDay(workflow.client?.workflow?.deliveryDay),
        workflow.reportingMonth,
        labelOf(workflow.accountManager),
        summary.progress,
        ...deliverableDefinitions.flatMap(item=>[
          workflow.deliverables?.[item.key]?.planned??0,
          workflow.deliverables?.[item.key]?.completed??0
        ]),
        summary.pending,
        workflow.client?.workflow?.quotationUrl||'',
        summary.contentPlanned,
        summary.contentCompleted,
        summary.na,
        summary.adsSpend,
        summary.leads,
        summary.cpl??'',
        workflow.performance?.achievements||'',
        workflow.performance?.issues||'',
        workflow.performance?.nextPriorities||'',
        workflow.finalReview?.reviewedAt?'Reviewed':'Pending',
        workflow.finalReview?.reviewedAt?new Date(workflow.finalReview.reviewedAt).toISOString().slice(0,10):''
      ];
    })];
    const csv=rows.map(row=>row.map(value=>`"${String(value??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='worktrack-monthly-marketing-report.csv';
    link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const completedItems=summaries.reduce((sum,summary)=>sum+summary.completed,0);
  const pendingItems=summaries.reduce((sum,summary)=>sum+summary.pending,0);
  const reportable=summaries.length;
  const avgProgress=reportable?Math.round(summaries.reduce((sum,summary)=>sum+summary.progress,0)/reportable):0;
  const awaitingReview=summaries.filter(summary=>!summary.workflow.finalReview?.reviewedAt).length;
  return <div className="space-y-5">
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Stat title="Monthly workflows" value={reportable} icon="clients" caption="Client reporting cycles"/>
      <Stat title="Average completion" value={`${avgProgress}%`} icon="projects" caption="Across planned deliverables"/>
      <Stat title="Completed deliverables" value={completedItems} icon="completed" caption="Verified monthly work"/>
      <Stat title="Awaiting review" value={awaitingReview} icon="open" caption={`${pendingItems} deliverables or checklist items pending`}/>
    </div>
    <section className={`${cardClass} p-5`}>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4"><div><h2 className="font-bold text-lg">Monthly client reports</h2><p className="text-sm text-slate-500">Review delivery, ad results, performance notes and final approval.</p></div><button onClick={exportCsv} disabled={!summaries.length} className={`${buttonClass} bg-indigo-600 text-white disabled:opacity-50`}><Download size={16}/>Download CSV</button></div>
      {summaries.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{['Client / month','Account manager','Deliverables','Content','Meta Ads','Final review'].map(title=><th key={title} className="px-3 py-3 text-left font-medium whitespace-nowrap">{title}</th>)}</tr></thead><tbody>{summaries.map(summary=>{
        const workflow=summary.workflow;
        return <tr key={workflow._id} className="border-t">
          <td className="px-3 py-3"><p className="font-medium">{workflow.client?.companyName||'—'}</p><p className="text-xs text-slate-500">{workflow.reportingMonth}</p></td>
          <td className="px-3 py-3">{labelOf(workflow.accountManager)}</td>
          <td className="px-3 py-3 min-w-36"><Progress value={summary.progress}/><p className="mt-1 text-xs text-slate-500">{summary.completed} done · {summary.pending} pending</p></td>
          <td className="px-3 py-3 whitespace-nowrap">{summary.contentCompleted} / {summary.contentPlanned}</td>
          <td className="px-3 py-3 whitespace-nowrap">{workflow.scope?.metaAds===false?'N/A':`${money(summary.adsSpend)} · ${summary.leads} leads`}{workflow.scope?.metaAds!==false&&<p className="text-xs text-slate-500">CPL {summary.cpl===undefined?'—':money(summary.cpl)}</p>}</td>
          <td className="px-3 py-3"><Status value={workflow.finalReview?.reviewedAt?'Reviewed':'Pending'}/></td>
        </tr>;
      })}</tbody></table></div>:<EmptyState message="No monthly workflows to report yet."/>}
    </section>
  </div>;
}

export function SettingsPage({user,onUpdated}){
  const [name,setName]=useState(user?.name||'');
  const [currentPassword,setCurrentPassword]=useState('');
  const [newPassword,setNewPassword]=useState('');
  const [confirmPassword,setConfirmPassword]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(event){
    event.preventDefault();
    setError('');
    if(newPassword&&newPassword!==confirmPassword){setError('New passwords do not match.');return}
    setBusy(true);
    try{
      const response=await api.patch('/auth/me',{name,currentPassword:currentPassword||undefined,newPassword:newPassword||undefined});
      onUpdated(response.data);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }catch(err){setError(err.response?.data?.message||'Unable to update account settings.')}
    finally{setBusy(false)}
  }
  return <section className={`${cardClass} p-5 max-w-2xl`}>
    <h2 className="font-bold text-lg mb-1">Account settings</h2><p className="text-sm text-slate-500 mb-5">Update your profile and password.</p>
    <form onSubmit={submit} className="space-y-4">
      <label className="block"><span className="text-sm font-medium">Name</span><input required value={name} onChange={event=>setName(event.target.value)} className={inputClass}/></label>
      <label className="block"><span className="text-sm font-medium">Email</span><input disabled value={user?.email||''} className={`${inputClass} bg-slate-50 text-slate-500`}/></label>
      <div className="border-t pt-4"><h3 className="font-semibold mb-3">Change password</h3>
        <label className="block mb-3"><span className="text-sm font-medium">Current password</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)} className={inputClass}/></label>
        <label className="block mb-3"><span className="text-sm font-medium">New password (8+ characters)</span><input type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={event=>setNewPassword(event.target.value)} className={inputClass}/></label>
        <label className="block"><span className="text-sm font-medium">Confirm new password</span><input type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)} className={inputClass}/></label>
      </div>
      {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="bg-indigo-600 disabled:opacity-60 text-white rounded-xl px-5 py-2.5 font-medium">{busy?'Saving…':'Save settings'}</button>
    </form>
  </section>;
}

export function Toast({message,onClose}){
  if(!message)return null;
  return <div role="status" className="fixed bottom-5 right-5 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl z-[60] flex items-center gap-3">{message}<button aria-label="Dismiss" onClick={onClose}><X size={15}/></button></div>;
}
