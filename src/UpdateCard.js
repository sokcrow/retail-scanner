import React,{useEffect,useRef,useState} from "react";
import {Alert,AppState,Linking,Platform,Pressable,StyleSheet,Text,View} from "react-native";
import * as Application from "expo-application";
import * as FileSystem from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";
const {cleanReleaseNotes}=require("./release-notes.cjs");
const {shouldNotify}=require("./update-notice.cjs");

const REPO="sokcrow/retail-scanner";
const API="https://api.github.com/repos/"+REPO+"/releases/latest";
const PACKAGE="com.sokcrow.retailscanner";
const APK_NAME="retail-scanner.apk";
const CHECK_INTERVAL=5*60*1000;
let lastNotice=null; // Compartido entre montajes de Inicio durante esta sesión.

export function releaseCandidate(release,installedCode){
 const tag=release?.tag_name;
 const m=typeof tag==="string"&&/^v(\d+\.\d+\.\d+)-build-(\d+)$/.exec(tag);
 if(!m||release.draft||release.prerelease)throw new Error("La versión publicada no tiene un formato compatible.");
 const build=Number(m[2]),code=build+1;
 if(!Number.isSafeInteger(code)||code<2||!Number.isSafeInteger(installedCode)||installedCode<1)throw new Error("No se pudo identificar la versión instalada.");
 if(code<=installedCode)return null;
 const url="https://github.com/"+REPO+"/releases/download/"+tag+"/"+APK_NAME;
 const asset=release.assets?.find(x=>x.name===APK_NAME&&x.browser_download_url===url&&x.state==="uploaded");
 if(!asset||!Number.isSafeInteger(asset.size)||asset.size<=0)throw new Error("La actualización todavía no tiene un APK disponible.");
 return {version:m[1],build,code,url,size:asset.size,notes:cleanReleaseNotes(release.body)};
}

export default function UpdateCard({beforeInstall}){
 const installed=Number(Application.nativeBuildVersion),version=Application.nativeApplicationVersion||"—";
 const [candidate,setCandidate]=useState(null),[status,setStatus]=useState("Sin comprobar"),[busy,setBusy]=useState(false);
 const [progress,setProgress]=useState(null),[local,setLocal]=useState(null),[installHelp,setInstallHelp]=useState(false);
 const active=useRef(false),live=useRef(true),controller=useRef(null);
 const file=useRef(null),checkRef=useRef(null);
 function notify(next){
  const now=Date.now();
  if(!live.current||AppState.currentState==="background"||AppState.currentState==="inactive"||!shouldNotify(lastNotice,next.code,now))return;
  lastNotice={code:next.code,time:now};
  const summary=next.notes.slice(0,4).map(line=>"• "+line).join("\n");
  const details="Versión "+next.version+" ALFA disponible ("+(next.size/1048576).toFixed(1)+" MB)."+(summary?"\n\nQué cambió:\n"+summary:"")+"\n\nPuedes actualizar ahora o continuar trabajando.";
  Alert.alert("Nueva actualización disponible",details,[{text:"Más tarde",style:"cancel"},{text:"Actualizar ahora",onPress:()=>download(next)}],{cancelable:true});
 }
 async function check(automatic=false){
  if(active.current||Platform.OS!=="android")return;
  active.current=true;setBusy(true);setStatus("Buscando actualizaciones…");
  const abort=new AbortController();controller.current=abort;const timeout=setTimeout(()=>abort.abort(),10000);
  try{
   const response=await fetch(API,{headers:{Accept:"application/vnd.github+json"},signal:abort.signal});
   if(!response.ok)throw new Error("GitHub respondió "+response.status+".");
   const next=releaseCandidate(await response.json(),installed);
   if(!live.current)return;
   setCandidate(next);setStatus(next?"Nueva versión disponible":"Estás al día");
   if(file.current?.code!==next?.code){setLocal(null);setInstallHelp(false);}
   if(next)notify(next);
  }catch(e){if(live.current){setStatus(automatic?"Sin conexión o consulta no disponible":"No se pudo comprobar: "+e.message);}}
  finally{clearTimeout(timeout);controller.current=null;active.current=false;if(live.current)setBusy(false);}
 }
 checkRef.current=check;
 useEffect(()=>{
  live.current=true;checkRef.current(true);
  const sub=AppState.addEventListener("change",state=>{if(state==="active")checkRef.current(true);});
  const interval=setInterval(()=>{if(AppState.currentState==="active")checkRef.current(true);},CHECK_INTERVAL);
  return()=>{live.current=false;controller.current?.abort();clearInterval(interval);sub.remove();};
 },[]);
 async function settings(){
  try{await IntentLauncher.startActivityAsync("android.settings.MANAGE_UNKNOWN_APP_SOURCES",{data:"package:"+PACKAGE});}
  catch{Alert.alert("Permiso de instalación","Abre Ajustes de Android > Aplicaciones > Acceso especial > Instalar apps desconocidas y permite Retail Scanner.");}
 }
 async function install(uri){
  if(beforeInstall)await beforeInstall();
  const contentUri=await FileSystem.getContentUriAsync(uri);
  setStatus("Confirma la instalación en Android. Si la cancelas, puedes reintentar.");
  setInstallHelp(true);
  await IntentLauncher.startActivityAsync("android.intent.action.VIEW",{data:contentUri,type:"application/vnd.android.package-archive",flags:1});
 }
 async function download(target){
  if(!live.current||active.current||!target)return;
  active.current=true;setBusy(true);setProgress(null);
  let uri=null;
  try{
   if(!FileSystem.cacheDirectory)throw new Error("Almacenamiento no disponible.");
   uri=FileSystem.cacheDirectory+"retail-scanner-update-"+target.code+".apk";
   const info=await FileSystem.getInfoAsync(uri);
   if(!(local?.code===target.code&&info.exists&&info.size===target.size)){
    await FileSystem.deleteAsync(uri,{idempotent:true});setStatus("Descargando actualización…");setInstallHelp(false);
    const task=FileSystem.createDownloadResumable(target.url,uri,{},p=>{
     if(live.current&&p.totalBytesExpectedToWrite>0)setProgress(Math.min(100,Math.round(p.totalBytesWritten/p.totalBytesExpectedToWrite*100)));
    });
    const result=await task.downloadAsync();
    const downloaded=await FileSystem.getInfoAsync(uri);
    if(!result||result.status!==200||!downloaded.exists||downloaded.size!==target.size){await FileSystem.deleteAsync(uri,{idempotent:true});throw new Error("La descarga no se completó correctamente.");}
   }
   file.current={code:target.code,uri};setLocal(file.current);setProgress(100);
   await install(uri);
  }catch(e){if(live.current){setStatus("No se pudo completar: "+e.message);if(file.current?.code===target.code)setInstallHelp(true);}}
  finally{active.current=false;if(live.current){setBusy(false);setProgress(null);}}
 }
 function confirm(){Alert.alert("Actualizar Retail Scanner","Se descargará la versión "+candidate.version+" ("+(candidate.size/1048576).toFixed(1)+" MB). Android pedirá confirmar la instalación. No desinstales la aplicación actual.",[{text:"Cancelar",style:"cancel"},{text:"Continuar",onPress:()=>download(candidate)}]);}
 if(Platform.OS!=="android")return null;
 return <View style={s.card}>
  <Text style={s.title}>Actualizaciones del sistema</Text>
  <Text style={s.muted}>Versión instalada: {version}</Text>
  <Text style={candidate?s.green:s.muted}>{status}</Text>
  {!!candidate&&<><Text style={s.label}>Disponible: {candidate.version}</Text><Text style={s.muted}>{(candidate.size/1048576).toFixed(1)} MB · GitHub Releases</Text><Text style={s.label}>Qué cambió</Text>{candidate.notes.length?candidate.notes.map((line,i)=><Text key={i} style={s.notes}>• {line}</Text>):<Text style={s.muted}>No hay notas de cambios disponibles para esta versión.</Text>}</>}
  {progress!==null&&<><View style={s.track}><View style={[s.fill,{width:progress+"%"}]}/></View><Text style={s.muted}>{progress}%</Text></>}
  <Pressable accessibilityRole="button" disabled={busy} onPress={()=>check(false)} style={[s.secondary,busy&&s.disabled]}><Text style={s.label}>Buscar actualizaciones</Text></Pressable>
  {!!candidate&&<Pressable accessibilityRole="button" disabled={busy} onPress={confirm} style={[s.primary,busy&&s.disabled]}><Text style={s.white}>{local?.code===candidate.code?"Instalar actualización":"Descargar e instalar"}</Text></Pressable>}
  {installHelp&&<><Text style={s.muted}>Si Android bloqueó la instalación, habilita el permiso para Retail Scanner y vuelve a pulsar Instalar actualización.</Text><Pressable accessibilityRole="button" disabled={busy} onPress={settings} style={s.secondary}><Text style={s.label}>Permiso de instalación</Text></Pressable></>}
  <Pressable accessibilityRole="link" onPress={()=>Linking.openURL("https://github.com/"+REPO+"/releases/latest").catch(()=>{})}><Text style={s.link}>Ver versiones en GitHub</Text></Pressable>
  <Text style={s.muted}>Internet solo para buscar o descargar versiones. Tus datos permanecen en el teléfono.</Text>
 </View>;
}
const s=StyleSheet.create({
 card:{backgroundColor:"#fff",borderRadius:16,borderWidth:1,borderColor:"#E5E7EB",padding:16,marginBottom:12,gap:8},
 title:{fontSize:19,fontWeight:"800",color:"#111827"},label:{fontWeight:"800",color:"#111827"},
 muted:{color:"#6B7280",fontSize:13,lineHeight:19},green:{color:"#15803D",fontWeight:"800"},
 notes:{fontSize:13,lineHeight:19,color:"#374151"},primary:{padding:14,borderRadius:12,backgroundColor:"#111827",alignItems:"center"},
 secondary:{padding:12,borderRadius:12,borderWidth:1,borderColor:"#D1D5DB",alignItems:"center"},white:{color:"#fff",fontWeight:"800"},
 disabled:{opacity:0.5},link:{color:"#2563EB",fontWeight:"700",paddingVertical:5},track:{height:7,borderRadius:8,backgroundColor:"#E5E7EB",overflow:"hidden"},fill:{height:7,backgroundColor:"#15803D"}
});
