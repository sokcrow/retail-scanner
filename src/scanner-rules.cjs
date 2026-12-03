const LINEAR_TYPES=["ean13","ean8","upc_a","upc_e","code128","code39","code93","itf14","codabar"];
function validCheckDigit(code){
 let sum=0;for(let i=code.length-2,j=0;i>=0;i--,j++)sum+=Number(code[i])*(j%2===0?3:1);
 return (10-sum%10)%10===Number(code[code.length-1]);
}
function productCode(result){
 const type=String(result?.type??"").toLowerCase(),code=String(result?.data??"");
 if(!LINEAR_TYPES.includes(type)||!/^[0-9]{1,64}$/.test(code))return null;
 const sizes={ean13:13,ean8:8,upc_a:12,upc_e:8,itf14:14};
 if(sizes[type]&&code.length!==sizes[type])return null;
 if(["ean13","ean8","upc_a","itf14"].includes(type)&&!validCheckDigit(code))return null;
 return {code,type};
}
function insideFrame(result,rect){
 if(!rect)return false;
 const minX=rect.left+5,maxX=rect.left+rect.width-5,minY=rect.top+5,maxY=rect.top+rect.height-5;
 const points=Array.isArray(result?.cornerPoints)?result.cornerPoints:[];
 const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
 const inside=p=>finite(p)&&p.x>=minX&&p.x<=maxX&&p.y>=minY&&p.y<=maxY;
 if(points.length){
  if(!points.every(inside))return false;
  if(points.length>=4){
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   return Math.max(...xs)-Math.min(...xs)>=12&&Math.max(...ys)-Math.min(...ys)>=4;
  }
 }
 const o=result?.bounds?.origin,z=result?.bounds?.size;
 return !!(finite(o)&&Number.isFinite(z?.width)&&Number.isFinite(z?.height)&&z.width>=12&&z.height>=4&&inside(o)&&inside({x:o.x+z.width,y:o.y+z.height}));
}
function observe(previous,code,now){
 if(!previous||previous.code!==code.code||previous.type!==code.type||now-previous.last>1300)return {code:code.code,type:code.type,first:now,last:now,confirmed:false};
 return {...previous,last:now,confirmed:now-previous.first>=200};
}
module.exports={LINEAR_TYPES,productCode,insideFrame,observe};
