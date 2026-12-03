function cleanReleaseNotes(body){
 if(typeof body!=="string")return [];
 return body.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!/^#{1,6}\s/.test(line)&&!/(?:full changelog|registro completo de cambios|compare\/)/i.test(line)).map(line=>line.replace(/^\s*(?:[-*+]|\d+\.)\s+/,"").replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/gi,"$1").replace(/https?:\/\/\S+/gi,"").replace(/[*_`]/g,"").trim()).filter(line=>line&&/[a-záéíóúñ]/i.test(line)).slice(0,8).map(line=>line.slice(0,280));
}
module.exports={cleanReleaseNotes};
