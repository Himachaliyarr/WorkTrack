import {Moon,Sun} from 'lucide-react';

export default function ThemeToggle({theme,onToggle,className=''}){
  const isDark=theme==='dark';
  const Icon=isDark?Sun:Moon;
  return <button type="button" aria-label={`Switch to ${isDark?'light':'dark'} theme`} title={`Switch to ${isDark?'light':'dark'} theme`} onClick={onToggle} className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 ${className}`}>
    <Icon size={19}/>
  </button>;
}
