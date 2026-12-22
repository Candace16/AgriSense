import type {FeatureCollection, Feature, Polygon, MultiPolygon, Position} from 'geojson';

export type Region = Feature<Polygon | MultiPolygon, {name:string; code:string}>;
export type Shapes = FeatureCollection<Polygon | MultiPolygon, Region['properties']>;
export type Article = {title:string; source:string; url:string; published:string; mentions:string[]};
export type News = {region:string; state:'current'|'stale'|'unavailable'; checked:string|null; articles:Article[]};
export type Observation = {date:string; lat:number; lon:number; count:number; crop:string; disease:string; personal?:boolean};
export type Placed = Observation & {region:string | undefined};
export type Scan = {date:string; lat:number|null; lon:number|null; class_id:string|null; summary:string; status:string};
export const DAY = 86400000;

function insideRing(lon:number,lat:number,ring:Position[]) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i], [xj,yj]=ring[j];
    if ((yi>lat)!==(yj>lat) && lon < (xj-xi)*(lat-yi)/(yj-yi)+xi) inside=!inside;
  }
  return inside;
}
export function spatialIndex(shapes:Shapes) {
  return shapes.features.flatMap(feature=>{
    const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
    return polygons.map(rings=>{
      let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
      for(const [x,y] of rings[0]) {west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,y);north=Math.max(north,y);}
      return {code:feature.properties.code,rings,west,east,south,north};
    });
  });
}
export function regionAt(index:ReturnType<typeof spatialIndex>,lat:number,lon:number) {
  return index.find(p=>lon>=p.west && lon<=p.east && lat>=p.south && lat<=p.north &&
    insideRing(lon,lat,p.rings[0]) && !p.rings.slice(1).some(h=>insideRing(lon,lat,h)))?.code;
}
export function recentScans(scans:Scan[],now:number):Observation[] {
  return scans.flatMap(s=>{
    const when=Date.parse(s.date);
    if(s.status!=='success' || !s.class_id || s.class_id.endsWith('___healthy') || s.lat===null || s.lon===null ||
       !(when>=now-90*DAY && when<=now))return [];
    const [crop,disease]=s.class_id.split('___');
    return [{date:s.date,lat:s.lat,lon:s.lon,count:1,crop:crop.replaceAll('_',' '),disease:(disease||s.summary).replaceAll('_',' '),personal:true}];
  });
}
export function weeks(items:{date:string;count:number}[], now:number) {
  const today=Math.floor(now/DAY);
  const bins=[0,0,0,0];
  for (const item of items){
    const age=today-Math.floor(Date.parse(item.date)/DAY);
    if(age>=0 && age<28)bins[3-Math.floor(age/7)]+=item.count;
  }
  return bins;
}
export function mergeNews(country:Article[], local:Article[], selected:string) {
  const unique=new Map<string,Article>();
  for(const a of [...country.filter(a=>selected==='IN'||a.mentions.includes(selected)),...local]){
    unique.set(a.source.toLowerCase()+'|'+a.title.toLowerCase().trim(),a);
  }
  return [...unique.values()].sort((a,b)=>b.published.localeCompare(a.published));
}
