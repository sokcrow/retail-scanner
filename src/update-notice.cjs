const REMINDER_MS=30*60*1000;
function shouldNotify(last,code,now){
 return Number.isSafeInteger(code)&&(!last||last.code!==code||now-last.time>=REMINDER_MS);
}
module.exports={shouldNotify,REMINDER_MS};
