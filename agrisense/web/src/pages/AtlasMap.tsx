import {useEffect,useRef} from 'react';
import {useTranslation} from 'react-i18next';
import L from 'leaflet';
import type {Shapes,Placed} from './atlasData';

type Props={shapes:Shapes; selected:string; onSelect:(s:string)=>void; point?:{lat:number;lon:number};
 counts:Map<string,number>; coverage:Set<string>; observations:Placed[]};
const palette=['#c0d3bd','#f8cc78','#ef9253','#ce533a'];

export function AtlasMap({shapes,selected,onSelect,point,counts,coverage,observations}:Props) {
  const {t}=useTranslation();
  const container=useRef<HTMLDivElement>(null), map=useRef<L.Map|null>(null);
  const layers=useRef(new Map<string,L.Polygon>());
  const selectRef=useRef(onSelect);
  useEffect(()=>{selectRef.current=onSelect},[onSelect]);
  useEffect(()=>{
    if(!container.current)return;
    const m=L.map(container.current,{zoomControl:false,minZoom:2,maxZoom:18,scrollWheelZoom:false});
    map.current=m;
    L.control.zoom({position:'topright'}).addTo(m);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Natural Earth',
      maxZoom:19,className:'atlas-basemap'}).addTo(m);
    m.fitBounds([[7,68],[36,97]],{animate:false});
    L.geoJSON(shapes,{onEachFeature:(f,layer)=>{
      layers.current.set(f.properties.code,layer as L.Polygon);
      const name=document.createElement('span');name.textContent=f.properties.name;
      layer.bindTooltip(name,{sticky:true});layer.on('click',()=>selectRef.current(f.properties.code));
    }}).addTo(m);
    const observer=new ResizeObserver(()=>m.invalidateSize({pan:false}));
    observer.observe(container.current);
    return ()=>{observer.disconnect();m.remove();map.current=null;layers.current.clear()};
  },[shapes]);
  useEffect(()=>{
    for(const [id,layer] of layers.current){
      const n=counts.get(id)||0;
      layer.setStyle({fillColor:palette[n===0?0:n<5?1:n<15?2:3],fillOpacity:n?.67:.27,
        color:selected===id?'#123e38':coverage.has(id)?'#477483':'#788f7c',weight:selected===id?3:1.2,
        dashArray:coverage.has(id)&&selected!==id?'5 3':undefined});
    }
  },[counts,coverage,selected,shapes]);
  useEffect(()=>{
    const m=map.current;if(!m)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const area=layers.current.get(selected);
    const target=area?.getBounds() ?? L.latLngBounds([7,68],[36,97]);
    m.stop();
    if(reduced)m.fitBounds(target,{padding:[28,28],maxZoom:10,animate:false});
    else m.flyToBounds(target,{padding:[28,28],maxZoom:10,duration:.95});
  },[selected,shapes]);
  useEffect(()=>{
    const m=map.current;if(!m)return;
    const group=L.layerGroup().addTo(m);
    const cells=new Map<string,{lat:number;lon:number;count:number;region?:string;labels:Set<string>}>();
    for(const r of observations){
      const lat=Math.round(r.lat*100)/100,lon=Math.round(r.lon*100)/100,key=lat+','+lon;
      const cell=cells.get(key)??{lat,lon,count:0,region:r.region,labels:new Set<string>()};
      cell.count+=r.count;cell.labels.add(r.crop+' · '+r.disease);cells.set(key,cell);
    }
    for(const c of cells.values()){
      const marker=L.circleMarker([c.lat,c.lon],{radius:Math.min(18,5+2*Math.log2(c.count)),color:'#8e3524',fillColor:'#e37540',fillOpacity:.88,weight:2}).addTo(group);
      const content=document.createElement('span');content.textContent=c.count+' · '+[...c.labels].join(', ');
      marker.bindPopup(content);marker.on('click',()=>{if(c.region)selectRef.current(c.region)});
    }
    if(point)L.marker([point.lat,point.lon],{interactive:false,icon:L.divIcon({className:'atlas-location',iconSize:[16,16],iconAnchor:[8,8]})}).addTo(group);
    return ()=>{group.remove()};
  },[observations,point,shapes]);
  return <div className="atlas-chart"><div className="atlas-canvas" ref={container} aria-label={t('nav.heatmap')}/>
    {point && <button className="atlas-center" onClick={()=>map.current?.setView([point.lat,point.lon],10,
      {animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches})}>⌖ {t('field.location')}</button>}</div>;
}
