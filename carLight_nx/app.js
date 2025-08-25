import lang from './utils/lang'
App({
  onLaunch() {
    let sys = wx.getSystemInfoSync();
    this.globalData.sys = sys;
    this.handleLang(sys.language);
  },
  globalData: {
    checkIndex: 1, //分区
    fqNum: '01', //亮度分区统一：01 分区一：07  分区二：05
    fqColorNum: '03' //颜色分区统一：03 分区一：07  分区二：05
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
    console.log("language...",language);
    this.globalData.lang = language;
  },
  writeBLECharacteristicValue(v){
    console.log("did..", this.globalData.did)
    console.log("serviceId..", this.globalData.serviceId)
    console.log("uuid..", this.globalData.uuid)
    let did = this.globalData.did;
    let serviceId = this.globalData.serviceId;
    let uuid = this.globalData.uuid;
    wx.writeBLECharacteristicValue({
        deviceId: did,
        serviceId: serviceId,
        characteristicId: uuid,
        value: this.hexStringToArrayBuffer(v),
        success: function (res) {
            console.log("发送成功",res);
        },
        fail:function(res){
            console.log("发送失败",res);
        }
    })
  },
  str2abc: function (str) {
    var buf = new ArrayBuffer(str.length);
    var bufView = new Uint8Array(buf);
    for (var i = 0; i < str.length; i++) {
      bufView[i] = str.charCodeAt(i);
    }
    console.log("buf.....",buf)
    return buf;
  },
  hexStringToArrayBuffer(str) {
    if (!str) {
      return new ArrayBuffer(0);
    }
    var buffer = new ArrayBuffer(str.length);
    let dataView = new DataView(buffer)
    let ind = 0;
    for (var i = 0, len = str.length; i < len; i += 2) {
      let code = parseInt(str.substr(i, 2), 16)
      dataView.setUint8(ind, code)
      ind++
    }
    return buffer;
  }
})
