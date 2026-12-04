import React,{useEffect,useRef,useState} from "react";
import {Alert,AppState,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import * as ScreenCapture from "expo-screen-capture";

const KEY="retail_badge_demo_v1",CONSENT="1";
const RULES=[
 "Registrar únicamente mi propio gafete de empleado.",
 "Utilizarlo únicamente si no dispongo del gafete físico o en una emergencia autorizada.",
 "No escanear, almacenar ni utilizar gafetes de otros empleados.",
 "No compartir, prestar ni distribuir mi gafete digital.",
 "Respetar el reglamento interno de la empresa.",
 "Reconocer que no sustituye al gafete físico sin autorización de la empresa."
];
export default function BadgeDemo({onBack}){
 const [accepted,setAccepted]=useState(false),[checked,setChecked]=useState(false),[registered,setRegistered]=useState(false),[unlocked,setUnlocked]=useState(false),[ready,setReady]=useState(false),[protectedScreen,setProtectedScreen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const alive=useRef(true),lock=useRef(false),generation=useRef(0),foreground=useRef(AppState.currentState==="active");
 useEffect(()=>{
  alive.current=true;
  const key="retail-badge-demo";
  let cancelled=false;
  (async()=>{
   try{
    await ScreenCapture.preventScreenCaptureAsync(key);
    if(cancelled){await ScreenCapture.allowScreenCaptureAsync(key);return;}
    setProtectedScreen(true);
    const raw=await SecureStore.getItemAsync(KEY);
    if(!cancelled&&raw){
     const data=JSON.parse(raw);
     if(data.consent===CONSENT){setAccepted(true);setRegistered(data.demo===true);}
    }
   }catch{if(!cancelled)setError("No se pudo preparar la protección local. Vuelve a abrir el módulo.");}
   finally{if(!cancelled)setReady(true);}
  })();
  const sub=AppState.addEventListener("change",state=>{
   foreground.current=state==="active";
   if(state!=="active"){generation.current++;setUnlocked(false);}
  });
  return()=>{cancelled=true;alive.current=false;generation.current++;sub.remove();ScreenCapture.allowScreenCaptureAsync(key).catch(()=>{});};
 },[]);
 async function run(action){
  if(lock.current||!ready||!protectedScreen)return;
  lock.current=true;setBusy(true);setError("");
  try{await action();}catch{if(alive.current)setError("No se pudo completar la operación protegida. Inténtalo de nuevo.");}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 }
 async function save(demo){
  await SecureStore.setItemAsync(KEY,JSON.stringify({consent:CONSENT,demo}),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
  if(alive.current){setAccepted(true);setRegistered(demo);setUnlocked(false);}
 }
 async function authenticate(){
  const enrolled=await LocalAuthentication.getEnrolledLevelAsync();
  if(enrolled===LocalAuthentication.SecurityLevel.NONE){setError("Configura un bloqueo de pantalla en Android para continuar.");return false;}
  const result=await LocalAuthentication.authenticateAsync({promptMessage:"Desbloquear Gafete Digital",cancelLabel:"Cancelar",disableDeviceFallback:false,biometricsSecurityLevel:"strong"});
  if(!result.success&&alive.current)setError("Autenticación cancelada o no completada.");
  return result.success;
 }
 function openDemo(){run(async()=>{
  const epoch=generation.current;
  if(await authenticate()&&alive.current&&foreground.current&&generation.current===epoch)setUnlocked(true);
 });}
 function removeDemo(){Alert.alert("Eliminar datos del módulo","Se borrarán el gafete de demostración y el consentimiento local. No afecta a tus pendientes.",[{text:"Cancelar",style:"cancel"},{text:"Eliminar",style:"destructive",onPress:()=>run(async()=>{await SecureStore.deleteItemAsync(KEY);if(alive.current){setAccepted(false);setChecked(false);setRegistered(false);setUnlocked(false);}})}]);}
 const button=(label,action,kind="primary",disabled=false)=><Pressable accessibilityRole="button" disabled={busy||disabled} onPress={action} style={[s.button,kind==="secondary"&&s.secondary,kind==="danger"&&s.danger,(busy||disabled)&&s.disabled]}><Text style={kind==="secondary"?s.dark:s.white}>{label}</Text></Pressable>;
 return <ScrollView contentContainerStyle={s.container}>
 <Pressable accessibilityRole="button" onPress={onBack} style={{paddingVertical:10}}><Text style={s.dark}>← Volver</Text></Pressable>
 <Text style={s.title}>Gafete Digital</Text><Text style={s.notice}>ALFA · DEMOSTRACIÓN · NO VÁLIDO PARA OPERACIONES</Text>
 <Text style={s.muted}>Este módulo es una prueba de interfaz y seguridad. No permite registrar gafetes reales ni genera códigos de acceso. Su uso operativo requiere autorización de la empresa.</Text>
 {!ready?<Text style={s.muted}>Preparando protección local…</Text>:!protectedScreen?<Text style={s.error}>Módulo bloqueado: no se pudo activar la protección de pantalla.</Text>:!accepted?<View style={s.card}>
 <Text style={s.heading}>Aviso de privacidad y uso responsable</Text>
 {RULES.map((rule,i)=><Text key={i} style={s.text}>{i+1}. {rule}</Text>)}
 <Text style={s.muted}>Solo se guarda el consentimiento y un registro ficticio en el almacenamiento protegido de este teléfono. No se solicita información personal ni se envía a servidores.</Text>
 <Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={()=>setChecked(v=>!v)} style={s.check}><Text style={s.checkIcon}>{checked?"☑":"☐"}</Text><Text style={[s.text,{flex:1}]}>Declaro haber leído y aceptado las condiciones de uso.</Text></Pressable>
 {button("Estoy de acuerdo",()=>run(()=>save(false)),"primary",!checked)}
 {button("Cancelar",onBack,"secondary")}
 </View>:<View style={s.card}>
 <Text style={s.heading}>{registered?"Gafete de demostración":"Prueba de registro"}</Text>
 {!registered?<><Text style={s.muted}>Crea una única credencial ficticia para probar el flujo de registro. No se activa la cámara ni se introducen datos reales.</Text>{button("Crear gafete de prueba",()=>run(async()=>{if(await authenticate())await save(true);}))}</>:unlocked?<><View style={s.demo}><Text style={s.demoLabel}>DEMO — SIN VALIDEZ</Text><Text style={s.demoName}>Empleado de ejemplo</Text><Text style={s.demoLabel}>IDENTIFICACIÓN FICTICIA</Text><Text style={s.demoLabel}>NO APTO PARA CAJAS NI CONTROL DE ACCESO</Text></View>{button("Bloquear gafete",()=>setUnlocked(false),"secondary")}</>:<><Text style={s.muted}>Gafete ficticio protegido. Autentícate con el bloqueo de tu dispositivo para visualizarlo.</Text>{button("Mostrar gafete de prueba",openDemo)}</>}
 {button("Eliminar datos y consentimiento",removeDemo,"danger")}
 </View>}
 {!!error&&<Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
 <Text style={s.muted}>El desbloqueo del teléfono no verifica la identidad laboral. No constituye autorización empresarial.</Text>
 </ScrollView>;
}
const s=StyleSheet.create({
 container:{padding:18,paddingBottom:32,gap:12},title:{fontSize:28,fontWeight:"900",color:"#111827"},heading:{fontSize:19,fontWeight:"800",color:"#111827"},
 notice:{color:"#92400E",backgroundColor:"#FEF3C7",padding:10,borderRadius:8,fontSize:12,fontWeight:"800"},card:{backgroundColor:"#fff",borderRadius:16,borderWidth:1,borderColor:"#E5E7EB",padding:16,gap:12},
 text:{fontSize:15,color:"#111827",lineHeight:22},muted:{color:"#4B5563",fontSize:13,lineHeight:20},error:{color:"#B91C1C",fontWeight:"700",lineHeight:20},
 check:{flexDirection:"row",alignItems:"center",gap:10,paddingVertical:8},checkIcon:{fontSize:26,color:"#111827"},
 button:{minHeight:48,borderRadius:12,padding:13,backgroundColor:"#111827",alignItems:"center",justifyContent:"center"},secondary:{backgroundColor:"#E5E7EB"},danger:{backgroundColor:"#B91C1C"},disabled:{opacity:.45},white:{color:"#fff",fontWeight:"800",textAlign:"center"},dark:{color:"#111827",fontWeight:"800",textAlign:"center"},
 demo:{backgroundColor:"#111827",borderRadius:16,padding:22,gap:15},demoLabel:{color:"#FBBF24",fontWeight:"800",textAlign:"center",fontSize:12},demoName:{color:"#fff",fontSize:22,fontWeight:"800",textAlign:"center"}
});
