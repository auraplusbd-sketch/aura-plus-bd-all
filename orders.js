// 📊 অর্ডার Google Sheet-এ পাঠানোর ফাইল
// url-এ Apps Script-এর Web app লিংক বসান। এই ফাইল মুছে দিলে বা url খালি রাখলে অর্ডার শুধু Telegram-এ যাবে।
window.ORDERS_CONFIG={url:'',key:'APB-k7Q2m9'};
window.sendOrderToSheet=async function(d){
  const c=window.ORDERS_CONFIG;
  if(!c||!c.url)return false;
  try{
    await fetch(c.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({},d,{key:c.key}))});
    return true;
  }catch(e){return false}
};
