// index.js
// 获取应用实例
const app = getApp()

Page({
  data: {
    op:['select','ThreeBreathe','sevenBreathe','sevenGradient','fcolorFloating','Colorful_chasing_light','Full_color_scrolling','Summer_sea_blue','Blue_witch','Walking_rain','jade_reflecting_sand','one_scrolling','Symphony_gradient','colorful_tailgating','spring_blossoms','opening_roll'],
    i:0,
    left: 0, //分区图片定位
    selectFlag:false,
    fenge:[
      {"name":'sunset',"color":'252, 126, 5'},
      {"name":'dawn',"color":'252, 255, 1'},
      {"name":'risingSun',"color":'255, 2, 255'},
      {"name":'bamboo',"color":'0, 254, 2'},
      {"name":'glacier',"color":'4, 252, 253'},
      {"name":'powder',"color":'217,148,177'},
    ],
    fengeIndex: 100, //推荐风格下标
    ZdxIndex: 100, //自定义色彩下标
    customize:[
      {"name":'custom1',"color":'255,0,0'},
      {"name":'custom2',"color":'255,125,0'},
      {"name":'custom3',"color":'255,255,0'},
      {"name":'custom4',"color":'0,255,0'},
      {"name":'custom5',"color":'0,0,255'},
      {"name":'custom6',"color":'255, 0, 255'},
    ],
    control: true,
    lightVal: 50,
    speedVal: 50,
    rgbBg:'221, 153, 255', //头部分区一默认背景颜色
    rgbBg1:'221, 153, 255', //头部分区二默认背景颜色
    swStatus: false, //开关状态
    model: false, //head 图片标识
    modelOld: false, // 关闭时要记录
    ConnectStatus: false, //蓝牙连接状态
    mask: true ,//搜索蒙层
    searchDev: [], //搜索到的设备
    frequency: Date.now(),  // 发送频次限制
    activeCfn: 1,//配置弹窗导航
    startBtnColorF: false ,
    endBtnColorF: false ,
    stopBtnColorF: false ,
  },

  onLoad() {
    // let sys = wx.getSystemInfoSync();
    let rate = app.globalData.sys.screenWidth / 750;
    this.setData({
      rate: rate,
      sys: app.globalData.sys,
      lang: app.globalData.lang
    });
    //获取自定义颜色
    let customize = wx.getStorageSync('customize')
    if(customize){
      //判断是否是之前没有翻译的中文key //过一段时间可以去掉
      console.log("customize...",customize)
      if(customize[0]['name'] == "自定义1"){
        let dataArr = [];
        for (var i in customize) {
          let key = 'custom'+(Number(i)+1);
          let obj={"name":key,'color':customize[i]['color']}
          dataArr[i] = obj
        }
        console.log("dataArr...",dataArr)
        this.setData({customize: dataArr})
        wx.setStorageSync('customize', dataArr)
      }else{
        this.setData({customize: customize})
      }
      
    }
    // 初始化蓝牙
    this.checkBluetooth();
    //分享朋友圈
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
    
    wx.setNavigationBarTitle({
      title: this.data.lang['title']
    })
  },
  onShareAppMessage(options){
    return {
      title: this.data.lang['title'],
      path: '/pages/index/index'
    }
  },
  checkBluetooth(){
    let that = this
    wx.openBluetoothAdapter({
      success(){
        //搜索设备
        that.searchDevice();
      },
      fail(){
        wx.showModal({
          title: that.data.lang['tips'],
          content: that.data.lang['tips.check'],
          cancelText: that.data.lang['ok'],//不能超过4个汉字改为ok
          confirmText: that.data.lang['cancel']
        });
      }
    })
  },
  switchClickOn(){
    this.setData({swStatus: true});
    // wx.vibrateShort({type:'medium'});
    let str = "7E08015501FFFF00EF";
    app.writeBLECharacteristicValue(str);
    let f = this.data.modelOld;
    this.setData({model: f,rgbBg1:'221, 153, 255'})
  },
  switchClickOff(){
    this.setData({swStatus: false});
    // wx.vibrateShort({type:'medium'});
    let str = "7E08015502FFFF00EF";
    app.writeBLECharacteristicValue(str)
    this.setData({model: false})
  },
  selectClick(){
    if(this.data.selectFlag){
      this.setData({selectFlag:false})
    }else{
      this.setData({selectFlag:true})
    }
    
  },
  selectItem(e){
    let i = e.currentTarget.dataset.i
    console.log(i);
    this.setData({i:i,selectFlag:false,model:true,modelOld:true,rgbBg1:'221, 153, 255'})
    if(i > 0){
      let mode=['89','8A','A2','9B','9C','9D','9E','9F','A0','A1','A3','A4','A5','A6','A7']
      let v = mode[i-1];
      let str = "7E0503"+v+"03FFFF00EF";
      console.log(str)
      app.writeBLECharacteristicValue(str)
    }
  },
  moving(e){
    console.log(e);
    let offsetLeft = e.currentTarget.offsetLeft
    let pageX = e.changedTouches[0].pageX;
    let diff = pageX - offsetLeft;
    // let vw = 300 * this.data.rate;
    let vw = this.data.sys.screenWidth * 0.5 * 0.7;
    let vw4 = vw / 4;
    let imgWid = 60 * this.data.rate;
    if(diff > (vw4*3)){
      this.setData({left: vw-imgWid})
      app.globalData.checkIndex = 3; //分区二
      app.globalData.fqNum = '05'; //分区二
      app.globalData.fqColorNum = '05'; //分区二
    }else if(diff > vw4){
      this.setData({left: vw/2-imgWid/2})
      app.globalData.checkIndex = 2; //分区一
      app.globalData.fqNum = '07'; //分区一
      app.globalData.fqColorNum = '07'; //分区一
    }else{
      this.setData({left: 0})
      app.globalData.checkIndex = 1; //统一
      app.globalData.fqNum = '01'; //统一
      app.globalData.fqColorNum = '03'; //统一
    }
    console.log(diff);
  },
  lightChanging(e){
    // console.log(e.detail.value)
    let v = e.detail.value
    this.setData({lightVal: v})
    let v16 =  Number(v).toString(16);
    v16 = v16.length == 1 ? "0"+v16 : v16;
    // let checkIndex = app.globalData.checkIndex;
    let fqNum = app.globalData.fqNum;
    let t = Date.now();
    let et = this.data.frequency;
    if ((t - et) < 200) { return }
    let str="7E04"+fqNum+v16+"FFFFFF00EF"
    console.log(v);
    console.log(str);
    app.writeBLECharacteristicValue(str);
    this.setData({ frequency: t});
  },
  speedChanging(e){
    // console.log(e)
    let v = e.detail.value
    this.setData({speedVal: v})
    let t = Date.now();
    let et = this.data.frequency;
    if ((t - et) < 200) { return  }
    let v16 =  Number(v).toString(16);
    v16 = v16.length == 1 ? "0"+v16 : v16;
    let str = "7E0402"+v16+"FFFFFF00EF";
    app.writeBLECharacteristicValue(str);
    this.setData({ frequency: t});
  },
  changeFg(e){
    // console.log(e.currentTarget.dataset.i);
    let i = e.currentTarget.dataset.i;
    let color = this.data.fenge[i]['color']
    this.setData({fengeIndex: i,ZdxIndex: 100,model:false,modelOld: false})
    let checkIndex = app.globalData.checkIndex;
    if(checkIndex == 1){ this.setData({rgbBg: color,rgbBg1: color}) }
    if(checkIndex == 2){ this.setData({rgbBg: color}) }
    if(checkIndex == 3){ this.setData({rgbBg1: color}) }
    let rgb16 = this.rgbTo16(color);
    let fqColorNum = app.globalData.fqColorNum;
    let str = "7E0705"+fqColorNum+rgb16+"00EF";
    console.log("changeFg...",str)
    app.writeBLECharacteristicValue(str)
  },
  changeZDX(e){
    let i = e.currentTarget.dataset.i;
    let color = this.data.customize[i]['color']
    this.setData({ZdxIndex: i,fengeIndex: 100,model:false,modelOld:false})
    let checkIndex = app.globalData.checkIndex;
    if(checkIndex == 1){ this.setData({rgbBg: color,rgbBg1: color}) }
    if(checkIndex == 2){ this.setData({rgbBg: color}) }
    if(checkIndex == 3){ this.setData({rgbBg1: color}) }
    let rgb16 = this.rgbTo16(color);
    let fqColorNum = app.globalData.fqColorNum;
    let str = "7E0705"+fqColorNum+rgb16+"00EF";
    app.writeBLECharacteristicValue(str)
  },
  rgbTo16(rgb){
    let rgbArr=rgb.split(',');
    console.log(rgb);
    let r = Number(rgbArr[0]).toString(16);
    let g = Number(rgbArr[1]).toString(16);
    let b = Number(rgbArr[2]).toString(16);
    r = r.length == 1 ? "0"+r : r;
    g = g.length == 1 ? "0"+g : g;
    b = b.length == 1 ? "0"+b : b;
    let rgb16 = r+g+b;
    return rgb16;
  },
  jumpSet(){
    this.setData({control: false})
  },
  lvdong(e){
    let v = e.detail.value
    if(v){
      let str="7E06015501FFFF00EF"
      app.writeBLECharacteristicValue(str);
    }else{
      let str="7E06015502FFFF00EF"
      app.writeBLECharacteristicValue(str);
    }
  },
  setSave(e){
    // console.log("setSave...",e.detail)
    this.setData({control: true,customize: e.detail})
    wx.setStorageSync('customize', e.detail);
  },
  setRgbBg(e){
    // console.log("setRgbBg...",e.detail)
    this.setData({model: false,modelOld: false})
    let color = e.detail;
    let checkIndex = app.globalData.checkIndex;
    if(checkIndex == 1){ this.setData({rgbBg: color,rgbBg1: color}) }
    if(checkIndex == 2){ this.setData({rgbBg: color}) }
    if(checkIndex == 3){ this.setData({rgbBg1: color}) }
  },
  //加载蒙层
  showConnect(){
    console.log("sssss")
    this.setData({
      mask: true,
      devIndex: null
    });
  },
  // 搜索刷新
  refresh(){
    wx.hideLoading({ success: (res) => {}})
    wx.showLoading({
      title: this.data.lang['scanning']+"....",
    })
    this.setData({status: '扫描中...',searchDev:[],devConnTip: '(未连接)'})
    if(app.globalData.did){
      wx.closeBLEConnection({
        deviceId: app.globalData.did,
      })
    }
    this.searchDevice();
  },
  maskClick(){
    this.setData({mask: false,status: ''});
    //停止搜索蓝牙设备
    wx.stopBluetoothDevicesDiscovery({})
    wx.offBluetoothDeviceFound({})
    wx.hideLoading({ success: (res) => {}});
  },
  //搜索蓝牙设备
  searchDevice(){
    wx.startBluetoothDevicesDiscovery({
      allowDuplicatesKey: true,
      success (res) {
        console.log("startBluetoothDevicesDiscovery..")
      }
    })
   
    wx.onBluetoothDeviceFound((res) => {
      console.log("onBluetoothDeviceFound::",res.devices[0].name)
      let arr = [];
      let name = res.devices[0].name;
      if(name.indexOf("LED") != -1 || name.indexOf("HCQ") != -1 || name.indexOf("XCP") != -1){
        arr.push(res.devices[0])
        f = false;
        wx.stopBluetoothDevicesDiscovery({})
        wx.offBluetoothDeviceFound({})
        wx.hideLoading({ success: (res) => {}})
        this.setData({searchDev: arr,status: '',mask: true, devIndex: null})
      }
      console.log("arr....",arr)
    })
    
  },
  // 选择设备
  chooseDev(e){
    let n = e.currentTarget.dataset.n;
    this.setData({ devIndex: n })
  },
  confirmDev(){
    //停止搜索蓝牙设备
    wx.stopBluetoothDevicesDiscovery({})
    wx.offBluetoothDeviceFound({})
    let devIndex = this.data.devIndex;
    if(devIndex == null){
      wx.showToast({
        title: this.data.lang['connect.noSelected'],
        icon: 'error'
      })
      this.setData({mask: false});
      return;
    }
    console.log("confirmDev.......");
    //提示
    // wx.showLoading({title: '连接中...' })
    devIndex = devIndex - 1
    let searchDev = this.data.searchDev;
    let did = searchDev[devIndex].deviceId
    this.setData({did : did});
    app.globalData.did = did;
    //创建连接
    let that = this
    that.onBLEConnectionStateChange()
    wx.createBLEConnection({
      deviceId: did,
      timeout: 12000,
      success(res){
        console.log("createBLEConnection:",res)
        if(res.errCode == 0){
          that.getBLEDeviceServices()
          that.setData({devConnTip: '(已连接)'})
        }
      }
    })
    this.setData({mask: false});
  },
  //监听蓝牙连接状态
  onBLEConnectionStateChange(){
    wx.onBLEConnectionStateChange((res) => {
      console.log("onBLEConnectionStateChange....",res)
      //断开提示
      let ConnectStatus;
      let devConnTip;
      let swStatus;
      if(res.connected){
        ConnectStatus = true ;
        swStatus = true ;
        devConnTip = '(已连接)'
      }else{
        ConnectStatus = false ;
        swStatus = false ;
        devConnTip = '(已断开连接)'
      }
      this.setData({ConnectStatus: ConnectStatus, swStatus: swStatus,devConnTip: devConnTip})
    })
  },
  // checkBluetooth(){
  //   let that = this
  //   wx.openBluetoothAdapter({
  //     success(){
  //       //搜索设备
  //       that.searchDevice();
  //     },
  //     fail(){
  //       wx.showModal({
  //         title: that.data.lang['tips'],
  //         content: that.data.lang['tips.check'],
  //         cancelText: that.data.lang['ok'],//不能超过4个汉字改为ok
  //         confirmText: that.data.lang['cancel']
  //       });
  //     }
  //   })
  // },
  getBLEDeviceServices(){
    let that = this ;
    wx.getBLEDeviceServices({
      deviceId: this.data.did,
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
        that.setData({serviceId: serviceId});
        app.globalData.serviceId = serviceId;
        that.getBLEDeviceCharacteristics();
      }
    })
  },
  getBLEDeviceCharacteristics(){
    let that = this
    wx.getBLEDeviceCharacteristics({
      deviceId: this.data.did,
      serviceId: this.data.serviceId,
      success(res){
        console.log("getBLEDeviceCharacteristics::",res)
        //循环查找可写uuid
        var all_UUID = res.characteristics; 
        var UUID_lenght = all_UUID.length;  //获取到服务数组的长度
        var index_uuid = 0;
        for (var index = 0; index < UUID_lenght; index++) {
          var ergodic_UUID = all_UUID[index].uuid;    //取出服务里面的UUID
          var UUID_slice = ergodic_UUID.slice(4, 8);   //截取4到8位
          if (UUID_slice == 'FFE1' || UUID_slice == 'ffe1') {
            index_uuid = index
          };
        };
        // let uuid = res.characteristics[0]['uuid'];
        let uuid = all_UUID[index_uuid]['uuid'];
        console.log("uuid.......",uuid)
        that.setData({uuid: uuid});
        app.globalData.uuid = uuid;
        //启用蓝牙低功耗设备特征值变化时的 notify 功能
        that.notifyBLECharacteristicValueChange();
        //监听蓝牙低功耗设备的特征值变化事件
        that.onBLECharacteristicValueChange();
      }
    })
  },
  notifyBLECharacteristicValueChange(){
    wx.notifyBLECharacteristicValueChange({
      characteristicId: app.globalData.uuid,
      deviceId: app.globalData.did,
      serviceId: app.globalData.serviceId,
      state: true,
      success(res){console.log("notifyBLECharacteristicValueChange..")}
    })
  },
  onBLECharacteristicValueChange(){
    console.log("chang..........................")
    wx.onBLECharacteristicValueChange((res) => {
      console.log("onBLECharacteristicValueChange::",res)
    })
  },

  showConfig(){
    this.setData({ showConfigModel:true })
  },
  configChang(e){
    let v = e.detail.value
    console.log(v)
    this.data.cv = v
  },
  directionChanging(e){
    let v = e.detail.value
    console.log(v)
    this.data.dv = v
  },
  configStart(){
    let cv = '0'+this.data.cv
    let dv = '0'+this.data.dv
    let str = `7E09015501${cv}${dv}00EF`;
    app.writeBLECharacteristicValue(str)
    this.setData({ startBtnColorF: true })
  },
  configEnd(){
    let str = "7E09015502000000EF";
    app.writeBLECharacteristicValue(str)
    this.setData({ endBtnColorF: true })
  },
  endClick(){
    this.setData({
      startBtnColorF: false ,
      endBtnColorF: false ,
      stopBtnColorF: false 
    })
  },
  closeConfigModel(){
    this.setData({ showConfigModel:false })
  },
  changeCfnNav(e){
    let id = e.currentTarget.id;
    this.setData({activeCfn:id})
  },
  cfnSw(e){
    let f = e.detail.value
    let n = f?'01':'02';
    let str = `7E0A0155${n}000000EF`;
    app.writeBLECharacteristicValue(str)
  },
  cfnRadioChange(e){
    let v = e.detail.value;
    let str = `7E0C0155${v}000000EF`;
    console.log("str...",str)
    app.writeBLECharacteristicValue(str)
  },
  
  cfnSlider(e){
    let lv = parseInt(e.detail.value).toString(16);
    let str = `7E0B0155${lv}000000EF`;
    app.writeBLECharacteristicValue(str)
  },
  cfnStopBtn(){
    let str = `7E0D015500000000EF`;
    app.writeBLECharacteristicValue(str)
    this.setData({ stopBtnColorF: true })
  },
})
