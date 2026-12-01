import React,{useState} from 'react';
import {Activity,CheckCircle2,Clock3,Download,Edit2,Plus,Trash2,X} from 'lucide-react';
import api from './api';

const cardClass='bg-white rounded-2xl border border-slate-200';
const buttonClass='inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium';
const inputClass='mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-indigo-100';

function idOf(value){return value&&typeof value==='object'?value._id:value}
function labelOf(value){return value&&typeof value==='object'?value.name||value.companyName||value.title:'—'}
function money(value){return new Intl.NumberFormat(undefined,{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(value)||0)}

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

export function Dashboard({data,clients,projects,tasks,search,isAdmin,onAddClient,onOpenSection}){
  const completed=tasks.filter(task=>task.status==='completed').length;
  const outstanding=tasks.length-completed;
  const activeProjects=projects.filter(project=>project.status==='active').length;
  const query=search.trim().toLowerCase();
  const summaries=clients.map(client=>{
    const clientProjects=projects.filter(project=>String(idOf(project.client))===String(client._id));
    const projectIds=clientProjects.map(project=>String(project._id));
    const clientTasks=tasks.filter(task=>projectIds.includes(String(idOf(task.project))));
    const progress=clientTasks.length?Math.round(clientTasks.reduce((sum,task)=>sum+(task.progress||0),0)/clientTasks.length):0;
    return {client,clientProjects,clientTasks,progress};
  }).filter(item=>!query||JSON.stringify(item).toLowerCase().includes(query)).slice(0,6);
  const taskList=(data?.taskList||[]).filter(task=>!query||JSON.stringify(task).toLowerCase().includes(query));
  const updates=data?.updates||[];
  return <>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
      <Stat title="Clients" value={clients.length} icon="clients" caption="Active client records"/>
      <Stat title="Active projects" value={activeProjects} icon="projects" caption={`${projects.length} total projects`}/>
      <Stat title="Completed tasks" value={completed} icon="completed" caption={`${tasks.length} total tasks`}/>
      <Stat title="Open tasks" value={outstanding} icon="open" caption="Not yet completed"/>
    </div>
    <div className="grid grid-cols-1 2xl:grid-cols-[1.6fr_1fr] gap-5">
      <div className="space-y-5">
        <section className={`${cardClass} p-5`}>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4"><div><h2 className="font-bold text-lg">Client progress</h2><p className="text-sm text-slate-500">Progress is calculated from recorded task completion.</p></div>{isAdmin&&<button onClick={onAddClient} className={`${buttonClass} bg-indigo-600 text-white`}><Plus size={16}/>Add client</button>}</div>
          {summaries.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{['Client','Projects','Tasks','Progress','Status'].map(title=><th key={title} className="px-3 py-3 text-left font-medium">{title}</th>)}</tr></thead><tbody>{summaries.map(({client,clientProjects,clientTasks,progress})=><tr key={client._id} className="border-t"><td className="px-3 py-3 font-semibold">{client.companyName}</td><td className="px-3 py-3">{clientProjects.length}</td><td className="px-3 py-3">{clientTasks.length}</td><td className="px-3 py-3 min-w-32"><Progress value={progress}/></td><td className="px-3 py-3"><Status value={client.active===false?'Inactive':'Active'}/></td></tr>)}</tbody></table></div>:<EmptyState message={query?'No clients match your search.':'No clients yet. Add a client to get started.'}/>}
          {clients.length>6&&<button onClick={()=>onOpenSection('Clients')} className="mt-4 text-indigo-600 text-sm font-medium">View all clients</button>}
        </section>
        <section className={`${cardClass} p-5`}>
          <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-lg">Task status</h2><span className="text-sm text-slate-500">{tasks.length} tasks</span></div>
          <div className="space-y-4">
            {[['Completed',completed,'bg-emerald-500'],['In progress',tasks.filter(task=>task.status==='in-progress').length,'bg-indigo-500'],['Pending',tasks.filter(task=>task.status==='pending').length,'bg-amber-500']].map(([label,count,color])=><div key={label}><div className="flex justify-between text-sm mb-1"><span>{label}</span><span className="text-slate-500">{count}</span></div><div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${color}`} style={{width:`${tasks.length?Math.round(count/tasks.length*100):0}%`}}/></div></div>)}
          </div>
        </section>
      </div>
      <div className="space-y-5">
        <section className={`${cardClass} p-5`}><h2 className="font-bold text-lg flex items-center gap-2 mb-4"><Activity className="text-indigo-600"/>Recent activity</h2>{updates.length?<div className="space-y-4">{updates.slice(0,6).map(update=><div key={update._id} className="border-b last:border-0 pb-3 last:pb-0"><p className="text-sm font-medium">{update.employee?.name||'Team member'}{update.status?` · ${update.status}`:''}</p><p className="text-sm text-slate-600 mt-1">{update.message||update.task?.title||'Task updated'}</p><p className="text-xs text-slate-400 mt-1">{new Date(update.createdAt).toLocaleString()}</p></div>)}</div>:<EmptyState message="Task updates will appear here."/ >}</section>
        <section className={`${cardClass} p-5`}><h2 className="font-bold text-lg flex items-center gap-2 mb-4"><Clock3 className="text-indigo-600"/>Upcoming tasks</h2>{taskList.length?<div className="space-y-3">{taskList.slice(0,6).map(task=><div key={task._id} className="border-b last:border-0 pb-3 last:pb-0"><p className="font-medium text-sm">{task.title}</p><p className="text-xs text-slate-500 mt-1">{task.project?.client?.companyName||task.project?.title||'Project'} · {task.dueDate?new Date(task.dueDate).toLocaleDateString():'No due date'}</p><Status value={task.status}/></div>)}</div>:<EmptyState message={query?'No tasks match your search.':'No open tasks.'}/>}</section>
      </div>
    </div>
  </>;
}

function Stat({title,value,icon,caption}){
  const icons={clients:'C',projects:'P',completed:'✓',open:'…'};
  return <div className={`${cardClass} p-5`}><div className="flex justify-between items-start"><div><p className="text-sm text-slate-500">{title}</p><p className="text-3xl font-bold mt-2">{value}</p><p className="text-xs text-slate-500 mt-2">{caption}</p></div><span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">{icons[icon]}</span></div></div>;
}

function Progress({value}){return <div><div className="text-xs mb-1">{value}%</div><div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-indigo-500" style={{width:`${Math.max(0,Math.min(100,value))}%`}}/></div></div>}
function Status({value}){const complete=value==='completed'||value==='Active';const color=complete?'bg-emerald-100 text-emerald-700':value==='Inactive'?'bg-slate-100 text-slate-600':'bg-amber-100 text-amber-800';return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{value||'pending'}</span>}
function EmptyState({message}){return <p className="py-6 text-center text-sm text-slate-500">{message}</p>}

const columns={
  clients:['Client','Contact','Email','Phone','Status'],
  employees:['Employee','Email','Status'],
  plans:['Plan','Price','Features','Description'],
  projects:['Project','Client','Plan','Status','Deadline'],
  tasks:['Task','Project','Assignee','Status','Progress','Due date']
};
const headings={clients:'Clients',employees:'Employees',plans:'Plans',projects:'Projects',tasks:'Tasks'};

export function ManagementPage({type,records,clients,employees,plans,projects,search,isAdmin,user,onCreate,onEdit,onDelete,onToggleEmployee,onViewUpdates}){
  const query=search.trim().toLowerCase();
  const filtered=records.filter(record=>!query||JSON.stringify(record).toLowerCase().includes(query));
  const canCreate=isAdmin;
  const rowCells=record=>{
    if(type==='clients')return [record.companyName,record.contactPerson||'—',record.email||'—',record.phone||'—',<Status key="status" value={record.active===false?'Inactive':'Active'}/>];
    if(type==='employees')return [record.name,record.email,<Status key="status" value={record.active?'Active':'Inactive'}/>];
    if(type==='plans')return [record.name,money(record.price),(record.features||[]).join(', ')||'—',record.description||'—'];
    if(type==='projects')return [record.title,labelOf(record.client),labelOf(record.plan),<Status key="status" value={record.status}/>,record.deadline?new Date(record.deadline).toLocaleDateString():'—'];
    return [record.title,labelOf(record.project),labelOf(record.assignedTo),<Status key="status" value={record.status}/>,<Progress key="progress" value={record.progress||0}/>,record.dueDate?new Date(record.dueDate).toLocaleDateString():'—'];
  };
  return <section className={`${cardClass} p-5`}>
    <div className="flex flex-wrap justify-between items-center gap-3 mb-5"><div><h2 className="font-bold text-lg">{headings[type]}</h2><p className="text-sm text-slate-500">{filtered.length} {filtered.length===1?'record':'records'}</p></div>{canCreate&&<button onClick={onCreate} className={`${buttonClass} bg-indigo-600 text-white`}><Plus size={16}/>{type==='employees'?'Add employee':`Add ${type.slice(0,-1)}`}</button>}</div>
    {filtered.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{columns[type].map(column=><th key={column} className="px-3 py-3 text-left font-medium whitespace-nowrap">{column}</th>)}<th className="px-3 py-3 text-right font-medium">Actions</th></tr></thead><tbody>{filtered.map(record=>{
      const owned=type==='tasks'&&String(idOf(record.assignedTo))===String(user?.id);
      const editable=isAdmin||(type==='tasks'&&owned);
      return <tr key={record._id} className="border-t align-middle">{rowCells(record).map((cell,index)=><td key={index} className="px-3 py-3">{cell}</td>)}<td className="px-3 py-3"><div className="flex justify-end gap-2">
        {type==='tasks'&&(isAdmin||owned)&&<button aria-label={`View ${record.title} activity`} onClick={()=>onViewUpdates(record)} className="border rounded-lg px-2.5 py-1.5 text-xs">Activity</button>}
        {editable&&<button aria-label={`Edit ${record.title||record.companyName||record.name}`} onClick={()=>onEdit(record)} className="border rounded-lg p-2 text-slate-600 hover:text-indigo-600"><Edit2 size={15}/></button>}
        {type==='employees'&&isAdmin&&<button onClick={()=>onToggleEmployee(record)} className="border rounded-lg px-2.5 py-1.5 text-xs">{record.active?'Deactivate':'Activate'}</button>}
        {isAdmin&&type!=='employees'&&<button aria-label={`Delete ${record.title||record.companyName||record.name}`} onClick={()=>onDelete(record)} className="border rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={15}/></button>}
      </div></td></tr>;
    })}</tbody></table></div>:<EmptyState message={query?`No ${headings[type].toLowerCase()} match your search.`:`No ${headings[type].toLowerCase()} yet.`}/>}
  </section>;
}

const fieldSets={
  clients:[
    {key:'companyName',label:'Company name',required:true},
    {key:'contactPerson',label:'Contact person'},
    {key:'email',label:'Email',type:'email'},
    {key:'phone',label:'Phone'},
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
    {key:'features',label:'Features (comma separated)',type:'textarea'}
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
    const value=record?.[field.key];
    if(field.type==='checkbox')return [field.key,value??true];
    if(field.type==='date')return [field.key,toInputDate(value)];
    if(field.key==='features')return [field.key,Array.isArray(value)?value.join(', '):value||''];
    if(field.type==='select')return [field.key,idOf(value)||field.options?.[0]||''];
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
    if(type==='plans')payload.features=String(values.features||'').split(',').map(item=>item.trim()).filter(Boolean);
    ['price','progress'].forEach(key=>{if(payload[key]!==undefined&&payload[key]!=='')payload[key]=Number(payload[key])});
    ['startDate','deadline','dueDate'].forEach(key=>{if(payload[key]==='')payload[key]=null});
    try{await onSave(payload)}finally{setBusy(false)}
  }
  const options={clients,plans,projects,employees:employees.filter(employee=>employee.active)};
  return <div className="fixed inset-0 bg-slate-950/50 z-50 grid place-items-center p-4 overflow-y-auto"><form onSubmit={submit} className="bg-white w-full max-w-xl rounded-2xl p-6 shadow-xl my-auto">
    <div className="flex justify-between items-center mb-5"><h2 className="text-xl font-bold">{record?(isTaskUpdate?'Update assigned task':`Edit ${type.slice(0,-1)}`):`Add ${type==='employees'?'employee':type.slice(0,-1)}`}</h2><button type="button" aria-label="Close" onClick={onClose}><X/></button></div>
    <div className="grid sm:grid-cols-2 gap-3">{fields.map(field=><label key={field.key} className={`block ${field.type==='textarea'?'sm:col-span-2':''}`}>
      {field.type!=='checkbox'&&<span className="text-sm font-medium">{field.label}</span>}
      {field.type==='select'?<select required={field.required} value={values[field.key]||''} onChange={event=>setValues({...values,[field.key]:event.target.value})} className={inputClass}>
        {field.optionKey&&field.key!=='plan'&&field.key!=='assignedTo'&&<option value="">Select…</option>}
        {(field.key==='plan'||field.key==='assignedTo')&&<option value="">None</option>}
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

export function ReportsPage({dashboard,projects,tasks}){
  const exportCsv=()=>{
    const rows=[['Task','Project','Client','Assignee','Status','Progress','Due date'],...tasks.map(task=>[
      task.title,
      labelOf(task.project),
      task.project?.client?.companyName||'',
      labelOf(task.assignedTo),
      task.status,
      task.progress??0,
      task.dueDate?new Date(task.dueDate).toISOString().slice(0,10):''
    ])];
    const csv=rows.map(row=>row.map(value=>`"${String(value??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='worktrack-task-report.csv';
    link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const completed=tasks.filter(task=>task.status==='completed').length;
  const open=tasks.length-completed;
  return <div className="space-y-5">
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Stat title="Clients" value={dashboard?.clients??0} icon="clients" caption="Current records"/>
      <Stat title="Projects" value={projects.length} icon="projects" caption="All project statuses"/>
      <Stat title="Completed tasks" value={completed} icon="completed" caption="Marked complete"/>
      <Stat title="Open tasks" value={open} icon="open" caption="Pending or in progress"/>
    </div>
    <section className={`${cardClass} p-5`}>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4"><div><h2 className="font-bold text-lg">Task report</h2><p className="text-sm text-slate-500">Export current task and progress data as CSV.</p></div><button onClick={exportCsv} className={`${buttonClass} bg-indigo-600 text-white`}><Download size={16}/>Download CSV</button></div>
      {tasks.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50"><tr>{['Task','Project','Client','Assignee','Status','Progress'].map(title=><th key={title} className="text-left px-3 py-3">{title}</th>)}</tr></thead><tbody>{tasks.map(task=><tr key={task._id} className="border-t"><td className="px-3 py-3 font-medium">{task.title}</td><td className="px-3 py-3">{labelOf(task.project)}</td><td className="px-3 py-3">{task.project?.client?.companyName||'—'}</td><td className="px-3 py-3">{labelOf(task.assignedTo)}</td><td className="px-3 py-3"><Status value={task.status}/></td><td className="px-3 py-3 min-w-28"><Progress value={task.progress||0}/></td></tr>)}</tbody></table></div>:<EmptyState message="No task records to report yet."/>}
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
