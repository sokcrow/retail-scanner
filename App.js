import React,{useEffect,useMemo,useRef,useState} from "react";
import {Alert,AppState,BackHandler,FlatList,Linking,Pressable,ScrollView,StatusBar,StyleSheet,Text,TextInput,View} from "react-native";
import {CameraView,useCameraPermissions} from "expo-camera";
import UpdateCard from "./src/UpdateCard";
import BadgeDigital from "./src/BadgeDemo";
const {LINEAR_TYPES,productCode,insideFrame,observe}=require("./src/scanner-rules.cjs");
import AsyncStorage from "@react-native-async-storage/async-storage";
import {SafeAreaProvider,SafeAreaView} from "react-native-safe-area-context";

const ENABLE_PRODUCT_CATALOG=false; // ALFA de trabajo: catálogo, nombres, precios y promociones desactivados.
const KEY_PENDING="scanner_pending_v50",KEY_DATABASE="scanner_database_v50",KEY_BATCH="scanner_batch_v50";
const dos=n=>String(n).padStart(2,"0");
function fechaHoyLocal(){const d=new Date();return d.getFullYear()+"-"+dos(d.getMonth()+1)+"-"+dos(d.getDate());}
function convertirFechaLocal(texto,final=false){
 const m=String(texto||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return null;
 const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);
 const f=new Date(y,mo-1,d,final?23:0,final?59:0,final?59:0,final?999:0);
 return f.getFullYear()===y&&f.getMonth()===mo-1&&f.getDate()===d?f:null;
}
function estadoOferta(o,ahora=new Date()){
 const i=convertirFechaLocal(o?.inicio),f=convertirFechaLocal(o?.fin,true);
 return !i||!f||i>f?"invalida":ahora<i?"programada":ahora>f?"expirada":"activa";
}
function numeroSeguro(v){
 if(v===""||v==null)return null;
 const s=String(v).trim().replace(",",".");
 if(!/^\d+(\.\d*)?$/.test(s))return null;
 const n=Number(s);return Number.isFinite(n)?n:null;
}
const dineroMX=v=>"MXN $"+(numeroSeguro(v)??0).toFixed(2);
const CODE128=[
 "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212",
 "112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131",
 "311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321",
 "112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121",
 "313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
 "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114",
 "122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212",
 "124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113",
 "114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];
function construirCode128(t){
 if(!t||!(/^[\x20-\x7e]+$/).test(t))return null;
 const c=[104];let sum=104;
 for(let i=0;i<t.length;i++){const v=t.charCodeAt(i)-32;c.push(v);sum+=v*(i+1);}
 return [...c,sum%103,106];
}
function CodigoBarras({value,selectable=true}){
 const c=construirCode128(value);
 const partes=c?[{barra:false,ancho:10},...c.flatMap(x=>CODE128[x].split("").map((n,i)=>({barra:i%2===0,ancho:Number(n)}))),{barra:false,ancho:10}]:[];
 return <View style={s.barcodeCard}>{c?<View style={s.barcode}>{partes.map((p,i)=><View key={i} style={{flex:p.ancho,height:120,backgroundColor:p.barra?"#000":"#fff"}}/>)}</View>:<Text style={s.muted}>Este contenido no puede mostrarse como CODE128.</Text>}<Text selectable={selectable} style={s.code}>{value}</Text></View>;
}
function calcularOferta(p,o){
 const anterior=numeroSeguro(p?.precioNormal),v=numeroSeguro(o?.valor);
 if(!o)return null;
 switch(o.tipo){
 case "porcentaje":return anterior===null||v===null?null:{tipo:o.tipo,anterior,nuevo:anterior*(1-v/100),titulo:v+"% DE DESCUENTO"};
 case "precio":return v===null?null:{tipo:o.tipo,anterior,nuevo:v,titulo:"PRECIO DE OFERTA"};
 case "multi":return Number(o.cantidad)&&v!==null?{tipo:o.tipo,titulo:o.cantidad+" POR "+dineroMX(v),cantidad:Number(o.cantidad),total:v}:null;
 case "nxm":return Number(o.cantidad)&&Number(o.paga)?{tipo:o.tipo,titulo:o.cantidad+"x"+o.paga,lleva:Number(o.cantidad),paga:Number(o.paga)}:null;
 case "custom":return {tipo:o.tipo,titulo:o.texto||"PROMOCIÓN",anterior,nuevo:v};
 default:return null;
 }
}
function OfertaActivaCard({producto,oferta}){
 const a=calcularOferta(producto,oferta);if(!a)return null;
 return <View style={[s.card,{borderColor:"#22C55E",borderWidth:2}]}>
 <Text style={s.green}>OFERTA ACTIVA</Text><Text style={[s.section,s.green]}>{a.titulo}</Text>
 {a.nuevo!=null&&<>{a.anterior!=null&&a.anterior>a.nuevo&&<Text style={s.old}>{dineroMX(a.anterior)}</Text>}<Text style={s.newPrice}>{dineroMX(a.nuevo)}</Text></>}
 {a.tipo==="multi"&&<Text style={s.newPrice}>{a.cantidad} por {dineroMX(a.total)}</Text>}
 {a.tipo==="nxm"&&<Text style={s.newPrice}>{a.lleva}x{a.paga}</Text>}
 {["multi","nxm"].includes(a.tipo)&&numeroSeguro(producto.precioNormal)!==null&&<Text style={s.muted}>Precio normal: {dineroMX(producto.precioNormal)} c/u</Text>}
 <Text style={s.muted}>Válida del {oferta.inicio} al {oferta.fin}</Text></View>;
}
const Btn=({label,onPress,kind="primary"})=><Pressable accessibilityRole="button" style={[s.button,kind==="danger"?s.danger:kind==="done"?s.done:kind==="light"?s.light:null]} onPress={onPress}><Text style={kind==="light"?s.link:s.buttonText}>{label}</Text></Pressable>;
const Card=({children})=><View style={s.card}>{children}</View>;
const Field=({label,value,onChangeText,placeholder,keyboardType})=><View><Text style={s.label}>{label}</Text><TextInput style={s.input} value={value} onChangeText={onChangeText} placeholder={placeholder} keyboardType={keyboardType}/></View>;
const Hub=({icon,title,description,onPress})=><Pressable onPress={onPress} style={s.hub}><View style={s.hubIcon}><Text style={s.buttonText}>{icon}</Text></View><View style={{flex:1}}><Text style={s.section}>{title}</Text><Text style={s.muted}>{description}</Text></View><Text style={s.arrow}>›</Text></Pressable>;
function Header({title,back,onBack,action,onAction}){return <View style={s.header}><Pressable onPress={onBack}><Text style={s.link}>← {back}</Text></Pressable><Text style={s.section}>{title}</Text><Pressable onPress={onAction} disabled={!onAction}><Text style={s.link}>{action||"       "}</Text></Pressable></View>;}
const blankOffer=()=>({tipo:"porcentaje",valor:"",cantidad:"2",paga:"1",texto:"",inicio:fechaHoyLocal(),fin:fechaHoyLocal()});
function normalizarProducto(item){return {...item,nombre:item.nombre||"",color:item.color||null,precioNormal:String(item.precioNormal??item.precio??""),ofertasLocal:Array.isArray(item.ofertasLocal)?item.ofertasLocal:[],vecesEtiquetado:Number(item.vecesEtiquetado||1)};}
export default function App(){return <SafeAreaProvider><MainApp/></SafeAreaProvider>;}
function MainApp(){
 const [permission,requestPermission,refreshPermission]=useCameraPermissions();
 const [cameraReady,setCameraReady]=useState(false),[cameraError,setCameraError]=useState(""),[cameraAttempt,setCameraAttempt]=useState(0),[appActive,setAppActive]=useState(AppState.currentState==="active"||AppState.currentState==null);
 const refreshPermissionRef=useRef(refreshPermission);refreshPermissionRef.current=refreshPermission;
 const [loaded,setLoaded]=useState(false),[loadError,setLoadError]=useState("");
 const [screen,setScreen]=useState("home"),[mode,setMode]=useState("label"),[origin,setOrigin]=useState("listHub");
 const [pendientes,setPendientes]=useState([]),[database,setDatabase]=useState([]),[batch,setBatch]=useState(null);
 const pRef=useRef([]),dRef=useRef([]),bRef=useRef(null),scanSession=useRef(null),timer=useRef(null),writes=useRef(Promise.resolve());
 const [armed,setArmed]=useState(false),[message,setMessage]=useState("Encuadra, enfoca y pulsa Escanear"),[cameraSize,setCameraSize]=useState({width:0,height:0});
 const [processing,setProcessing]=useState(null),[editing,setEditing]=useState(null),[consulta,setConsulta]=useState("");
 const [search,setSearch]=useState(""),[filter,setFilter]=useState("todos"),[offer,setOffer]=useState(blankOffer),[clock,setClock]=useState(0);
 const [saveError,setSaveError]=useState("");
 function retryCamera(){cancelScan();setCameraReady(false);setCameraError("");setCameraAttempt(n=>n+1);}
 useEffect(()=>{const sub=AppState.addEventListener("change",state=>{setAppActive(state==="active");if(state!=="active")cancelScan();if(state==="active"&&screen==="scanner"){refreshPermissionRef.current?.().catch(()=>{});retryCamera();}});return()=>sub.remove();},[screen]);
 useEffect(()=>{if(screen==="scanner")refreshPermissionRef.current?.().catch(()=>{});},[screen]);
 useEffect(()=>{if(screen!=="scanner"||!permission?.granted||!appActive||cameraReady)return;const t=setTimeout(()=>setCameraError(e=>e||"La cámara no ha iniciado. Comprueba el acceso a cámara de Android y vuelve a intentar."),12000);return()=>clearTimeout(t);},[screen,permission?.granted,appActive,cameraAttempt,cameraReady]);
 function setP(x){pRef.current=x;setPendientes(x);}
 function setD(x){if(!ENABLE_PRODUCT_CATALOG)return;dRef.current=x;setDatabase(x);}
 function setB(x){bRef.current=x;setBatch(x);}
 function clean(list=dRef.current){if(!ENABLE_PRODUCT_CATALOG)return list;let changed=false;const out=list.map(p=>{const os=p.ofertasLocal||[],keep=os.filter(o=>estadoOferta(o)!=="expirada");if(keep.length===os.length)return p;changed=true;return {...p,ofertasLocal:keep};});if(changed)setD(out);return out;}
 async function cargar(){
  try{
   const rows=Object.fromEntries(await AsyncStorage.multiGet(ENABLE_PRODUCT_CATALOG?[KEY_PENDING,KEY_DATABASE,KEY_BATCH]:[KEY_PENDING,KEY_BATCH]));
   const p=JSON.parse(rows[KEY_PENDING]??"[]"),d=JSON.parse(rows[KEY_DATABASE]??"[]"),b=JSON.parse(rows[KEY_BATCH]??"null");
   if(!Array.isArray(p)||!Array.isArray(d)||[...p,...d].some(x=>typeof x?.codigo!=="string"))throw Error("Formato local no válido");
   setP(p);setD(d.map(normalizarProducto).map(p=>({...p,ofertasLocal:p.ofertasLocal.filter(o=>estadoOferta(o)!=="expirada")})));setB(b);setLoadError("");setLoaded(true);
  }catch(e){setLoadError(String(e));}
 }
 useEffect(()=>{cargar();},[]);
 useEffect(()=>{if(!loaded)return;const pairs=[[KEY_PENDING,JSON.stringify(pendientes)],[KEY_BATCH,JSON.stringify(batch)]];if(ENABLE_PRODUCT_CATALOG)pairs.push([KEY_DATABASE,JSON.stringify(database)]);writes.current=writes.current.catch(()=>{}).then(()=>AsyncStorage.multiSet(pairs)).then(()=>setSaveError("")).catch(e=>setSaveError(String(e)));},[loaded,pendientes,database,batch]);
 useEffect(()=>{if(!loaded)return;const tick=()=>{clean();setClock(c=>c+1);};const t=setInterval(tick,60000);const sub=AppState.addEventListener("change",x=>{if(x==="active")tick();});return()=>{clearInterval(t);sub.remove();};},[loaded]);
 const parents={badge:"home",scannerHub:"home",listHub:ENABLE_PRODUCT_CATALOG?"scannerHub":"home",priceHub:"scannerHub",pending:ENABLE_PRODUCT_CATALOG?"listHub":"home",process:"pending",priceResult:"priceHub",database:"priceHub",databaseEdit:"database",scanner:origin};
 useEffect(()=>{const sub=BackHandler.addEventListener("hardwareBackPress",()=>{if(screen==="home")return false;setScreen(parents[screen]||"home");return true;});return()=>sub.remove();},[screen,origin]);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 useEffect(()=>{if(screen!=="scanner")cancelScan();},[screen]);
 const rect=useMemo(()=>{const {width,height}=cameraSize;return width>0&&height>0?{left:0,top:0,width,height}:null;},[cameraSize]);
 function cancelScan(){clearTimeout(timer.current);scanSession.current=null;setArmed(false);}
 function openScan(m){if(!ENABLE_PRODUCT_CATALOG&&m!=="label")return;retryCamera();setCameraSize({width:0,height:0});setMode(m);setOrigin(m==="price"?"priceHub":ENABLE_PRODUCT_CATALOG?"listHub":"home");setMessage("Encuadra, enfoca y pulsa Escanear");setScreen("scanner");}
 function armScan(){
  if(!cameraReady||!appActive||cameraError||!rect||scanSession.current)return;
  const now=Date.now();scanSession.current={deadline:now+2800,observation:null,reason:"No se detectó un código válido dentro del marco."};
  setArmed(true);setMessage("Mantén el código enfocado dentro del marco…");
  clearTimeout(timer.current);timer.current=setTimeout(()=>{const reason=scanSession.current?.reason;cancelScan();setMessage((reason||"No se confirmó la lectura.")+" Pulsa Escanear para reintentar.");},2800);
 }
 function scanned(r){
  const session=scanSession.current,now=Date.now();
  if(!session||screen!=="scanner"||!appActive||now>session.deadline)return;
  const product=productCode(r);
  if(!product){session.reason="Solo se aceptan códigos de barras numéricos.";return;}
  if(!insideFrame(r,rect)){session.reason="Coloca el código completo dentro del marco.";return;}
  session.observation=observe(session.observation,product,now);
  if(!session.observation.confirmed){session.reason="No se obtuvo una segunda lectura coincidente.";return;}
  const codigo=product.code;cancelScan();
  if(mode==="price"){clean();setConsulta(codigo);setScreen("priceResult");return;}
  if(pRef.current.some(p=>p.codigo===codigo)){setMessage("YA ESTÁ EN PENDIENTES: "+codigo);return;}
  let b=bRef.current;if(!b){const d=new Date();b={id:String(now),nombre:"Batch "+d.toLocaleDateString()+" "+d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),fecha:d.toISOString()};setB(b);}
  const exists=dRef.current.find(p=>p.codigo===codigo);
  setP([...pRef.current,{codigo,tipo:product.type,fechaCaptura:new Date().toISOString(),batchId:b.id,batchNombre:b.nombre,nombre:exists?.nombre||"",yaExisteEnBase:!!exists}]);
  setMessage((exists?"AGREGADO PARA REETIQUETAR: ":"AGREGADO: ")+codigo);
 }
 function start(c){if(!pRef.current.length){Alert.alert("Sin pendientes","Primero escanea productos.");return;}setProcessing(c||pRef.current[0].codigo);setScreen("process");}
 const current=pendientes.find(p=>p.codigo===processing)||pendientes[0];
 function remove(c,done=false){
  const index=pRef.current.findIndex(p=>p.codigo===c);if(index<0)return;
  const rest=pRef.current.filter(p=>p.codigo!==c);setP(rest);
  if(!rest.length){setB(null);setProcessing(null);setScreen("pending");if(done)Alert.alert("Batch terminado","No quedan códigos pendientes.");}
  else if(done||processing===c)setProcessing(rest[Math.min(index,rest.length-1)].codigo);
 }
 function mark(){if(!current)return;if(!ENABLE_PRODUCT_CATALOG){remove(current.codigo,true);return;}const x=pRef.current.find(p=>p.codigo===current.codigo);if(!x)return;
  const prev=dRef.current.find(p=>p.codigo===x.codigo);
  const common={codigo:x.codigo,tipo:x.tipo,fechaCaptura:x.fechaCaptura,fechaListo:new Date().toISOString(),batchId:x.batchId,batchNombre:x.batchNombre};
  setD(prev?dRef.current.map(p=>p.codigo===x.codigo?{...p,...common,vecesEtiquetado:Number(p.vecesEtiquetado||1)+1}:p):[{...common,nombre:"",color:null,precioNormal:"",ofertasLocal:[],vecesEtiquetado:1},...dRef.current]);remove(x.codigo,true);
 }
 function confirmRemove(c){Alert.alert("Quitar de Pendientes","Se eliminará de la lista de trabajo.",[{text:"Cancelar",style:"cancel"},{text:"Quitar",style:"destructive",onPress:()=>remove(c)}]);}
 const product=database.find(p=>p.codigo===editing),found=database.find(p=>p.codigo===consulta);
 const activeOffers=found?(found.ofertasLocal||[]).filter(o=>estadoOferta(o)==="activa"):[];
 function edit(c){if(!ENABLE_PRODUCT_CATALOG)return;clean();setEditing(c);setOffer(blankOffer());setScreen("databaseEdit");}
 function patch(c,changes){if(!ENABLE_PRODUCT_CATALOG)return;setD(dRef.current.map(p=>p.codigo===c?{...p,...changes}:p));}
 function addOffer(){if(!ENABLE_PRODUCT_CATALOG)return;
  const p=dRef.current.find(p=>p.codigo===editing);if(!p)return;
  const o=offer,v=numeroSeguro(o.valor),n=Number(o.cantidad),m=Number(o.paga);
  const i=convertirFechaLocal(o.inicio),f=convertirFechaLocal(o.fin,true);
  if(!i||!f||i>f||estadoOferta(o)==="expirada"){Alert.alert("Fechas incorrectas","Usa AAAA-MM-DD y una fecha final vigente.");return;}
  const valid=o.tipo==="porcentaje"?v>0&&v<100&&numeroSeguro(p.precioNormal)!==null:o.tipo==="precio"?v>0:o.tipo==="multi"?Number.isSafeInteger(n)&&n>=2&&v>0:o.tipo==="nxm"?Number.isSafeInteger(n)&&Number.isSafeInteger(m)&&n>m&&m>=1:o.texto.trim()&&(o.valor.trim()===""||v>0);
  if(!valid){Alert.alert("Oferta incorrecta","Revisa el precio, porcentaje o cantidad.");return;}
  const next={id:String(Date.now()),tipo:o.tipo,inicio:o.inicio,fin:o.fin};
  if(["porcentaje","precio","multi"].includes(o.tipo))next.valor=String(v);
  if(["multi","nxm"].includes(o.tipo))next.cantidad=String(n);
  if(o.tipo==="nxm")next.paga=String(m);
  if(o.tipo==="custom"){next.texto=o.texto.trim();if(v!==null)next.valor=String(v);}
  patch(p.codigo,{ofertasLocal:[...(p.ofertasLocal||[]),next]});setOffer(blankOffer());Alert.alert("Oferta guardada","La promoción quedó guardada localmente.");
 }
 const filtered=database.filter(p=>(!search.trim()||[p.codigo,p.nombre].some(x=>String(x||"").toLowerCase().includes(search.trim().toLowerCase())))&&(filter==="todos"||filter==="sin"&&!p.color||p.color===filter));
 const header=(title,back,action,onAction)=><Header title={title} back={back} onBack={()=>setScreen(parents[screen]||"home")} action={action} onAction={onAction}/>;
 const page=(content,scroll=true)=><SafeAreaView style={s.safe}><StatusBar barStyle="dark-content"/>{saveError?<Text style={s.warning}>Error al guardar. No cierres la app: {saveError}</Text>:null}{scroll?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:30}}>{content}</ScrollView>:content}</SafeAreaView>;
 if(!loaded)return page(<View style={s.center}><Text>{loadError?"Error al cargar datos: "+loadError:"Cargando datos locales..."}</Text>{!!loadError&&<Btn label="Reintentar" onPress={cargar}/>}</View>,false);
 if(screen==="badge")return page(<BadgeDigital onBack={()=>setScreen("home")} renderBarcode={value=><CodigoBarras value={value} selectable={false}/>}/>,false);
 if(screen==="scanner"){
  if(!permission)return page(<View style={s.center}><Text>Comprobando permiso de cámara…</Text><Btn kind="light" label="Volver" onPress={()=>setScreen(origin)}/></View>,false);
  if(!permission.granted)return page(<View style={s.center}><Text style={s.title}>Permiso de cámara</Text><Text style={s.muted}>La cámara solo se usa para leer códigos localmente. Si el permiso está bloqueado, actívalo en Ajustes de Android.</Text><Btn label={permission.canAskAgain?"Permitir cámara":"Abrir ajustes"} onPress={async()=>{try{if(!permission.canAskAgain){await Linking.openSettings();return;}const result=await requestPermission();if(result.granted)retryCamera();else if(!result.canAskAgain)Alert.alert("Permiso bloqueado","Activa Cámara desde los ajustes de Retail Scanner.");}catch(e){Alert.alert("Permiso de cámara",String(e.message||e));}}}/><Btn kind="light" label="Volver" onPress={()=>setScreen(origin)}/></View>,false);
  return <SafeAreaView style={s.scannerSafe}><StatusBar barStyle="light-content"/>
   <View style={s.scannerHeader}><Pressable accessibilityRole="button" onPress={()=>{cancelScan();setScreen(origin);}} hitSlop={10}><Text style={s.buttonText}>← Volver</Text></Pressable><Text style={s.buttonText}>{mode==="price"?"Consulta de precio":"Escáner de productos"}</Text></View>
   <View style={s.scannerBody}>
    <Text style={s.scanInstruction}>Coloca el código de barras completo aquí</Text>
    <View style={[s.scanWindow,{borderColor:armed?"#4ADE80":"#FFFFFF"}]} collapsable={false}>
     <View style={s.scanPreview} collapsable={false} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setCameraSize(old=>old.width===width&&old.height===height?old:{width,height});}}>
      {appActive&&<CameraView key={cameraAttempt} style={{flex:1,width:"100%",height:"100%"}} facing="back" mode="picture" barcodeScannerSettings={{barcodeTypes:LINEAR_TYPES}} onCameraReady={()=>{setCameraReady(true);setCameraError("");}} onMountError={e=>{cancelScan();setCameraReady(false);setCameraError(e?.message||"Android no pudo abrir la cámara.");}} onBarcodeScanned={cameraReady?scanned:undefined}/>}
     </View>
    </View>
    <View style={s.scanFeedback}><Text accessibilityLiveRegion="polite" style={s.buttonText}>{cameraError||(!cameraReady?"Iniciando cámara…":message)}</Text></View>
    {!!cameraError&&<><Btn label="Reintentar cámara" onPress={retryCamera}/><Btn kind="light" label="Ajustes de la aplicación" onPress={()=>Linking.openSettings().catch(()=>{})}/></>}
   </View>
   <View style={s.scannerControls}><Text style={s.buttonText}>{mode==="price"?"Consulta local":pendientes.length+" pendientes"}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Escanear código" disabled={!cameraReady||!!cameraError||!rect||!appActive||armed} onPress={armScan} style={[s.scanButton,(!cameraReady||!!cameraError||!rect||!appActive||armed)&&{opacity:.5}]}><Text style={{color:"#052E16",fontSize:18,fontWeight:"900"}}>{armed?"Comprobando…":"ESCANEAR"}</Text></Pressable>
    <Text style={{color:"#ddd",textAlign:"center"}}>Enfoca primero · Solo códigos de barras numéricos</Text>
   </View>
  </SafeAreaView>;
 }
 if(screen==="scannerHub"&&ENABLE_PRODUCT_CATALOG)return page(<>{header("Scanner","Inicio")}<View style={s.content}><Hub icon="L" title="Lista" description="Escaneo de etiquetado y productos pendientes." onPress={()=>setScreen("listHub")}/><Hub icon="$" title="Precios" description="Consulta local y administración de la Base." onPress={()=>setScreen("priceHub")}/></View></>);
 if(screen==="listHub")return page(<>{header("Lista",ENABLE_PRODUCT_CATALOG?"Scanner":"Inicio")}<View style={s.content}><Hub icon="SCAN" title="Escanear códigos" description="Agrega productos a la lista de etiquetado." onPress={()=>openScan("label")}/><Hub icon={pendientes.length} title="Pendientes" description="Códigos que todavía falta pasar a la computadora." onPress={()=>setScreen("pending")}/>{batch&&<Card><Text style={s.small}>BATCH ACTUAL</Text><Text style={s.label}>{batch.nombre}</Text><Text style={s.muted}>{pendientes.length} pendientes</Text></Card>}</View></>);
 if(ENABLE_PRODUCT_CATALOG&&screen==="priceHub")return page(<>{header("Precios","Scanner")}<View style={s.content}><Hub icon="$" title="Consultar precio" description="Escanea y consulta precio y promoción vigente." onPress={()=>openScan("price")}/><Hub icon={database.length} title="Base de datos" description="Nombre, color, precio y ofertas con fecha." onPress={()=>{clean();setScreen("database");}}/></View></>);
 if(ENABLE_PRODUCT_CATALOG&&screen==="priceResult")return page(<>{header("Consulta","Precios")}<View style={s.content}><Card><Text style={s.small}>CÓDIGO</Text><Text selectable style={s.code}>{consulta}</Text></Card>{!found?<Card><Text style={s.warning}>Producto no encontrado</Text><Text>Este código no existe en tu Base local.</Text></Card>:<><Card><Text style={s.section}>{found.nombre||"Producto sin nombre"}</Text><Text style={s.small}>PRECIO</Text>{activeOffers.length?<Text style={s.green}>Hay promoción vigente.</Text>:numeroSeguro(found.precioNormal)===null?<Text style={s.muted}>Este producto no tiene precio configurado.</Text>:<Text style={s.title}>{dineroMX(found.precioNormal)}</Text>}</Card>{activeOffers.map(o=><OfertaActivaCard key={o.id} producto={found} oferta={o}/>)}</>}<Btn label="Consultar otro producto" onPress={()=>openScan("price")}/></View></>);
 if(screen==="process"&&current)return page(<>{header("Etiquetar","Pendientes")}<View style={s.content}><Text style={[s.section,{textAlign:"center"}]}>{pendientes.length} pendientes</Text>{ENABLE_PRODUCT_CATALOG&&!!current.nombre&&<Card><Text style={s.small}>PRODUCTO</Text><Text style={s.section}>{current.nombre}</Text></Card>}<Card><Text style={s.small}>CÓDIGO ACTUAL</Text><Text selectable style={s.code}>{current.codigo}</Text>{ENABLE_PRODUCT_CATALOG&&current.yaExisteEnBase&&<Text style={{color:"#2563EB"}}>Ya existe en la Base. No se duplicará.</Text>}</Card><Card><CodigoBarras value={current.codigo}/></Card><Text style={[s.muted,{textAlign:"center",margin:12}]}>Lee este código con el lector conectado a la computadora.</Text><Btn kind="done" label="LISTO Y SIGUIENTE" onPress={mark}/><Btn kind="danger" label={ENABLE_PRODUCT_CATALOG?"Quitar sin guardar":"Quitar de pendientes"} onPress={()=>confirmRemove(current.codigo)}/></View></>);
 if(screen==="pending")return page(<>{header("Pendientes",ENABLE_PRODUCT_CATALOG?"Lista":"Inicio","+ Escanear",()=>openScan("label"))}{batch&&<View style={s.content}><Card><Text style={s.label}>{batch.nombre}</Text><Text style={s.muted}>{pendientes.length} por procesar</Text></Card></View>}<FlatList data={pendientes} keyExtractor={p=>p.codigo} contentContainerStyle={s.content} renderItem={({item,index})=><View style={s.hub}><Text style={s.number}>{index+1}</Text><Pressable style={{flex:1}} onPress={()=>start(item.codigo)}><Text selectable style={s.label}>{ENABLE_PRODUCT_CATALOG?(item.nombre||item.codigo):item.codigo}</Text>{ENABLE_PRODUCT_CATALOG&&<Text selectable>{item.codigo}</Text>}<Text style={s.muted}>{ENABLE_PRODUCT_CATALOG&&item.yaExisteEnBase?"Reetiquetado":item.tipo}</Text></Pressable><Pressable onPress={()=>confirmRemove(item.codigo)}><Text style={s.warning}>Quitar</Text></Pressable></View>} ListEmptyComponent={<View style={s.center}><Text style={s.section}>No hay pendientes</Text><Text style={s.muted}>Escanea productos para crear tu lista.</Text><Btn label="Escanear códigos" onPress={()=>openScan("label")}/></View>}/>{pendientes.length>0&&<View style={s.content}><Btn label="Empezar a procesar" onPress={()=>start()}/></View>}</>,false);
 if(ENABLE_PRODUCT_CATALOG&&screen==="database")return page(<>{header("Base local","Precios")}<View style={s.content}><TextInput style={s.input} value={search} onChangeText={setSearch} placeholder="Buscar código o nombre..."/><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}}>{[["todos","Todos"],["sin","Sin color"],["naranja","Naranja"],["amarillo","Amarillo"]].map(([v,t])=><Pressable key={v} style={[s.chip,filter===v&&s.selected]} onPress={()=>setFilter(v)}><Text style={filter===v?s.buttonText:s.link}>{t}</Text></Pressable>)}</ScrollView></View><FlatList data={filtered} keyExtractor={p=>p.codigo} contentContainerStyle={s.content} renderItem={({item:p})=><Pressable style={[s.hub,{padding:0,overflow:"hidden"}]} onPress={()=>edit(p.codigo)}><View style={{width:9,alignSelf:"stretch",backgroundColor:p.color==="naranja"?"#F97316":p.color==="amarillo"?"#FACC15":"#D1D5DB"}}/><View style={{flex:1,padding:14}}><Text style={s.label}>{p.nombre||"Producto sin nombre"}</Text><Text selectable>{p.codigo}</Text>{numeroSeguro(p.precioNormal)!==null&&<Text style={s.label}>{dineroMX(p.precioNormal)}</Text>}{p.ofertasLocal.some(o=>estadoOferta(o)==="activa")&&<Text style={s.green}>{p.ofertasLocal.filter(o=>estadoOferta(o)==="activa").length} oferta(s) activa(s)</Text>}</View><Text style={s.arrow}>›</Text></Pressable>} ListEmptyComponent={<View style={s.center}><Text style={s.section}>Base vacía o sin resultados</Text><Text style={s.muted}>Los productos aparecen después de marcarlos como Listo.</Text></View>}/></>,false);
 if(ENABLE_PRODUCT_CATALOG&&screen==="databaseEdit"&&product){
  const field=(key,label,placeholder,keyboardType)=><Field label={label} value={offer[key]} onChangeText={v=>setOffer(o=>({...o,[key]:v}))} placeholder={placeholder} keyboardType={keyboardType}/>;
  return page(<>{header("Editar","Base")}<View style={s.content}>
  <Card><Field label="Nombre del producto" value={product.nombre} onChangeText={v=>patch(product.codigo,{nombre:v})} placeholder="Nombre manual"/><Text style={s.label}>Código</Text><Text selectable style={s.code}>{product.codigo}</Text><Text style={s.muted}>Veces etiquetado: {product.vecesEtiquetado}</Text></Card>
  <Card><Text style={s.section}>Clasificación</Text><Text style={s.muted}>Naranja o Amarillo solamente se cambia aquí.</Text>{["naranja","amarillo"].map(c=><Pressable key={c} style={[s.colorButton,product.color===c&&{borderColor:"#111827"}]} onPress={()=>patch(product.codigo,{color:c})}><View style={{width:20,height:20,borderRadius:20,backgroundColor:c==="naranja"?"#F97316":"#FACC15"}}/><Text style={s.label}>{c==="naranja"?"Naranja":"Amarillo"}</Text></Pressable>)}</Card>
  <Card><Text style={s.section}>Precio normal</Text><Field label="MXN $" value={product.precioNormal} onChangeText={v=>{const t=v.replace(",",".");if(/^\d*(\.\d*)?$/.test(t))patch(product.codigo,{precioNormal:t});}} placeholder="0.00" keyboardType="decimal-pad"/></Card>
  <Card><Text style={s.section}>Ofertas</Text>{!product.ofertasLocal.length&&<Text style={s.muted}>No hay ofertas programadas.</Text>}{product.ofertasLocal.map(o=><View key={o.id} style={s.savedOffer}><Text style={s.label}>{calcularOferta(product,o)?.titulo||"Oferta"}</Text><Text style={s.green}>{estadoOferta(o).toUpperCase()}</Text><Text style={s.muted}>{o.inicio} → {o.fin}</Text><Pressable onPress={()=>patch(product.codigo,{ofertasLocal:product.ofertasLocal.filter(x=>x.id!==o.id)})}><Text style={s.warning}>Borrar oferta</Text></Pressable></View>)}</Card>
  <Card><Text style={s.section}>Agregar oferta</Text><ScrollView horizontal showsHorizontalScrollIndicator={false}>{[["porcentaje","% Desc."],["precio","Precio"],["multi","X por $"],["nxm","2x1"],["custom","Texto"]].map(([v,t])=><Pressable key={v} style={[s.chip,offer.tipo===v&&s.selected]} onPress={()=>setOffer(o=>({...o,tipo:v,valor:"",texto:""}))}><Text style={offer.tipo===v?s.buttonText:s.link}>{t}</Text></Pressable>)}</ScrollView>
  {offer.tipo==="porcentaje"&&field("valor","Porcentaje de descuento","20","decimal-pad")}
  {offer.tipo==="precio"&&field("valor","Precio de oferta","49.90","decimal-pad")}
  {offer.tipo==="multi"&&<>{field("cantidad","Cantidad","2","number-pad")}{field("valor","Precio total","50","decimal-pad")}</>}
  {offer.tipo==="nxm"&&<>{field("cantidad","Lleva","2","number-pad")}{field("paga","Paga","1","number-pad")}</>}
  {offer.tipo==="custom"&&<>{field("texto","Texto de promoción","Segunda pieza a mitad de precio")}{field("valor","Precio especial opcional","Opcional","decimal-pad")}</>}
  {field("inicio","Fecha inicial","AAAA-MM-DD")}{field("fin","Fecha final","AAAA-MM-DD")}<Text style={s.muted}>Se usa la fecha y hora local del teléfono.</Text><Btn label="Guardar oferta" onPress={addOffer}/></Card>
  <Card><Text style={s.section}>Código para lector</Text><CodigoBarras value={product.codigo}/></Card>
  <Btn kind="danger" label="Borrar de la base de datos" onPress={()=>Alert.alert("Borrar de la base","Se eliminarán nombre, color, precio y ofertas.",[{text:"Cancelar",style:"cancel"},{text:"Borrar",style:"destructive",onPress:()=>{setD(dRef.current.filter(p=>p.codigo!==product.codigo));setEditing(null);setScreen("database");}}])}/></View></>);
 }
 if(!ENABLE_PRODUCT_CATALOG)return page(<View style={s.content}><Text style={s.title}>Retail Scanner</Text><Text style={s.muted}>ALFA · Escaneo y etiquetado local</Text><View style={{height:16}}/><Hub icon="SCAN" title="Escanear códigos" description="Agrega códigos de barras a pendientes." onPress={()=>openScan("label")}/><Hub icon={pendientes.length} title="Pendientes" description="Muestra los códigos para el lector de la computadora." onPress={()=>setScreen("pending")}/><Hub icon="ID" title="Gafete Digital" description="Registra y consulta tu gafete personal." onPress={()=>setScreen("badge")}/><UpdateCard beforeInstall={()=>writes.current}/></View>);
 return page(<View style={s.content}><Text style={s.title}>Scanner Trabajo</Text><Text style={s.muted}>Todo guardado localmente en este celular</Text><View style={{height:16}}/><Hub icon="SCAN" title="Scanner" description="Lista de etiquetado y consulta de precios." onPress={()=>setScreen("scannerHub")}/><Card><View style={s.summary}><View style={s.summaryCell}><Text style={s.title}>{pendientes.length}</Text><Text style={s.muted}>Pendientes</Text></View><View style={s.summaryCell}><Text style={s.title}>{database.length}</Text><Text style={s.muted}>En Base</Text></View></View></Card><UpdateCard beforeInstall={()=>writes.current}/></View>);
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#F3F4F6"},content:{paddingHorizontal:18,paddingTop:10},center:{flex:1,justifyContent:"center",alignItems:"center",padding:28,gap:12},
 title:{fontSize:28,fontWeight:"800",color:"#111827"},section:{fontSize:19,fontWeight:"800",color:"#111827"},muted:{color:"#6B7280",lineHeight:20,marginTop:4},small:{fontSize:11,fontWeight:"800",letterSpacing:1,color:"#6B7280"},label:{fontWeight:"800",color:"#111827",marginTop:8,marginBottom:6},link:{color:"#111827",fontWeight:"700"},code:{fontSize:22,fontWeight:"800",marginTop:6,color:"#111827"},green:{color:"#15803D",fontWeight:"800",marginVertical:5},warning:{color:"#B91C1C",fontWeight:"700",paddingVertical:6},old:{color:"#6B7280",textDecorationLine:"line-through",fontSize:18},newPrice:{fontSize:30,fontWeight:"900",color:"#15803D",marginVertical:6},
 header:{minHeight:60,paddingHorizontal:18,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},card:{backgroundColor:"#fff",padding:16,borderRadius:16,borderWidth:1,borderColor:"#E5E7EB",marginBottom:12},button:{backgroundColor:"#111827",padding:15,borderRadius:13,alignItems:"center",marginVertical:6},buttonText:{fontWeight:"800",color:"#fff",textAlign:"center"},danger:{backgroundColor:"#B91C1C"},done:{backgroundColor:"#15803D"},light:{backgroundColor:"#E5E7EB"},input:{backgroundColor:"#fff",borderWidth:1,borderColor:"#D1D5DB",borderRadius:12,padding:12,fontSize:16,color:"#111827",marginBottom:8},
 hub:{backgroundColor:"#fff",borderRadius:18,padding:14,borderWidth:1,borderColor:"#E5E7EB",flexDirection:"row",alignItems:"center",gap:12,marginBottom:12},hubIcon:{width:58,height:58,borderRadius:15,backgroundColor:"#111827",justifyContent:"center",alignItems:"center"},arrow:{fontSize:30,color:"#9CA3AF",paddingHorizontal:6},number:{fontSize:20,fontWeight:"800",padding:12,backgroundColor:"#F3F4F6",borderRadius:10},summary:{flexDirection:"row"},summaryCell:{flex:1,alignItems:"center"},
 scannerSafe:{flex:1,backgroundColor:"#0B1017"},scannerHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",padding:18,borderBottomWidth:1,borderBottomColor:"#273341"},scannerBody:{flex:1,justifyContent:"center",paddingHorizontal:18,gap:14,minHeight:0},scanInstruction:{textAlign:"center",color:"#fff",fontWeight:"700",fontSize:16},scanWindow:{alignSelf:"center",width:"100%",maxWidth:460,aspectRatio:1.75,borderWidth:5,padding:3,backgroundColor:"#111827",overflow:"hidden"},scanPreview:{flex:1,backgroundColor:"#000",overflow:"hidden"},scanFeedback:{minHeight:48,justifyContent:"center",padding:8,backgroundColor:"#19232E",borderRadius:10},scannerControls:{padding:18,borderTopWidth:1,borderTopColor:"#273341",backgroundColor:"#111827"},scanButton:{marginVertical:12,minHeight:54,backgroundColor:"#4ADE80",borderRadius:14,alignItems:"center",justifyContent:"center"},cameraTop:{position:"absolute",top:0,left:0,right:0,flexDirection:"row",alignItems:"center",justifyContent:"space-between",padding:18,backgroundColor:"rgba(0,0,0,.48)"},frame:{position:"absolute",borderWidth:4,borderColor:"#fff",borderRadius:18},cameraMessage:{position:"absolute",left:18,right:18,padding:10,backgroundColor:"rgba(0,0,0,.70)",borderRadius:10},cameraBottom:{position:"absolute",bottom:0,left:0,right:0,padding:18,backgroundColor:"rgba(0,0,0,.65)"},
 barcodeCard:{backgroundColor:"#fff",alignItems:"center",paddingVertical:16},barcode:{width:"100%",height:120,flexDirection:"row",backgroundColor:"#fff"},chip:{paddingHorizontal:13,paddingVertical:10,borderRadius:20,borderWidth:1,borderColor:"#D1D5DB",marginRight:7,marginVertical:8,backgroundColor:"#fff"},selected:{backgroundColor:"#111827",borderColor:"#111827"},colorButton:{borderWidth:2,borderColor:"#D1D5DB",borderRadius:13,padding:14,flexDirection:"row",alignItems:"center",gap:12,marginTop:8},savedOffer:{borderWidth:1,borderColor:"#E5E7EB",borderRadius:12,padding:12,marginTop:10}
});
