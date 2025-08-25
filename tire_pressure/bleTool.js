let app = getApp();
let currentPage;
export function ble_start(){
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
            // console.log("onBluetoothDeviceFound..",res.devices);
             let advertisData = res.devices[0].advertisData;
             advertisData = ab2hex(advertisData);
             let name = res.devices[0].name
            // let targetAdv = advertisData.substr(14,40)
            // let filterAdv = targetAdv.substr(0,8)
            // 13 FF 00 01 80 EA CA 00 00 0A E8 03 00 00 5C 0B 00 00 64 00
            // 00 01 80 EA CA 00 00 0A E8 03 00 00 5C 0B 00 00 64 00
            // 0001 81000000000495CF0100F00900006400
            if( name && name.includes('TPMS') && advertisData.includes('00018')){
              let mac = advertisData.substr(4,12) //mac
              let serialNum = mac.substr(2,6) //设备编号
              let pressValue = advertisData.substr(16,8) //压力值
              let tempVal = advertisData.substr(24,8) //温度值
              let electricity = advertisData.substr(32,2) //电量
              let airLeak = advertisData.substr(34,2) //是否漏气
              res.devices[0]['mac'] = mac;
              res.devices[0]['serialNum'] = serialNum;
              app.globalData.serialNum = serialNum
              res.devices[0]['pressValue'] = pressValue;
              res.devices[0]['tempVal'] = tempVal;
              res.devices[0]['electricity'] = electricity;
              res.devices[0]['airLeak'] = airLeak;
              res.devices[0]['timestamp'] = Math.floor(Date.now() / 1000);
              // console.log('ss..',res.devices[0]);
              currentPage.findDev(res.devices[0]);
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