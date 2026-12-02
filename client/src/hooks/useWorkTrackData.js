import {useCallback,useEffect,useRef,useState} from 'react';
import api from '../api';

const emptyRecords={clients:[],employees:[],plans:[],projects:[],tasks:[],workflows:[]};

export default function useWorkTrackData({token,isAdmin,onUnauthorized}){
  const [loading,setLoading]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState('');
  const [dashboard,setDashboard]=useState(null);
  const [records,setRecords]=useState(emptyRecords);
  const syncing=useRef(false);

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
    }catch(error){
      if(error.response?.status===401)onUnauthorized();
      const message=error.response?.data?.message||'Unable to load project data. Check that the API server is running.';
      setError(message);
      throw error;
    }finally{
      setLoading(false);
    }
  },[isAdmin,onUnauthorized]);

  useEffect(()=>{
    if(!token){
      setLoaded(false);
      setDashboard(null);
      setRecords(emptyRecords);
      setError('');
      return undefined;
    }

    const sync=async()=>{
      if(document.visibilityState==='hidden'||syncing.current)return;
      syncing.current=true;
      try{await refresh()}
      catch(error){setError(error.response?.data?.message||'Unable to refresh data automatically. Retrying soon.')}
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

  return {dashboard,records,loading,loaded,error,refresh};
}
