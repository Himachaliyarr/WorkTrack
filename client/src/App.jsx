import React,{useCallback,useEffect,useRef,useState} from 'react';
import {BarChart3,Bell,CalendarDays,CheckCircle2,ClipboardCheck,CheckSquare,ChevronDown,FolderKanban,Layers,LayoutDashboard,LogOut,Menu,Moon,Search,Settings,Sun,Users,UserRound,X} from 'lucide-react';
import api from './api';
import {AuthPage,Dashboard,ManagementPage,MonthlyWorkflowPage,RecordForm,ReportsPage,SettingsPage,Toast} from './Management';

const navigation=[
  ['Dashboard',LayoutDashboard],
  ['Clients',Users],
  ['Employees',UserRound],
  ['Plans',Layers],
  ['Projects',FolderKanban],
  ['Monthly Workflow',ClipboardCheck],
  ['Reports',BarChart3],
  ['Settings',Settings]
];

function storedUser(){
  try{return JSON.parse(localStorage.getItem('user')||'null')}catch{return null}
}

function App(){
  const [token,setToken]=useState(localStorage.getItem('token'));
  const [user,setUser]=useState(storedUser);
  const [theme,setTheme]=useState(()=>localStorage.getItem('worktrack-theme')==='dark'?'dark':'light');
  const [section,setSection]=useState('Dashboard');
  const [search,setSearch]=useState('');
  const [searchOpen,setSearchOpen]=useState(false);
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [mobile,setMobile]=useState(false);
  const [loading,setLoading]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState('');
  const [toast,setToast]=useState('');
  const [dialog,setDialog]=useState(null);
  const [workflowTarget,setWorkflowTarget]=useState(null);
  const [dashboard,setDashboard]=useState(null);
  const [records,setRecords]=useState({clients:[],employees:[],plans:[],projects:[],tasks:[],workflows:[]});
  const syncing=useRef(false);
  const isAdmin=user?.role==='admin';

  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    localStorage.setItem('worktrack-theme',theme);
  },[theme]);

  const logout=useCallback(()=>{
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setLoaded(false);
    setDashboard(null);
    setRecords({clients:[],employees:[],plans:[],projects:[],tasks:[],workflows:[]});
  },[]);

  const notify=message=>setToast(message);
  const searchTerm=search.trim().toLowerCase();
  const searchableRecords=[
    ...records.clients.filter(client=>client.active!==false).map(record=>({record,section:'Clients',type:'Client',title:record.companyName,detail:record.contactPerson||record.email||'Client',searchText:[record.companyName,record.contactPerson,record.email,record.phone].join(' ')})),
    ...records.projects.map(record=>({record,section:'Projects',type:'Project',title:record.title,detail:record.client?.companyName||'Project',searchText:[record.title,record.client?.companyName,record.plan?.name,record.description,record.status].join(' ')})),
    ...records.plans.map(record=>({record,section:'Plans',type:'Plan',title:record.name,detail:record.description||'Plan',searchText:[record.name,record.description,(record.features||[]).join(' ')].join(' ')})),
    ...records.employees.map(record=>({record,section:'Employees',type:'Employee',title:record.name,detail:record.email,searchText:[record.name,record.email].join(' ')})),
    ...records.workflows.map(record=>({record,section:'Monthly Workflow',type:'Workflow',title:`${record.client?.companyName||'Client'} · ${record.reportingMonth}`,detail:'Monthly checklist',searchText:[record.client?.companyName,record.reportingMonth].join(' ')}))
  ];
  const searchResults=searchTerm?searchableRecords.filter(item=>`${item.type} ${item.searchText}`.toLowerCase().includes(searchTerm)).slice(0,8):[];
  const today=new Date();
  today.setHours(0,0,0,0);
  const workflowReminders=records.workflows.map(workflow=>{
    const [year,month]=workflow.reportingMonth.split('-').map(Number);
    const dueDate=new Date(year,month,0);
    dueDate.setHours(0,0,0,0);
    const daysUntil=Math.round((dueDate-today)/86400000);
    const pending=(workflow.items||[]).filter(item=>item.status==='pending').length;
    return {...workflow,daysUntil,pending,needsReview:!workflow.finalReview?.reviewedAt};
  }).filter(workflow=>workflow.daysUntil<=7&&(workflow.pending>0||workflow.needsReview)).sort((a,b)=>a.daysUntil-b.daysUntil);

  const refresh=useCallback(async()=>{
    setLoading(true);
    setError('');
    try{
      const requests=[
        api.get('/dashboard'),
        api.get('/clients'),
        api.get('/plans'),
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/workflows'),
        isAdmin?api.get('/users'):Promise.resolve({data:[]})
      ];
      const [dashboardResponse,clients,plans,projects,tasks,workflows,employees]=await Promise.all(requests);
      setDashboard(dashboardResponse.data);
      setRecords({clients:clients.data,plans:plans.data,projects:projects.data,tasks:tasks.data,workflows:workflows.data,employees:employees.data});
      setLoaded(true);
    }catch(err){
      if(err.response?.status===401)logout();
      const message=err.response?.data?.message||'Unable to load project data. Check that the API server is running.';
      setError(message);
      throw err;
    }finally{
      setLoading(false);
    }
  },[isAdmin,logout]);

  useEffect(()=>{
    if(!token)return undefined;
    const sync=async()=>{
      if(document.visibilityState==='hidden'||syncing.current)return;
      syncing.current=true;
      try{await refresh()}
      catch(err){setError(err.response?.data?.message||'Unable to refresh data automatically. Retrying soon.')}
      finally{syncing.current=false}
    };
    sync();
    const interval=window.setInterval(sync,30_000);
    document.addEventListener('visibilitychange',sync);
    return ()=>{
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange',sync);
    };
  },[token,refresh]);

  const onLogin=result=>{
    localStorage.setItem('token',result.token);
    localStorage.setItem('user',JSON.stringify(result.user));
    setUser(result.user);
    setToken(result.token);
  };

  async function saveRecord(type,record,values){
    try{
      const endpoint=type==='employees'?'/users':`/${type}`;
      if(record?._id)await api.patch(`${endpoint}/${record._id}`,values);
      else await api.post(endpoint,values);
      setDialog(null);
      notify(`${type==='employees'?'Employee':type.slice(0,-1)} ${record?'updated':'created'}`);
      await refresh();
    }catch(err){
      notify(err.response?.data?.message||'Unable to save changes');
    }
  }

  async function removeRecord(type,record){
    if(!window.confirm(`Delete "${record.title||record.companyName||record.name}"? This cannot be undone.`))return;
    try{
      await api.delete(`/${type}/${record._id}`);
      notify('Record deleted');
      await refresh();
    }catch(err){
      notify(err.response?.data?.message||'Unable to delete record');
    }
  }

  async function toggleEmployee(employee){
    try{
      await api.patch(`/users/${employee._id}`,{active:!employee.active});
      notify(employee.active?'Employee deactivated':'Employee activated');
      await refresh();
    }catch(err){
      notify(err.response?.data?.message||'Unable to update employee');
    }
  }

  async function archiveClient(client){
    const active=client.active!==false;
    if(active&&!window.confirm(`Archive "${client.companyName}"? Its projects, tasks, and history will be kept.`))return;
    try{
      await api.patch(`/clients/${client._id}`,{
        companyName:client.companyName,
        contactPerson:client.contactPerson,
        email:client.email,
        phone:client.phone,
        notes:client.notes,
        active:!active
      });
      notify(active?'Client archived':'Client restored');
      await refresh();
    }catch(err){
      notify(err.response?.data?.message||'Unable to update client');
    }
  }

  async function quickStatusUpdate(task,status){
    try{
      const changes={status,message:`Status changed to ${status}`};
      if(status==='completed')changes.progress=100;
      else if(task.status==='completed')changes.progress=0;
      await api.patch(`/tasks/${task._id}`,changes);
      notify('Task status updated');
      await refresh();
    }catch(err){
      notify(err.response?.data?.message||'Unable to update task status');
    }
  }

  async function createWorkflow(client,reportingMonth){
    try{
      await api.post('/workflows',{client,reportingMonth});
      notify('Monthly checklist created');
      await refresh();
    }catch(err){
      notify(err.response?.data?.message||'Unable to create monthly checklist');
    }
  }

  async function saveWorkflow(workflow,values){
    try{
      const response=await api.patch(`/workflows/${workflow._id}`,values);
      notify('Monthly workflow saved');
      await refresh();
      return response.data;
    }catch(err){
      notify(err.response?.data?.message||'Unable to save monthly workflow');
      throw err;
    }
  }

  function openSearchResult(result){
    setSection(result.section);
    if(result.type==='Workflow'){
      setWorkflowTarget({client:result.record.client?._id||result.record.client,reportingMonth:result.record.reportingMonth});
      setSearch('');
    }else setSearch(result.title);
    setSearchOpen(false);
  }

  function content(){
    if(section==='Dashboard')return <Dashboard data={dashboard} clients={records.clients} projects={records.projects} tasks={records.tasks} search={search} isAdmin={isAdmin} user={user} onAddClient={()=>setDialog({type:'clients'})} onOpenSection={setSection} onQuickStatus={quickStatusUpdate}/>;
    if(section==='Monthly Workflow')return <MonthlyWorkflowPage records={records.workflows} clients={records.clients} projects={records.projects} isAdmin={isAdmin} user={user} search={search} targetWorkflow={workflowTarget} onCreate={createWorkflow} onSave={saveWorkflow}/>;
    if(section==='Reports')return <ReportsPage workflows={records.workflows}/>;
    if(section==='Settings')return <SettingsPage user={user} onUpdated={updated=>{
      setUser(updated);
      localStorage.setItem('user',JSON.stringify(updated));
      notify('Account settings updated');
    }}/>;
    const typeMap={Clients:'clients',Employees:'employees',Plans:'plans',Projects:'projects'};
    const type=typeMap[section];
    if(!type)return null;
    return <ManagementPage
      type={type}
      records={records[type]}
      clients={records.clients}
      employees={records.employees}
      plans={records.plans}
      projects={records.projects}
      search={search}
      isAdmin={isAdmin}
      user={user}
      onCreate={()=>setDialog({type})}
      onEdit={record=>setDialog({type,record})}
      onDelete={record=>removeRecord(type,record)}
      onArchiveClient={archiveClient}
      onQuickStatus={quickStatusUpdate}
      onToggleEmployee={toggleEmployee}
      onViewUpdates={async task=>{
        try{
          const response=await api.get(`/tasks/${task._id}/updates`);
          setDialog({type:'updates',task,updates:response.data});
        }catch(err){
          notify(err.response?.data?.message||'Unable to load task activity');
        }
      }}
    />;
  }

  if(!token)return <><AuthPage onLogin={onLogin}/><ThemeToggle theme={theme} onToggle={()=>setTheme(theme==='dark'?'light':'dark')} className="fixed right-4 top-4 z-50"/></>;

  return <div className="min-h-screen flex bg-slate-50 text-slate-900">
    {mobile&&<button aria-label="Close menu" onClick={()=>setMobile(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"/>}
    <aside className={`${mobile?'fixed z-40 inset-y-0 left-0':'hidden'} lg:flex lg:fixed lg:inset-y-0 lg:left-0 w-[240px] shrink-0 bg-[#111b32] text-slate-300 flex-col min-h-screen overflow-y-auto`}>
      <div className="px-6 py-7 flex items-center gap-3"><div className="rounded-xl bg-indigo-500 p-2"><CheckCircle2 className="text-white"/></div><div><div className="text-white text-xl font-bold">WorkTrack</div><div className="text-[10px] tracking-wide">Manage · Track · Deliver</div></div></div>
      <nav className="px-3 space-y-1">
        {navigation.filter(([name])=>name!=='Employees'||isAdmin).map(([name,Icon])=><button key={name} onClick={()=>{setSection(name);setMobile(false);setSearch('');setSearchOpen(false)}} className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${section===name?'bg-indigo-600 text-white':'hover:bg-white/5'}`}><Icon size={18}/>{name}</button>)}
      </nav>
      <div className="mt-auto">
        <div className="mx-4 mb-5 p-4 rounded-2xl border border-white/10 bg-white/5"><p className="text-white font-medium text-sm">{user?.name}</p><p className="text-xs capitalize mt-1">{user?.role}</p></div>
        <button onClick={logout} className="w-full px-6 py-5 border-t border-white/10 flex gap-3 items-center text-sm hover:text-white"><LogOut size={18}/>Sign out</button>
      </div>
    </aside>
    <main className="min-w-0 flex-1 lg:ml-[240px]">
      <header className="bg-white border-b border-slate-200 min-h-[76px] px-4 md:px-8 flex items-center justify-between gap-3 sticky top-0 z-20">
        <button aria-label="Open menu" className="lg:hidden" onClick={()=>setMobile(true)}><Menu/></button>
        <div className="relative flex-1 max-w-xl" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setSearchOpen(false)}}>
          <div className="flex items-center gap-3 bg-slate-100 rounded-xl px-3 py-2.5">
            <Search size={18} className="shrink-0 text-slate-500"/>
            <input value={search} onFocus={()=>setSearchOpen(Boolean(search.trim()))} onChange={event=>{setSearch(event.target.value);setSearchOpen(true)}} onKeyDown={event=>{if(event.key==='Escape')setSearchOpen(false);if(event.key==='Enter'&&searchResults[0])openSearchResult(searchResults[0])}} placeholder="Search clients, projects, workflows..." className="bg-transparent outline-none text-sm w-full"/>
            {search&&<button aria-label="Clear search" onClick={()=>{setSearch('');setSearchOpen(false)}}><X size={15} className="text-slate-500"/></button>}
          </div>
          {searchOpen&&searchTerm&&<div role="listbox" aria-label="Global search results" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
            {searchResults.length?searchResults.map(result=><button key={`${result.type}-${result.record._id}`} role="option" aria-selected="false" onClick={()=>openSearchResult(result)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-indigo-50">
              <span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-900">{result.title}</span><span className="block truncate text-xs text-slate-500">{result.detail}</span></span>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{result.type}</span>
            </button>):<p className="px-3 py-4 text-sm text-slate-500">No matching records.</p>}
          </div>}
        </div>
        <div className="relative">
          <button aria-label={`Monthly workflow reminders${workflowReminders.length?`, ${workflowReminders.length} due or overdue`:''}`} aria-expanded={notificationsOpen} onClick={()=>setNotificationsOpen(!notificationsOpen)} className="relative rounded-xl p-2.5 text-slate-600 hover:bg-slate-100">
            <Bell size={19}/>
            {workflowReminders.length>0&&<span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">{workflowReminders.length>9?'9+':workflowReminders.length}</span>}
          </button>
          {notificationsOpen&&<div role="dialog" aria-label="Monthly workflow reminders" className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
            <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-sm">Monthly workflow reminders</h2><span className="text-xs text-slate-500">{workflowReminders.length} due soon</span></div>
            {workflowReminders.length?workflowReminders.slice(0,6).map(workflow=><button key={workflow._id} onClick={()=>{setSection('Monthly Workflow');setWorkflowTarget({client:workflow.client?._id||workflow.client,reportingMonth:workflow.reportingMonth});setSearch('');setSearchOpen(false);setNotificationsOpen(false)}} className="block w-full border-t py-2.5 text-left">
              <span className="block truncate text-sm font-medium">{workflow.client?.companyName||'Client'} · {workflow.reportingMonth}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{workflow.daysUntil<0?`Overdue by ${Math.abs(workflow.daysUntil)} ${Math.abs(workflow.daysUntil)===1?'day':'days'}`:workflow.daysUntil===0?'Due today':workflow.daysUntil===1?'Due tomorrow':`Due in ${workflow.daysUntil} days`} · {workflow.pending?`${workflow.pending} checklist items pending`:'Final review pending'}</span>
            </button>):<p className="border-t py-4 text-center text-sm text-slate-500">No upcoming or overdue workflows.</p>}
          </div>}
        </div>
        <ThemeToggle theme={theme} onToggle={()=>setTheme(theme==='dark'?'light':'dark')}/>
        <button onClick={()=>setSection('Settings')} className="flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-full bg-indigo-950 text-white flex items-center justify-center font-semibold">{user?.name?.slice(0,2).toUpperCase()||'U'}</div>
          <div className="hidden sm:block"><div className="text-sm font-semibold">{user?.name}</div><div className="text-xs text-slate-500 capitalize">{user?.role}</div></div><ChevronDown size={16}/>
        </button>
      </header>
      <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div><h1 className="text-2xl md:text-3xl font-bold tracking-tight">{section==='Dashboard'?`Welcome back, ${user?.name?.trim().split(/\s+/)[0]||'there'}!`:section}</h1><p className="text-slate-500 mt-1">{section==='Dashboard'?"Here's what's happening with your projects today.":section==='Monthly Workflow'?'Run each client’s monthly marketing checklist and final review.':`Manage ${section.toLowerCase()} using your project data.`}</p></div>
          <div className="flex items-center gap-2 bg-white border rounded-xl px-3 py-2 text-sm text-slate-600"><CalendarDays size={17}/>{new Date().toLocaleDateString(undefined,{weekday:'short',day:'2-digit',month:'short',year:'numeric'})}</div>
        </div>
        {error&&<div role="alert" className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 flex justify-between items-center"><span>{error}</span><button onClick={()=>refresh().catch(()=>{})} className="underline font-medium">Retry</button></div>}
        {loading&&!loaded?<div className="bg-white rounded-2xl border p-10 text-center text-slate-500">Loading your data…</div>:content()}
      </div>
    </main>
    {dialog&&<RecordDialog dialog={dialog} isAdmin={isAdmin} onClose={()=>setDialog(null)} onSave={saveRecord} clients={records.clients} plans={records.plans} projects={records.projects} employees={records.employees}/>}
    <Toast message={toast} onClose={()=>setToast('')}/>
  </div>;
}

function ThemeToggle({theme,onToggle,className=''}){
  const isDark=theme==='dark';
  const Icon=isDark?Sun:Moon;
  return <button type="button" aria-label={`Switch to ${isDark?'light':'dark'} theme`} title={`Switch to ${isDark?'light':'dark'} theme`} onClick={onToggle} className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 ${className}`}>
    <Icon size={19}/>
  </button>;
}

function RecordDialog({dialog,isAdmin,onClose,onSave,clients,plans,projects,employees}){
  if(dialog.type==='updates')return <div className="fixed inset-0 bg-slate-950/50 z-50 grid place-items-center p-4"><div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-xl"><div className="flex justify-between items-center mb-5"><h2 className="text-xl font-bold">Task activity · {dialog.task.title}</h2><button aria-label="Close" onClick={onClose}><X/></button></div>{dialog.updates.length?dialog.updates.map(update=><div key={update._id} className="border-t py-3"><p className="font-medium">{update.employee?.name||'Team member'}{update.status?` · ${update.status}`:''}</p>{update.message&&<p className="text-sm text-slate-600 mt-1">{update.message}</p>}<p className="text-xs text-slate-400 mt-1">{new Date(update.createdAt).toLocaleString()}</p></div>):<p className="text-sm text-slate-500">No activity recorded for this task yet.</p>}<button onClick={onClose} className="mt-4 border rounded-xl px-4 py-2">Close</button></div></div>;
  return <RecordForm key={`${dialog.type}-${dialog.record?._id||'new'}`} type={dialog.type} record={dialog.record} isAdmin={isAdmin} onClose={onClose} onSave={values=>onSave(dialog.type,dialog.record,values)} clients={clients} plans={plans} projects={projects} employees={employees}/>;
}

export default App;
