function initBle(page,f = false){
    wx.closeBluetoothAdapter();
    wx.openBluetoothAdapter({
        success(){
          //监听连接状态
          onBLEConnectionStateChange();
          if(f){
            createBLEConnection();
          }else{
            //搜索设备
            searchDevice(page);
          }
        },
        fail(){
            wx.showModal({
                title: '提示',
                content: '请检查手机蓝牙是否打开',
            });
            wx.hideLoading();
        }
    })
}
//搜索蓝牙设备
function searchDevice(page){
   let timer = setTimeout(()=>{
    wx.stopBluetoothDevicesDiscovery({})
    wx.offBluetoothDeviceFound({})
    wx.showToast({ title: '暂无设备',icon:'error',duration:3000})
  },20000)
  wx.startBluetoothDevicesDiscovery({
    allowDuplicatesKey: true,
    success (res) { console.log("startBluetoothDevicesDiscovery..") }
  })
  wx.onBluetoothDeviceFound((res) => {
    let searchmask = page.selectComponent("#searchmask")
    console.log("onBluetoothDeviceFound::",res.devices[0].name)
    let arr = searchmask.data.searchDev;
    if(res.devices[0].name.indexOf("APD-") != -1){
      wx.hideLoading();
      clearTimeout(timer);
      let f = true;
      arr.forEach(item => {
        if(item['device_id'] == res.devices[0]['device_id']){  f = false  }
      });
      if(f){
        arr.push(res.devices[0])
        searchmask.setData({searchDev: arr,mask: true, devIndex: null})
      }
    }
    console.log("arr....",arr)
  })
}
// 创建连接
function createBLEConnection(){
    //停止搜索蓝牙设备
    wx.stopBluetoothDevicesDiscovery({})
    wx.offBluetoothDeviceFound({})
    let app = getApp()
    wx.createBLEConnection({
      deviceId: app.globalData.did,
      timeout: 12000,
      success(res){
        wx.hideLoading()//对应搜索框的confirmDev
        wx.showToast({ title: '连接成功'})
        console.log("createBLEConnection:",res)
        if(res.errCode == 0){
            // 获取服务
            getBLEDeviceServices()
        }
        //保存设备id
        wx.setStorageSync('did', app.globalData.did)
      },
      fail(){
        wx.hideLoading()//对应搜索框的confirmDev
        wx.showToast({ title: '连接失败',icon: 'error'})
      }
    })
}
//监听蓝牙连接状态
function onBLEConnectionStateChange(){
  wx.onBLEConnectionStateChange((res) => {
    console.log("onBLEConnectionStateChange....",res)
    //断开提示
    let ConnectStatus;
    if(res.connected){
      ConnectStatus = true ;
    }else{
      ConnectStatus = false ;
    }
    getCurrentPages()[0].setData({ConnectStatus: ConnectStatus})
  })
}
function getBLEDeviceServices(){
    let app = getApp()
    // let that = this ;
    wx.getBLEDeviceServices({
      deviceId: app.globalData.did,
      success(res){
        console.log("getBLEDeviceServices::",res)
        //循环查找可写uuid
        var all_UUID = res.services; 
        var UUID_lenght = all_UUID.length;  //获取到服务数组的长度
        var index_uuid = 0;
        for (var index = 0; index < UUID_lenght; index++) {
          var ergodic_UUID = all_UUID[index].uuid;    //取出服务里面的UUID
          var UUID_slice = ergodic_UUID.slice(4, 8);   //截取4到8位
          if (UUID_slice == 'FFE0' || UUID_slice == 'ffe0') {
            index_uuid = index
          };
        };
        // let serviceId = res.services[0]['uuid'];
        let serviceId = all_UUID[index_uuid]['uuid'];
        console.log("serviceId......",serviceId)
        // that.setData({serviceId: serviceId});
        app.globalData.serviceId = serviceId;
        getBLEDeviceCharacteristics();
      }
    })
}
function getBLEDeviceCharacteristics(){
    let app = getApp()
    // let that = this
    wx.getBLEDeviceCharacteristics({
      deviceId: app.globalData.did,
      serviceId: app.globalData.serviceId,
      success(res){
        console.log("getBLEDeviceCharacteristics::",res)
        //循环查找可写uuid
        var all_UUID = res.characteristics;
        var UUID_lenght = all_UUID.length;  //获取到服务数组的长度
        var index_uuid = 0;
        var notifyIndex = 0;
        for (var index = 0; index < UUID_lenght; index++) {
          var ergodic_UUID = all_UUID[index].uuid;    //取出服务里面的UUID
          var UUID_slice = ergodic_UUID.slice(4, 8);   //截取4到8位
          if (UUID_slice == 'FFE2' || UUID_slice == 'ffe2') {
            index_uuid = index
          };
          if (UUID_slice == 'FFE1' || UUID_slice == 'ffe1') {
            notifyIndex = index
          };
        };
        // let uuid = res.characteristics[0]['uuid'];
        let uuid = all_UUID[index_uuid]['uuid'];
        let notifyUuid = all_UUID[notifyIndex]['uuid'];
        console.log("uuid.......",uuid)
        console.log("notifyUuid.......",notifyUuid)
        // that.setData({uuid: uuid});
        app.globalData.uuid = uuid; //这个uuid用于发送
        app.globalData.notifyUuid = notifyUuid; //这个uuid用于接收
        //启用蓝牙低功耗设备特征值变化时的 notify 功能
        notifyBLECharacteristicValueChange();
      }
    })
}
//查询数据
function queryData(){
  let str="FA89A700002A";
  writeBLECharacteristicValue(str);
}
function notifyBLECharacteristicValueChange(){
    let app = getApp();
    wx.notifyBLECharacteristicValueChange({
        characteristicId: app.globalData.notifyUuid,
        deviceId: app.globalData.did,
        serviceId: app.globalData.serviceId,
        state: true,
        success(res){
            console.log("notifyBLECharacteristicValueChange....")
            //监听蓝牙低功耗设备的特征值变化事件
            onBLECharacteristicValueChange();
            //连接完成后，查询数据
            // queryData();
        }
    })
}
function onBLECharacteristicValueChange(){
    console.log("chang..........................")
    wx.onBLECharacteristicValueChange((res) => {
      // console.log("onBLECharacteristicValueChangeArrayBuffer::",res)
      // console.log("onBLECharacteristicValueChangeTo16::",ab2hex(res.value))
      let str16 = ab2hex(res.value);
      getCurrentPages()[0].backData(str16);
    })
}
// ArrayBuffer转16进制字符串示例
function ab2hex(buffer) {
    let hexArr = Array.prototype.map.call(
      new Uint8Array(buffer),
      function(bit) {
        return ('00' + bit.toString(16)).slice(-2)
      }
    )
    return hexArr.join('');
}

function writeBLECharacteristicValue(v){
    let app = getApp()
    console.log("did..", app.globalData.did)
    console.log("serviceId..", app.globalData.serviceId)
    console.log("uuid..", app.globalData.uuid)
    console.log("v....", v)
    let did = app.globalData.did;
    let serviceId = app.globalData.serviceId;
    let uuid = app.globalData.uuid;
    wx.writeBLECharacteristicValue({
        deviceId: did,
        serviceId: serviceId,
        characteristicId: uuid,
        value: hexStringToArrayBuffer(v),
        success: function (res) {
            console.log("发送成功",res);
        },
        fail:function(res){
            console.log("发送失败",res);
        }
    })
}
function hexStringToArrayBuffer(str) {
    // if (!str) {
    //   return new ArrayBuffer(0);
    // }
    // var buffer = new ArrayBuffer(str.length);
    // let dataView = new DataView(buffer)
    // let ind = 0;
    // for (var i = 0, len = str.length; i < len; i += 2) {
    //   let code = parseInt(str.substr(i, 2), 16)
    //   dataView.setUint8(ind, code)
    //   ind++
    // }
    // return buffer;
    //16进制转arrayBuffer（跟字符串或汉字转arrayBuffer是不一样的）
    return new Uint8Array(str.match(/[\da-f]{2}/gi).map(function (h) {
      return parseInt(h, 16)
    })).buffer
}
//刷新（重新搜索）
function refresh(page){
    let app = getApp();
    wx.hideLoading({ success: (res) => {}})
    wx.showLoading({ title: '扫描中...'})
    // this.setData({searchDev:[]})
    if(app.globalData.did){
      wx.closeBLEConnection({
        deviceId: app.globalData.did,
      })
    }
    searchDevice(page);
}
function test(){
    // console.log("ssssss....",getApp().globalData.userInfo)
    getCurrentPages()[0].setData({sw: 1})
}

module.exports = {initBle,test,createBLEConnection,writeBLECharacteristicValue,refresh}