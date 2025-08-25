// pages/productionTest/productionTest.js
const app = getApp()
import * as ble from "../../bleTool_cc.js"
Page({

    /**
     * 页面的初始数据
     */
    data: {
        devices: [
            // {"name":'TPMS1_260001',"riss":-52,"mac":'80:EA:CA:26:00:01',"tempVal":'27.7',"pressValue":49.8,"electricity": 100}
        ],
        riss: -100,
        matchName: 'TPMS',
        airPre: 50,
        showPop: false,
        loading: false,
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad(options) {

    },

    /**
     * 生命周期函数--监听页面初次渲染完成
     */
    onReady() {

    },

    /**
     * 生命周期函数--监听页面显示
     */
    onShow() {
        
    },
    search(){
        ble.ble_start(this.data.riss, this.data.matchName, this.data.airPre)
    },
    refresh(){
        if(this.data.loading){
            this.setData({loading: false})
            ble.ble_stop()
            return  
        }
        app.globalData.macCCArr = []
        this.setData({devices: []})
        this.setData({loading: true})
        this.search()
    },
    findDev(dev){
        console.log("findDev...",dev);
        let devices = this.data.devices
        // 判断是否已存在该设备
        let i = -1
        let macCCArr = []
        devices.forEach((item,index)=>{
            macCCArr.push(item['mac'])
            if(item['mac'] == dev['mac']){  i = index  }
        })
        if(i == -1){
            devices.push(dev)
            macCCArr.push(dev['mac'])
        }else{
            devices[i] = dev
        }
        this.setData({devices})
        app.globalData.macCCArr = macCCArr;
    },
    
    showPop(){
        this.setData({showPop: true})
    },
    closePop(){
        this.setData({showPop: false})
    },
    inpChange(e){
        this.setData({matchName: e.detail.value})
    },
    sliderChange(e){
        this.setData({riss: e.detail.value})
    },
    airPreChange(e){
        this.setData({airPre: e.detail.value})
    },
    confirm(){
        this.setData({devices: [],loading: true})
        this.closePop()
        ble.ble_stop()
        this.search();
    },
    /**
     * 生命周期函数--监听页面隐藏
     */
    onHide() {
        ble.ble_stop()
    },

    /**
     * 生命周期函数--监听页面卸载
     */
    onUnload() {
        ble.ble_stop()
    },

    /**
     * 页面相关事件处理函数--监听用户下拉动作
     */
    onPullDownRefresh() {

    },

    /**
     * 页面上拉触底事件的处理函数
     */
    onReachBottom() {

    },

    /**
     * 用户点击右上角分享
     */
    onShareAppMessage() {

    }
})