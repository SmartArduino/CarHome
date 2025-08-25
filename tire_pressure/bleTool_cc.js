// 产测 使用
let app = getApp();
let currentPage;
export function ble_start(riss,matchName,airPre){
  let p = getCurrentPages()
  currentPage = p[p.length - 1]
  console.log('ble_start...');
  wx.closeBluetoothAdapter();
  wx.openBluetoothAdapter({
    success: (res) => {
      wx.startBluetoothDevicesDiscovery({
        services: [],
        allowDuplicatesKey: true,
        success: () => {
           console.log("startBluetoothDevicesDiscovery..");
           wx.onBluetoothDeviceFound(function(res) {
             let advertisData = res.devices[0].advertisData;
             advertisData = ab2hex(advertisData);
             let name = res.devices[0].name
             let devriss = res.devices[0].RSSI;
             let macCCArr = app.globalData.macCCArr;
             let mac = advertisData.includes('00018') ? advertisData.substr(4,12) : undefined //mac
            if( name && name.includes(matchName) && advertisData.includes('00018') && (devriss > riss || macCCArr.includes(mac))){
              // let mac = advertisData.substr(4,12) //mac
              let serialNum = mac.substr(2,6) //设备编号
              let pressValue = advertisData.substr(16,8) //压力值
              let tempVal = advertisData.substr(24,8) //温度值
              let electricity = advertisData.substr(32,2) //电量
              let airLeak = advertisData.substr(34,2) //是否漏气
              res.devices[0]['mac'] = mac;
              res.devices[0]['serialNum'] = serialNum;
              app.globalData.serialNum = serialNum
              res.devices[0]['pressValue'] = (reverseData(pressValue)/1000).toFixed(2);
              res.devices[0]['tempVal'] = (reverseData(tempVal) * 0.01).toFixed(2);
              res.devices[0]['electricity'] = reverseData(electricity);
              res.devices[0]['airLeak'] = airLeak;
              res.devices[0]['timestamp'] = Math.floor(Date.now() / 1000);
              console.log('ss11..',res.devices[0]);
              // currentPage.findDev(res.devices[0]);
              //气压过滤
              if(res.devices[0]['pressValue'] > airPre){
                currentPage.findDev(res.devices[0]);
              }
            }
           });
        },fail(res){
          console.log('fali...',res);
          // currentPage.clearSearchTimer();
          setTimeout(() => {
            ble_start()
          }, 3000);
        }
      });
    },
    fail: () => {
      let lang = getApp().globalData.lang   
      wx.showModal({
        title: lang['tips'],
        content: lang['tips.check'],
        cancelText: lang['ok'],//不能超过4个汉字改为ok
        confirmText: lang['cancel']
      });
      console.log('请开启蓝牙');
    },
  });
}
function reverseData(str){
  // 分割为数组
  let result = str.match(/.{1,2}/g);
  //反转
  result = result.reverse();
  let newStr = result.join('')
  return parseInt(newStr,16)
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
export function ble_stop(){
  wx.stopBluetoothDevicesDiscovery();
  wx.closeBluetoothAdapter();
}