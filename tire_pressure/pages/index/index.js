import * as ble from "../../bleTool.js"
let app = getApp();
Page({
  data:{
    models:['car','motor2','motor3'],
    menu:[
      {name:'help', icon: '/img/help.png', fun: 'help', longFun: 'productionTest' },
      // {name:'链接', icon: '/img/connect.png', fun: 'conn' },
      {name:'set_up', icon: '/img/set.png', fun: 'config', longFun: ''  },
    ],
    autoBindFlag: false,//自动绑定标识
    TempUnitIndex: 0 ,//℃、℉
    unitIndex: 1 , //'PSI','KPA','BAR'
    unit: 'KPA',
    ylsVal: 387.6 ,
    ylxVal: 183.6 ,
    searchFlag: false,
    lang: app.globalData.lang,
    configFlag: true,
  },
  onLoad(query) {
    //第一次不拉取配置缓存数据(跟保留最后一次数据冲突)
    this.data.configFlag = false
  },
  onShow() {
    // 页面加载完成
    // ble.ble_start()
    this.searchDav();
    // 获取缓存数据
    this.getConfigData();
    this.data.configFlag = true
    //定时获取设备广播状态
    this.checkAdvStatus()
  },
  searchDav(){
    console.log('search....');
    ble.ble_start()
  },
  swiperChange(e){
    console.log(e);
    this.selectComponent("#car").setData({index: null})
    this.selectComponent("#motorTwo").setData({index: null})
    this.selectComponent("#motorThree").setData({index: null})
  },
  checkAdvStatus(){
    //(如果广播可以根据后添加的时间字段处理，判断时间大于多少或者是否存在时间字段判断离线)
    // this.data.advTimer = setInterval(() => {
    //   this.car.checkDevStatus()
    //   this.motorTwo.checkDevStatus()
    //   this.motorThree.checkDevStatus()
    // }, 30000);
  },
  onHide() {
    // 页面隐藏
    clearInterval(this.data.setTimer)
    ble.ble_stop()
    //缓存serialNum
    this.setSerialNumToStorage()
    // 缓存设备最后一次数据
    this.setStorageLastData()
  },
  onUnload() {
    // 页面被关闭
    clearInterval(this.data.setTimer)
    ble.ble_stop()
    //缓存serialNum
    this.setSerialNumToStorage()
    // 缓存设备最后一次数据
    this.setStorageLastData()
  },
  setSerialNumToStorage(){
    let serialNum = app.globalData.serialNum
    if(serialNum){
      wx.setStorageSync('serialNum', serialNum );
    }
  },
  // 缓存设备最后一次数据
  setStorageLastData(){
    this.selectComponent("#car").setStorageLastData()
    this.selectComponent("#motorTwo").setStorageLastData()
    this.selectComponent("#motorThree").setStorageLastData()
  },
  autoBind(e){
    let index = e.detail;
    this.setData({ autoBindFlag: true, autoBindIndex: '8'+index })
    //绑定设备清除定时器一直搜索
    clearInterval(this.data.setTimer)
    ble.ble_stop()
    ble.ble_start()
    this.data.autoBindTimer = setTimeout(() => {
      this.setData({ autoBindFlag: false })
      //重启定时器(绑定时关闭了)
      ble.ble_stop();
      this.searchDav();
    }, 25000);
  },
  clearSearchTimer(){
    
  },
  getConfigData(){
    let serialNum = app.globalData.serialNum
    let obj = wx.getStorageSync(serialNum+'config')
    // console.log('obj..',obj);
    if(obj){
      // let configObj = obj.configObj
      let configObj = obj
      let oldUti = this.data.unitIndex
      let oldTUi = this.data.TempUnitIndex
      let car = this.selectComponent("#car")
      let motorTwo = this.selectComponent("#motorTwo")
      let motorThree = this.selectComponent("#motorThree")
      if(this.data.configFlag){
        // 更新单位，换算数据
        car && car.conversion(oldUti,configObj.unitIndex,oldTUi,configObj.TempUnitIndex)
        motorTwo && motorTwo.conversion(oldUti,configObj.unitIndex,oldTUi,configObj.TempUnitIndex)
        motorThree && motorThree.conversion(oldUti,configObj.unitIndex,oldTUi,configObj.TempUnitIndex)
      }
      
      let unitArr = ['PSI','KPA','BAR'];
      this.setData({
        unitIndex: configObj.unitIndex,
        unit: unitArr[configObj.unitIndex],
        TempUnitIndex: configObj.TempUnitIndex,
        ylsVal: Number(configObj.ylsVal),
        ylxVal: Number(configObj.ylxVal),
      })
    }
  },
  help(){
    wx.navigateTo({
      url: '../help/help'
    })
  },
  conn(){
    wx.navigateTo({
      url: '../test/test'
    });
  },
  config(){
    wx.navigateTo({
      url: '/pages/config/config'
    })
  },
  productionTest(){
    console.log("1111.....");
    wx.navigateTo({
      url: '/pages/productionTest/productionTest'
    })
  },
  onReady() {

    // console.log("car...",this.car)
    // let dev={}
    // dev['mac'] = '12:23:12:56';
    // dev['serialNum'] = '231256';
    // dev['pressValue'] = '99';
    // dev['tempVal'] = '63';
    // dev['electricity'] = '90';
    // dev['airLeak'] = '00';
    // dev['timestamp'] = Math.floor(Date.now() / 1000);
    // this.findDev(dev)
    
    // setTimeout(() => {
    //   this.test();
    // }, 3000);
    // setTimeout(() => {
    //   this.test();
    // }, 8000);
    
  },
  findDev(device){
    //压力
    if(device['pressValue'] != undefined){
      device['pressValue'] = this.reverseData(device['pressValue']);
      if(this.data.unitIndex == 0){ device['pressValue'] = (device['pressValue'] *  0.1450377).toFixed(2)  }
      if(this.data.unitIndex == 2){ device['pressValue'] = (device['pressValue'] *  0.01).toFixed(2) }
    }
    //温度
    if(device['tempVal'] != undefined){
      device['tempVal'] = this.reverseData(device['tempVal'],true);
      device['tempVal'] = device['tempVal'] * 0.01
      //转换华氏度
      if(this.data.TempUnitIndex==1){
        device['tempVal'] = device['tempVal'] * 1.8 + 32;
      }
      device['tempVal'] = device['tempVal'].toFixed(2)
    }
    //判断是否为自动绑定
    let autoBind = false
    if(this.data.autoBindFlag){
      let autoBindIndex = this.data.autoBindIndex
      // console.log('autoBindIndex..',autoBindIndex);
      // console.log('autoBindIndex222..',device['mac'].substr(0,2));
      if(device['mac'].substr(0,2) == autoBindIndex ){
        clearTimeout(this.data.autoBindTimer);
        this.setData({ autoBindFlag: false })
        autoBind = true;
        //重启定时器(绑定时关闭了)
        ble.ble_stop()
        this.searchDav();
      }
    }
    // this.car.reportData(device,autoBind)
    this.selectComponent("#car").reportData(device,autoBind)
    this.selectComponent("#motorTwo").reportData(device,autoBind)
    this.selectComponent("#motorThree").reportData(device,autoBind)
    // this.motorTwo.reportData(device,autoBind)
    // this.motorThree.reportData(device,autoBind)
  },
  reverseData(str,flag = false){
    // 分割为数组
    let result = str.match(/.{1,2}/g);
    //反转
    result = result.reverse();
    // console.log(result); // ["ab", "cd", "ef", "g"]
    let newStr = result.join('')
    if(flag){
      // js 无符号转换为有符号数 << 0 (温度可能为负数)
      return parseInt(newStr, 16) << 0
    }
    return parseInt(newStr,16)
  },
  test(){
    let targetAdv = '13FF000181EACA00000AE80300005C0B00006200';
    let filterAdv = targetAdv.substr(0,8)
    if(targetAdv != '' && filterAdv == '13FF0001'){
      let mac = targetAdv.substr(8,12) //mac
      let serialNum = mac.substr(-6) //设备编号
      let pressValue = targetAdv.substr(20,8) //压力值
      let tempVal = targetAdv.substr(28,8) //温度值
      let electricity = targetAdv.substr(36,2) //电量
      let airLeak = targetAdv.substr(38,2) //是否漏气
      let deviec = {}
      deviec['mac'] = mac;
      deviec['serialNum'] = serialNum;
      // app.globalData.serialNum = serialNum
      deviec['pressValue'] = pressValue;
      deviec['tempVal'] = tempVal;
      deviec['electricity'] = electricity;
      deviec['airLeak'] = airLeak;
      deviec['timestamp'] = Math.floor(Date.now() / 1000);
      this.findDev(deviec);
    }
  },
 
  onTitleClick() {
    // 标题被点击
  },
  onPullDownRefresh() {
    // 页面被下拉
  },
  onReachBottom() {
    // 页面被拉到底部
  },
  onShareAppMessage() {
    // 返回自定义分享信息
    return {
      title: 'tire_pressure',
      desc: 'tire_pressure',
      path: 'pages/index/index',
    };
  },
});
