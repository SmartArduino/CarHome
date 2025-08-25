// app.js
import lang from './utils/lang'
App({
  onLaunch() {
    let sys = wx.getSystemInfoSync();
    this.globalData.sys = sys;
    this.handleLang(sys.language);
    //获取serialNum
    let serObj = wx.getStorageSync('serialNum');
    console.log('serialNum....1..',serObj);
    if(serObj){
      console.log('serialNum...',serObj);
      this.globalData.serialNum = serObj
    }
  },
  handleLang(lan){
    let lanStr = lan.substr(0,2)
    let language = {}
    let langObj = lang.lang;
    // lanStr = 'en'
    if(lanStr == 'zh'){
      for(var i = 0; i < langObj.length ; i++){
        language[langObj[i]['key']] = langObj[i]['zh']
      }
    }else{
      for(var i = 0; i<langObj.length ; i++){
        language[langObj[i]['key']] = langObj[i]['en']
      }
    }
    // console.log("language...",language);
    this.globalData.lang = language;
  },
  globalData: {
    userInfo: null,
    serialNum: '',
  },
  conversion(oldPU,newPU,oldTU,newTU,wheels){
    wheels.forEach((item,index) => {
      item['pressure_value'] = this.perConversion(oldPU, newPU, item['pressure_value']);
      item['temp'] = this.tempConversion(oldTU , newTU, item['temp']);
      wheels[index] = item
    });
    return wheels
  },
  perConversion(i , tar_i,presV){
    if(presV == '--'){ return presV }
    // psi 转 kpa (1 磅力/平方英寸(psi)=6.894757 千帕(kpa))
    if(i == 0 && tar_i == 1){ presV = presV * 6.894757   }
    // psi 转 BAR (1 磅力/平方英寸(psi)=0.06894757 巴(BAR))
    if(i == 0 && tar_i == 2){ presV = presV * 0.06894757  }
    // kpa 转 psi (1 千帕=0.1450377 磅力/平方英寸)
    if(i == 1 && tar_i == 0){ presV = presV * 0.1450377 }
    // kpa 转 BAR (1 千帕=0.01 巴)
    if(i == 1 && tar_i == 2){ presV = presV * 0.01 }
    //BAR 转 kap 1 = 100kap
    if(i == 2 && tar_i == 1){ presV = presV * 100 }
    //BAR 转 psi
    if(i == 2 && tar_i == 0){ presV = presV * 14.5038 }
    console.log("presV..",presV);
    return Number(presV).toFixed(2)
  },
  tempConversion(oldTU , newTU, temp){
    if(temp == '--'){ return temp }
    if(oldTU == 0 && newTU == 1){ temp = 32 + temp * 1.8 }
    if(oldTU == 1 && newTU == 0){ temp = (temp - 32) / 1.8 }
    console.log("temp..",temp);
    return Number(temp).toFixed(2)
  },
})
