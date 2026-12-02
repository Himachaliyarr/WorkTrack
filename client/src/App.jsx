import React,{useCallback,useEffect,useState} from 'react';
import {BarChart3,CalendarDays,CheckCircle2,CheckSquare,ChevronDown,FolderKanban,Layers,LayoutDashboard,LogOut,Menu,Search,Settings,Users,UserRound,X} from 'lucide-react';
import api from './api';
import {AuthPage,Dashboard,ManagementPage,RecordForm,ReportsPage,SettingsPage,Toast} from './Management';

const navigation=[
  ['Dashboard',LayoutDashboard],
  ['Clients',Users],
  ['Employees',UserRound],
  ['Plans',Layers],
  ['Projects',FolderKanban],
  ['Tasks',CheckSquare],
  ['Reports',BarChart3],
  ['Settings',Settings]
];

function storedUser(){
  try{return JSON.parse(localStorage.getItem('user')||'null')}catch{return null}
}

function App(){
  const [token,setToken]=useState(localStorage.getItem('token'));
  const [user,setUser]=useState(storedUser);
  const [section,setSection]=useState('Dashboard');
  const [search,setSearch]=useState('');
  const [mobile,setMobile]=useState(false);
  const [loading,setLoading]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState('');
  const [toast,setToast]=useState('');
  const [dialog,setDialog]=useState(null);
  const [dashboard,setDashboard]=useState(null);
  const [records,setRecords]=useState({clients:[],employees:[],plans:[],projects:[],tasks:[]});
  const isAdmin=user?.role==='admin';

  const logout=useCallback(()=>{
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setLoaded(false);
    setDashboard(null);
    setRecords({clients:[],employees:[],plans:[],projects:[],tasks:[]});
  },[]);

  const notify=message=>setToast(message);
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
        isAdmin?api.get('/users'):Promise.resolve({data:[]})
      ];
      const [dashboardResponse,clients,plans,projects,tasks,employees]=await Promise.all(requests);
      setDashboard(dashboardResponse.data);
      setRecords({clients:clients.data,plans:plans.data,projects:projects.data,tasks:tasks.data,employees:employees.data});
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
    if(token)refresh().catch(()=>{});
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

  function content(){
    if(section==='Dashboard')return <Dashboard data={dashboard} clients={records.clients} projects={records.projects} tasks={records.tasks} search={search} isAdmin={isAdmin} onAddClient={()=>setDialog({type:'clients'})} onOpenSection={setSection}/>;
    if(section==='Reports')return <ReportsPage dashboard={dashboard} projects={records.projects} tasks={records.tasks}/>;
    if(section==='Settings')return <SettingsPage user={user} onUpdated={updated=>{
      setUser(updated);
      localStorage.setItem('user',JSON.stringify(updated));
      notify('Account settings updated');
    }}/>;
    const typeMap={Clients:'clients',Employees:'employees',Plans:'plans',Projects:'projects',Tasks:'tasks'};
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

  if(!token)return <AuthPage onLogin={onLogin}/>;

  return <div className="min-h-screen flex bg-slate-50 text-slate-900">
    {mobile&&<button aria-label="Close menu" onClick={()=>setMobile(false)} className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"/>}
    <aside className={`${mobile?'fixed z-40 inset-y-0 left-0':'hidden'} lg:flex lg:static w-[240px] shrink-0 bg-[#111b32] text-slate-300 flex-col min-h-screen`}>
      <div className="px-6 py-7 flex items-center gap-3"><div className="rounded-xl bg-indigo-500 p-2"><CheckCircle2 className="text-white"/></div><div><div className="text-white text-xl font-bold">WorkTrack</div><div className="text-[10px] tracking-wide">Manage · Track · Deliver</div></div></div>
      <nav className="px-3 space-y-1">
        {navigation.filter(([name])=>name!=='Employees'||isAdmin).map(([name,Icon])=><button key={name} onClick={()=>{setSection(name);setMobile(false);setSearch('')}} className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${section===name?'bg-indigo-600 text-white':'hover:bg-white/5'}`}><Icon size={18}/>{name}</button>)}
      </nav>
      <div className="mt-auto">
        <div className="mx-4 mb-5 p-4 rounded-2xl border border-white/10 bg-white/5"><p className="text-white font-medium text-sm">{user?.name}</p><p className="text-xs capitalize mt-1">{user?.role}</p></div>
        <button onClick={logout} className="w-full px-6 py-5 border-t border-white/10 flex gap-3 items-center text-sm hover:text-white"><LogOut size={18}/>Sign out</button>
      </div>
    </aside>
    <main className="min-w-0 flex-1">
      <header className="bg-white border-b border-slate-200 min-h-[76px] px-4 md:px-8 flex items-center justify-between gap-3 sticky top-0 z-20">
        <button aria-label="Open menu" className="lg:hidden" onClick={()=>setMobile(true)}><Menu/></button>
        <div className="flex items-center gap-3 bg-slate-100 rounded-xl px-3 py-2.5 max-w-xl flex-1"><Search size={18} className="text-slate-500"/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search clients, projects, tasks..." className="bg-transparent outline-none text-sm w-full"/></div>
        <button onClick={()=>setSection('Settings')} className="flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-full bg-indigo-950 text-white flex items-center justify-center font-semibold">{user?.name?.slice(0,2).toUpperCase()||'U'}</div>
          <div className="hidden sm:block"><div className="text-sm font-semibold">{user?.name}</div><div className="text-xs text-slate-500 capitalize">{user?.role}</div></div><ChevronDown size={16}/>
        </button>
      </header>
      <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div><h1 className="text-2xl md:text-3xl font-bold tracking-tight">{section==='Dashboard'?`Welcome back, ${user?.name?.trim().split(/\s+/)[0]||'there'}!`:section}</h1><p className="text-slate-500 mt-1">{section==='Dashboard'?"Here's what's happening with your projects today.":`Manage ${section.toLowerCase()} using your project data.`}</p></div>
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

function RecordDialog({dialog,isAdmin,onClose,onSave,clients,plans,projects,employees}){
  if(dialog.type==='updates')return <div className="fixed inset-0 bg-slate-950/50 z-50 grid place-items-center p-4"><div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-xl"><div className="flex justify-between items-center mb-5"><h2 className="text-xl font-bold">Task activity · {dialog.task.title}</h2><button aria-label="Close" onClick={onClose}><X/></button></div>{dialog.updates.length?dialog.updates.map(update=><div key={update._id} className="border-t py-3"><p className="font-medium">{update.employee?.name||'Team member'}{update.status?` · ${update.status}`:''}</p>{update.message&&<p className="text-sm text-slate-600 mt-1">{update.message}</p>}<p className="text-xs text-slate-400 mt-1">{new Date(update.createdAt).toLocaleString()}</p></div>):<p className="text-sm text-slate-500">No activity recorded for this task yet.</p>}<button onClick={onClose} className="mt-4 border rounded-xl px-4 py-2">Close</button></div></div>;
  return <RecordForm key={`${dialog.type}-${dialog.record?._id||'new'}`} type={dialog.type} record={dialog.record} isAdmin={isAdmin} onClose={onClose} onSave={values=>onSave(dialog.type,dialog.record,values)} clients={clients} plans={plans} projects={projects} employees={employees}/>;
}

export default App;
