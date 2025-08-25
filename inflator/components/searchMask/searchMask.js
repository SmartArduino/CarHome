import * as ble from '../../utils/ble'
let app = getApp()
Component({
    /**
     * 组件的属性列表
     */
    properties: {

    },
    options:{
        addGlobalClass: true
    },
    /**
     * 组件的初始数据
     */
    data: {
        mask: false ,//搜索蒙层
        searchDev: [], //搜索到的设备
    },

    /**
     * 组件的方法列表
     */
    methods: {
        //刷新
        refresh(){
            this.setData({searchDev:[]})
            this.triggerEvent('refresh')
        },
        maskClick(){
            this.setData({mask: false});
            //停止搜索蓝牙设备
            wx.stopBluetoothDevicesDiscovery({})
            wx.offBluetoothDeviceFound({})
            wx.hideLoading({ success: (res) => {}});
        },
        // 选择设备
        chooseDev(e){
            let n = e.currentTarget.dataset.n;
            this.setData({ devIndex: n })
        },
        // 确定选择设备
        confirmDev(){
            //停止搜索蓝牙设备
            wx.stopBluetoothDevicesDiscovery({})
            wx.offBluetoothDeviceFound({})
            let devIndex = this.data.devIndex;
            if(devIndex == null){
              wx.showToast({
                title: '未选择设备',
                icon: 'error'
              })
              this.setData({mask: false});
              return;
            }
            console.log("confirmDev.......");
            //提示
            wx.showLoading({title: '连接中...' })
            devIndex = devIndex - 1
            let searchDev = this.data.searchDev;
            let did = searchDev[devIndex].deviceId
            this.setData({did : did});
            app.globalData.did = did;
            // 创建连接
            ble.createBLEConnection()
            this.setData({mask: false});
        },
    }
})
