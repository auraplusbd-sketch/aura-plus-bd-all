// ===== অর্ডার Google Sheet-এ পাঠানোর ফাইল =====
// শুধু নিচের ২টা ঘর বদলাবেন।
//
// url: Apps Script-এর Web app লিংক (https://script.google.com/macros/s/.../exec)
//      খালি ('') রাখলে বা এই ফাইল মুছে দিলে অর্ডার শুধু Telegram-এ যাবে।
// key: গোপন পাসওয়ার্ড। Apps Script-এর KEY-এর সাথে হুবহু মিলতে হবে।
window.ORDERS_CONFIG={url:'https://script.google.com/macros/s/AKfycbyC-_Ilh5g-CILZxZWfwbxBIuWFYLyuOyeAWky7KzTzRcqafdFKOGMD63A7waL8vsxQlg/exec',key:'Apb-Hashem+Rakibul'};

// নিচের অংশ বদলানোর দরকার নেই
window.sendOrderToSheet=async function(d){
  const c=window.ORDERS_CONFIG;
  if(!c||!c.url)return false;
  try{
    await fetch(c.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({},d,{key:c.key}))});
    return true;
  }catch(e){return false}
};
