const test=require("node:test"),assert=require("node:assert/strict");
const {shouldNotify,REMINDER_MS}=require("../src/update-notice.cjs");
test("first update is announced",()=>assert.equal(shouldNotify(null,10,1000),true));
test("same release is not announced repeatedly",()=>assert.equal(shouldNotify({code:10,time:1000},10,1001),false));
test("newer release immediately announced",()=>assert.equal(shouldNotify({code:10,time:1000},11,1001),true));
test("remind after cooldown",()=>assert.equal(shouldNotify({code:10,time:1000},10,1000+REMINDER_MS),true));
