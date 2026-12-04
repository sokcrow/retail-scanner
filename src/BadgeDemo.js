import React,{useEffect,useRef,useState} from "react";
import {Alert,AppState,Linking,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {CameraView,useCameraPermissions} from "expo-camera";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import * as ScreenCapture from "expo-screen-capture";
const {LINEAR_TYPES,productCode,insideFrame,observe}=require("./scanner-rules.cjs");

const KEY="retail_badge_v2",CONSENT="2";
const OPTIONS={keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
const RULES=[
 "Registrar únicamente mi propio gafete de empleado.",
 "Utilizarlo únicamente si no dispongo del gafete físico o en una emergencia autorizada.",
 "No escanear, almacenar ni utilizar gafetes de otros empleados.",
 "No compartir, prestar ni distribuir mi gafete digital.",
 "Respetar el reglamento interno de la empresa.",
 "Reconocer que no sustituye al gafete físico sin autorización de la empresa."
];
function BadgeCapture({onCaptured,onCancel}){
 const [permission,requestPermission]=useCameraPermissions();
 const [size,setSize]=useState({width:0,height:0}),[ready,setReady]=useState(false),[armed,setArmed]=useState(false),[attempt,setAttempt]=useState(0),[message,setMessage]=useState("Encuadra el código de tu gafete y pulsa Escanear.");
 const session=useRef(null),timer=useRef(null);
 function stop(){clearTimeout(timer.current);session.current=null;setArmed(false);}
 useEffect(()=>()=>{clearTimeout(timer.current);session.current=null;},[]);
 function scan(){
  if(!ready||!size.width||session.current)return;
  session.current={deadline:Date.now()+3500,observation:null};setArmed(true);setMessage("Mantén el código dentro del marco…");
  timer.current=setTimeout(()=>{stop();setMessage("No se confirmó la lectura. Enfoca y vuelve a escanear.");},3500);
 }
 function scanned(result){
  const current=session.current,now=Date.now();
  if(!current||now>current.deadline)return;
  const p=productCode(result);
  if(!p||!insideFrame(result,{left:0,top:0,width:size.width,height:size.height}))return;
  current.observation=observe(current.observation,p,now);
  if(current.observation.confirmed){stop();onCaptured(p);}
 }
 return <View style={s.card}>
  <Text style={s.heading}>Escanear mi gafete</Text>
  {!permission?.granted?<><Text style={s.muted}>Permite el acceso a la cámara para registrar tu propio gafete.</Text><Pressable style={s.button} onPress={()=>permission?.canAskAgain===false?Linking.openSettings():requestPermission()}><Text style={s.white}>Permitir cámara</Text></Pressable></>:<>
   <View style={[s.frame,{borderColor:armed?"#4ADE80":"#111827"}]} collapsable={false}>
    <View style={s.preview} collapsable={false} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({width,height});}}>
     <CameraView key={attempt} style={{flex:1,width:"100%",height:"100%"}} facing="back" mode="picture" barcodeScannerSettings={{barcodeTypes:LINEAR_TYPES}} onCameraReady={()=>setReady(true)} onMountError={()=>{stop();setReady(false);setMessage("No se pudo abrir la cámara. Reintenta.");}} onBarcodeScanned={ready?scanned:undefined}/>
    </View>
   </View>
   <Text accessibilityLiveRegion="polite" style={s.muted}>{message}</Text>
   <Pressable accessibilityRole="button" disabled={!ready||armed} style={[s.button,(!ready||armed)&&s.disabled]} onPress={scan}><Text style={s.white}>{armed?"Comprobando…":"Escanear"}</Text></Pressable>
   {!ready&&<Pressable style={[s.button,s.secondary]} onPress={()=>{stop();setReady(false);setAttempt(n=>n+1);}}><Text style={s.dark}>Reintentar cámara</Text></Pressable>}
  </>}
  <Pressable style={[s.button,s.secondary]} onPress={onCancel}><Text style={s.dark}>Cancelar</Text></Pressable>
 </View>;
}
export default function BadgeDigital({onBack,renderBarcode}){
 const [accepted,setAccepted]=useState(false),[checked,setChecked]=useState(false),[registered,setRegistered]=useState(false),[visible,setVisible]=useState(null),[candidate,setCandidate]=useState(null),[scanning,setScanning]=useState(false),[ready,setReady]=useState(false),[protectedScreen,setProtectedScreen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const alive=useRef(true),lock=useRef(false),foreground=useRef(AppState.currentState!=="background"&&AppState.currentState!=="inactive");
 useEffect(()=>{
  alive.current=true;let cancelled=false;const screenKey="retail-badge-digital";
  (async()=>{
   try{
    await ScreenCapture.preventScreenCaptureAsync(screenKey);
    if(cancelled){await ScreenCapture.allowScreenCaptureAsync(screenKey);return;}
    setProtectedScreen(true);
    const raw=await SecureStore.getItemAsync(KEY,OPTIONS);
    if(!cancelled&&raw){const record=JSON.parse(raw);if(record.consent===CONSENT){setAccepted(true);setRegistered(!!record.badge);}}
   }catch{if(!cancelled){setProtectedScreen(false);setError("No se pudo preparar la protección local. Vuelve a abrir el módulo.");}}
   finally{if(!cancelled)setReady(true);}
  })();
  const sub=AppState.addEventListener("change",state=>{
   foreground.current=state==="active";
   if(state!=="active"){setVisible(null);setCandidate(null);setScanning(false);}
  });
  return()=>{cancelled=true;alive.current=false;sub.remove();ScreenCapture.allowScreenCaptureAsync(screenKey).catch(()=>{});};
 },[]);
 async function run(action){
  if(lock.current||!ready||!protectedScreen)return;
  lock.current=true;setBusy(true);setError("");
  try{await action();}catch{if(alive.current)setError("No se pudo completar la operación protegida. Inténtalo de nuevo.");}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 async function authenticate(){
  const enrolled=await LocalAuthentication.getEnrolledLevelAsync();
  if(enrolled===LocalAuthentication.SecurityLevel.NONE){setError("Configura un bloqueo de pantalla en Android para continuar.");return false;}
  const result=await LocalAuthentication.authenticateAsync({promptMessage:"Confirmar Gafete Digital",cancelLabel:"Cancelar",disableDeviceFallback:false,biometricsSecurityLevel:"strong"});
  if(!result.success&&alive.current)setError("Autenticación cancelada o no completada.");
  return result.success&&alive.current&&foreground.current;
 }
 async function save(badge){
  await SecureStore.setItemAsync(KEY,JSON.stringify({consent:CONSENT,badge}),OPTIONS);
  if(alive.current){setAccepted(true);setRegistered(!!badge);setVisible(null);setCandidate(null);setScanning(false);}
 }
 function startCapture(){run(async()=>{if(await authenticate())setScanning(true);});}
 function confirmCapture(){const captured=candidate;if(!captured)return;run(async()=>{if(await authenticate())await save(captured);});}
 function show(){run(async()=>{if(!await authenticate())return;const raw=await SecureStore.getItemAsync(KEY,OPTIONS);const record=raw?JSON.parse(raw):null;if(alive.current&&foreground.current&&record?.consent===CONSENT&&record?.badge)setVisible(record.badge);});}
 function remove(){Alert.alert("Borrar gafete digital","Se eliminará el gafete guardado de este teléfono. Podrás registrar otro después.",[{text:"Cancelar",style:"cancel"},{text:"Borrar",style:"destructive",onPress:()=>run(async()=>{if(!await authenticate())return;await SecureStore.deleteItemAsync(KEY,OPTIONS);if(alive.current){setAccepted(false);setChecked(false);setRegistered(false);setVisible(null);setCandidate(null);setScanning(false);}})}]);}
 const button=(label,action,kind="primary",disabled=false)=><Pressable accessibilityRole="button" disabled={busy||disabled} onPress={action} style={[s.button,kind==="secondary"&&s.secondary,kind==="danger"&&s.danger,(busy||disabled)&&s.disabled]}><Text style={kind==="secondary"?s.dark:s.white}>{label}</Text></Pressable>;
 return <ScrollView contentContainerStyle={s.container}>
 <Pressable accessibilityRole="button" onPress={onBack} style={{paddingVertical:10}}><Text style={s.dark}>← Volver</Text></Pressable>
 <Text style={s.title}>Gafete Digital</Text>
 {!ready?<Text style={s.muted}>Preparando módulo…</Text>:!protectedScreen?<Text style={s.error}>No se pudo activar la protección del módulo.</Text>:!accepted?<View style={s.card}>
  <Text style={s.heading}>Aviso de privacidad y uso responsable</Text>
  {RULES.map((rule,i)=><Text key={i} style={s.text}>{i+1}. {rule}</Text>)}
  <Text style={s.muted}>Tu número y consentimiento se guardan únicamente en el almacenamiento protegido del teléfono. No se envían a servidores. El desbloqueo del dispositivo no acredita tu identidad laboral.</Text>
  <Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={()=>setChecked(v=>!v)} style={s.check}><Text style={s.checkIcon}>{checked?"☑":"☐"}</Text><Text style={[s.text,{flex:1}]}>Declaro haber leído y aceptado las condiciones de uso.</Text></Pressable>
  {button("Estoy de acuerdo",()=>run(()=>save(null)),"primary",!checked)}{button("Cancelar",onBack,"secondary")}
 </View>:scanning?<BadgeCapture onCaptured={p=>{setScanning(false);setCandidate(p);}} onCancel={()=>setScanning(false)}/>:candidate?<View style={s.card}>
  <Text style={s.heading}>Confirma tu número de gafete</Text><Text style={s.number}>{candidate.code}</Text>
  <Text style={s.muted}>Verifica que coincida exactamente con tu gafete físico.</Text>
  {button("Guardar mi gafete",confirmCapture)}{button("Volver a escanear",()=>{setCandidate(null);startCapture();},"secondary")}
 </View>:<View style={s.card}>
  {!registered?<>{button("Escanear mi gafete",startCapture)}</>:visible?<><Text style={s.heading}>Mi gafete</Text>{renderBarcode(visible.code)}{button("Bloquear gafete",()=>setVisible(null),"secondary")}</>:<>{button("Mostrar mi gafete",show)}</>}
  {registered&&button("Borrar gafete digital",remove,"danger")}
 </View>}
 {!!error&&<Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
 </ScrollView>;
}
const s=StyleSheet.create({
 container:{padding:18,paddingBottom:32,gap:12},title:{fontSize:28,fontWeight:"900",color:"#111827"},heading:{fontSize:19,fontWeight:"800",color:"#111827"},card:{backgroundColor:"#fff",borderRadius:16,borderWidth:1,borderColor:"#E5E7EB",padding:16,gap:12},
 text:{fontSize:15,color:"#111827",lineHeight:22},muted:{color:"#4B5563",fontSize:13,lineHeight:20},error:{color:"#B91C1C",fontWeight:"700",lineHeight:20},number:{fontSize:26,fontWeight:"800",color:"#111827",textAlign:"center"},
 check:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8},checkIcon:{fontSize:26,color:"#111827"},
 button:{minHeight:48,borderRadius:12,padding:13,backgroundColor:"#111827",alignItems:"center",justifyContent:"center"},secondary:{backgroundColor:"#E5E7EB"},danger:{backgroundColor:"#B91C1C"},disabled:{opacity:.45},white:{color:"#fff",fontWeight:"800",textAlign:"center"},dark:{color:"#111827",fontWeight:"800",textAlign:"center"},
 frame:{width:"100%",aspectRatio:1.75,borderWidth:5,padding:3,overflow:"hidden"},preview:{flex:1,backgroundColor:"#000",overflow:"hidden"}
});
