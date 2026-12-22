import {useEffect,useState} from 'react';
import {API_BASE_URL} from '../api/realApi';

type Result<T> = {key:string;data?:T;error:boolean;at?:number};
export function useAtlasFeed<T>(path:string | null, interval:number, owner?:string) {
  const key=JSON.stringify([path,owner]);
  const [result,setResult]=useState<Result<T>>({key,error:false});
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    if (!path)return;
    let active=true, timer:ReturnType<typeof setTimeout>;
    const controller=new AbortController();
    async function read(){
      const request=new AbortController();
      const abort=()=>request.abort();
      controller.signal.addEventListener('abort',abort);
      const timeout=setTimeout(abort,20000);
      try{
        const response=await fetch(API_BASE_URL+path,{signal:request.signal,credentials:'include',cache:'no-cache',
          headers:owner?{'X-CropDet-Account':owner}:{}});
        if (!response.ok) {
          if(owner && [401,409].includes(response.status))window.dispatchEvent(new Event('cropdet-session-change'));
          throw Error(String(response.status));
        }
        const data:T=await response.json();
        if(active)setResult({key,data,error:false,at:Date.now()});
      }catch{
        if(active)setResult(prev=>({...(prev.key===key?prev:{}),key,error:true}));
      }finally{
        clearTimeout(timeout);
        controller.signal.removeEventListener('abort',abort);
        if(active)timer=setTimeout(read,interval);
      }
    }
    void read();
    return ()=>{active=false;controller.abort();clearTimeout(timer)};
  },[path,key,owner,interval,retry]);
  return {...(result.key===key?result:{data:undefined,error:false,at:undefined}),retry:()=>setRetry(n=>n+1)};
}
